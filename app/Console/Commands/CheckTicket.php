<?php

namespace App\Console\Commands;

use App\Models\Ticket;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;

class CheckTicket extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'check:ticket';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = '工单检查任务';

    /**
     * Create a new command instance.
     *
     * @return void
     */
    public function __construct()
    {
        parent::__construct();
    }

    public function handle(): void
    {
        $cutoff = now()->timestamp - 24 * 3600;
        $this->expiredTickets($cutoff)
            ->select('id')
            ->lazyById(200)
            ->each(function (Ticket $ticket) use ($cutoff) {
                // Recheck the current row atomically, even if the candidate was reopened or emptied.
                $this->expiredTickets($cutoff)->whereKey($ticket->id)->update([
                    'status' => Ticket::STATUS_CLOSED,
                    'updated_at' => now()->timestamp,
                ]);
            });
    }

    private function expiredTickets(int $cutoff): Builder
    {
        return Ticket::where('status', Ticket::STATUS_OPENING)
            ->where('updated_at', '<=', $cutoff)
            ->where('reply_status', Ticket::REPLY_STATUS_REPLIED)
            ->where(fn (Builder $query) => $query->whereNull('last_reply_user_id')
                ->orWhereColumn('last_reply_user_id', '!=', 'user_id'));
    }
}
