<?php

namespace App\Http\Controllers\V2\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\User;
use App\Services\TicketService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    private function applyFiltersAndSorts(Request $request, $builder)
    {
        if ($request->has('filter')) {
            collect($request->input('filter'))->each(function ($filter) use ($builder) {
                $key = $filter['id'];
                $value = $filter['value'];
                $builder->where(function ($query) use ($key, $value) {
                    if (is_array($value)) {
                        $query->whereIn($key, $value);
                    } else {
                        $query->where($key, 'like', "%{$value}%");
                    }
                });
            });
        }

        if ($request->has('sort')) {
            collect($request->input('sort'))->each(function ($sort) use ($builder) {
                $key = $sort['id'];
                $value = $sort['desc'] ? 'DESC' : 'ASC';
                $builder->orderBy($key, $value);
            });
        }
    }
    public function fetch(Request $request)
    {
        if ($request->input('id')) {
            $id = $request->input('id');
            if (!is_int($id) && !(is_string($id) && ctype_digit($id))) {
                return $this->fail([400202, '工单不存在']);
            }
            return $this->fetchTicketById((int) $id);
        } else {
            return $this->fetchTickets($request);
        }
    }

    private function fetchTicketById(int $ticketId): JsonResponse
    {
        $detail = $this->loadTicketDetail($ticketId);
        return $detail === null ? $this->fail([400202, '工单不存在']) : $this->success($detail);
    }

    private function loadTicketDetail(int $ticketId): ?array
    {
        $ticket = Ticket::find($ticketId);
        return $ticket ? $this->formatTicket($ticket->loadAdminDetail()) : null;
    }

    private function formatTicket(Ticket $ticket): array
    {
        $result = $ticket->toArray();
        $result['user'] = $ticket->user ? UserController::transformUserData($ticket->user) : null;

        return $result;
    }

    public function reopen(Request $request, TicketService $service): JsonResponse
    {
        $data = $request->validate(['id' => $this->positiveIdRules()], [
            'id.required' => '工单ID不能为空',
            'id.integer' => '工单ID格式不正确',
            'id.min' => '工单ID格式不正确',
        ]);
        $ticket = $service->reopenByAdmin($data['id']);

        return $this->success($this->formatTicket($ticket));
    }

    public function updateMessage(Request $request, TicketService $service): JsonResponse
    {
        $data = $this->validateMessageAction($request, withMessage: true);
        $ticket = $service->updateMessageByAdmin($data['ticket_id'], $data['message_id'], $data['message']);

        return $this->success($this->formatTicket($ticket));
    }

    public function deleteMessage(Request $request, TicketService $service): JsonResponse
    {
        $data = $this->validateMessageAction($request, withMessage: false);
        $ticket = $service->deleteMessageByAdmin($data['ticket_id'], $data['message_id']);

        return $this->success($this->formatTicket($ticket));
    }

    private function positiveIdRules(): array
    {
        return ['bail', 'required', 'integer', 'min:1', static function ($attribute, $value, $fail) {
            // Laravel's integer rule also accepts true and integral floats.
            if (!is_int($value) && !is_string($value)) {
                $fail($attribute === 'message_id' ? '消息ID格式不正确' : '工单ID格式不正确');
            }
        }];
    }

    private function validateMessageAction(Request $request, bool $withMessage): array
    {
        $rules = ['ticket_id' => $this->positiveIdRules(), 'message_id' => $this->positiveIdRules()];
        if ($withMessage) {
            $rules['message'] = ['bail', 'required', 'string', static function ($attribute, $value, $fail) {
                if (!mb_check_encoding($value, 'UTF-8')) {
                    $fail('消息内容编码无效');
                } elseif (!preg_match('/[^\s\p{Cf}]/u', $value)) {
                    $fail('消息不能为空');
                } elseif (strlen($value) > 65535) {
                    $fail('消息内容不能超过 65535 字节');
                }
            }];
        }

        return $request->validate($rules, [
            'ticket_id.required' => '工单ID不能为空',
            'ticket_id.integer' => '工单ID格式不正确',
            'ticket_id.min' => '工单ID格式不正确',
            'message_id.required' => '消息ID不能为空',
            'message_id.integer' => '消息ID格式不正确',
            'message_id.min' => '消息ID格式不正确',
            'message.required' => '消息不能为空',
            'message.string' => '消息格式不正确',
        ]);
    }

    /**
     * Summary of fetchTickets
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Contracts\Routing\ResponseFactory|\Illuminate\Http\Response
     */
    private function fetchTickets(Request $request)
    {
        $ticketModel = Ticket::with(['user', 'lastReplyUser:id,email,is_admin,is_staff'])
            ->when($request->has('status'), function ($query) use ($request) {
                $query->where('status', $request->input('status'));
            })
            ->when($request->has('reply_status'), function ($query) use ($request) {
                $query->whereIn('reply_status', $request->input('reply_status'));
            })
            ->when($request->has('email'), function ($query) use ($request) {
                $email = $request->input('email');
                if (!is_string($email) || $email === '') {
                    $query->whereIn('v2_ticket.user_id', []);
                    return;
                }

                // 在工单查询中解析当前邮箱，避免查询间隙的邮箱变更影响归属。
                $query->whereIn('v2_ticket.user_id', User::query()->select('id')->where('email', $email));
            });

        $this->applyFiltersAndSorts($request, $ticketModel);
        $tickets = $ticketModel
            ->latest('updated_at')
            ->paginate(
                perPage: $request->integer('pageSize', 10),
                page: $request->integer('current', 1)
            );

        $items = collect($tickets->items())->map(fn (Ticket $ticket) => $this->formatTicket($ticket))->all();

        return response([
            'data' => $items,
            'total' => $tickets->total()
        ]);
    }

    public function reply(Request $request)
    {
        $request->validate([
            'id' => 'required|numeric',
            'message' => 'required|string'
        ], [
            'id.required' => '工单ID不能为空',
            'message.required' => '消息不能为空'
        ]);
        $ticketService = new TicketService();
        $ticketService->replyByAdmin(
            $request->input('id'),
            $request->input('message'),
            $request->user()->id
        );
        return $this->success(true);
    }

    public function close(Request $request)
    {
        $request->validate([
            'id' => 'required|numeric'
        ], [
            'id.required' => '工单ID不能为空'
        ]);
        try {
            $ticket = Ticket::findOrFail($request->input('id'));
            $ticket->status = Ticket::STATUS_CLOSED;
            $ticket->save();
            return $this->success(true);
        } catch (ModelNotFoundException $e) {
            return $this->fail([400202, '工单不存在']);
        } catch (\Exception $e) {
            return $this->fail([500101, '关闭失败']);
        }
    }

    public function show($ticketId)
    {
        $ticket = Ticket::with([
            'user',
            'messages' => function ($query) {
                $query->with(['user']);
            }
        ])->findOrFail($ticketId);

        $ticket->messages->each(fn($msg) => $msg->setRelation('ticket', $ticket));

        return response()->json([
            'data' => $ticket
        ]);
    }
}
