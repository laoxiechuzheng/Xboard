import assert from 'node:assert/strict'
import { test } from 'node:test'
import { usePagedTable } from '@/composables/usePagedTable'
import type { TicketListParams } from '@/api/ticket'
import { TicketEmailLookupError, useTicketFilters } from './useTicketFilters'

const email = 'ticket-demo@example.com'
const noUser = async () => null

test('提交邮箱之前不查询；提交后按修剪过的邮箱搜索全部状态', () => {
  const f = useTicketFilters(noUser)
  f.levels.value = [2]
  f.replyStatus.value = 0
  f.selectField('email')
  assert.equal(f.submitEmail(), false)
  f.updateKeyword(` ${email} `)
  assert.deepEqual(f.queryFilters.value, {
    filter: [{ id: 'status', value: [0] }, { id: 'level', value: [2] }, { id: 'reply_status', value: [0] }],
    email: undefined,
  })
  assert.equal(f.submitEmail(), true)
  assert.equal(f.keyword.value, email)
  assert.equal(f.statusTab.value, 'all')
  assert.deepEqual(f.queryFilters.value, { filter: [], email })
})

test('编辑邮箱草稿不会改变已提交范围；仍能用状态和优先级缩小结果', () => {
  const f = useTicketFilters(noUser)
  f.applyQuery({ status: 'all', email })
  const submitted = f.queryFilters.value
  f.updateKeyword('unsubmitted@example.com')
  assert.equal(f.queryFilters.value, submitted)
  f.statusTab.value = '1'
  f.levels.value = [0, 1]
  assert.deepEqual(f.queryFilters.value, { filter: [{ id: 'status', value: [1] }, { id: 'level', value: [0, 1] }], email })
})

test('清空、切换字段和重置分别退出已提交邮箱的范围', () => {
  const f = useTicketFilters(noUser)
  f.applyQuery({ status: 'all', email })
  f.updateKeyword('  ')
  assert.deepEqual(f.queryFilters.value, { filter: [], email: undefined })
  f.applyQuery({ status: '1', email })
  f.selectField('subject')
  assert.equal(f.keyword.value, '')
  assert.deepEqual(f.queryFilters.value, { filter: [{ id: 'status', value: [1] }], email: undefined })
  f.applyQuery({ status: 'all', email, level: '1', reply_status: '1' })
  f.reset()
  assert.equal(f.keyword.value, '')
  assert.deepEqual(f.queryFilters.value, { filter: [{ id: 'status', value: [0] }], email: undefined })
})

test('邮箱深链接保留默认状态、显式筛选和详情；用户 ID 深链接查询全部历史', () => {
  const f = useTicketFilters(noUser)
  f.applyQuery({ email, status: '', level: '', reply_status: '', id: '' })
  assert.deepEqual(f.queryFilters.value, { filter: [{ id: 'status', value: [0] }], email })
  assert.deepEqual(f.applyQuery({ email: `  ${email}  `, status: '1', level: '1,2', reply_status: '1', id: '8010' }), {
    id: 8010, status: 1,
  })
  assert.deepEqual(f.queryFilters.value, {
    filter: [{ id: 'status', value: [1] }, { id: 'level', value: [1, 2] }, { id: 'reply_status', value: [1] }],
    email,
  })
  f.applyQuery({ status: 'all', user_id: '3711' })
  assert.equal(f.searchField.value, 'user_id')
  assert.equal(f.keyword.value, '3711')
  assert.deepEqual(f.queryFilters.value, { filter: [{ id: 'user_id', value: [3711] }], email: undefined })
})

test('旧的主题和数字关键词搜索仍保留条件及切换时的输入规则', () => {
  const f = useTicketFilters(noUser)
  f.updateKeyword(' 主题 ')
  assert.deepEqual(f.queryFilters.value.filter, [{ id: 'status', value: [0] }, { id: 'subject', value: '主题' }])
  f.selectField('id')
  assert.equal(f.keyword.value, '')
  f.updateKeyword('8010')
  f.selectField('user_id')
  assert.equal(f.keyword.value, '8010')
  assert.deepEqual(f.queryFilters.value.filter, [{ id: 'status', value: [0] }, { id: 'user_id', value: [8010] }])
  f.selectField('email')
  assert.equal(f.keyword.value, '')
  assert.equal(f.queryFilters.value.email, undefined)
})

const firstPage = { current: 1, pageSize: 1 }

test('邮箱重新归属后，第 2 页、刷新及筛选都仍使用第 1 页的用户 ID，直到重新提交', async () => {
  let owner = 11
  const lookups: string[] = []
  const requests: TicketListParams[] = []
  const f = useTicketFilters(async (address) => { lookups.push(address); return { id: owner } })
  const fetchTickets = async (params: TicketListParams) => {
    requests.push(params)
    const byUser = params.filter?.find((filter) => filter.id === 'user_id')
    assert.ok(byUser && !('email' in params))
    return { data: [`${byUser.value[0]}/${params.current}`], total: 2 }
  }
  f.selectField('email')
  f.updateKeyword(` ${email} `)
  f.submitEmail()
  const original = f.filterKey.value
  assert.deepEqual(await f.fetchPage(firstPage, fetchTickets), { data: ['11/1'], total: 2 })

  owner = 22
  const secondPage = { ...firstPage, current: 2 }
  assert.deepEqual(await f.fetchPage(secondPage, fetchTickets), { data: ['11/2'], total: 2 })
  f.retryEmailLookup()
  assert.deepEqual(await f.fetchPage(secondPage, fetchTickets), { data: ['11/2'], total: 2 })
  f.statusTab.value = '1'
  await f.fetchPage({ ...firstPage, sort: [{ id: 'id', desc: true }] }, fetchTickets)
  assert.deepEqual(requests.at(-1)?.filter, [{ id: 'status', value: [1] }, { id: 'user_id', value: [11] }])
  assert.deepEqual(lookups, [email])

  f.submitEmail()
  assert.notEqual(f.filterKey.value, original)
  assert.equal(f.statusTab.value, 'all')
  assert.deepEqual(await f.fetchPage(firstPage, fetchTickets), { data: ['22/1'], total: 2 })
  assert.deepEqual(lookups, [email, email])
})

test('精确无匹配时不取未限定的工单，刷新仍为空；再次提交或应用邮箱深链接会重新解析', async () => {
  let id: number | null = null
  let lookups = 0
  const calls: TicketListParams[] = []
  const f = useTicketFilters(async () => { lookups++; return id === null ? null : { id } })
  const fetchTickets = async (params: TicketListParams) => { calls.push(params); return { data: [1], total: 1 } }
  f.applyQuery({ email, status: '1', level: '2', reply_status: '1' })
  assert.deepEqual(await f.fetchPage(firstPage, fetchTickets), { data: [], total: 0 })
  id = 13
  f.levels.value = []
  f.retryEmailLookup()
  assert.deepEqual(await f.fetchPage(firstPage, fetchTickets), { data: [], total: 0 })
  assert.equal(calls.length, 0)
  assert.equal(lookups, 1)

  f.applyQuery({ email, status: '1', level: '2', reply_status: '1' })
  await f.fetchPage(firstPage, fetchTickets)
  assert.deepEqual(calls[0], {
    ...firstPage,
    filter: [{ id: 'status', value: [1] }, { id: 'level', value: [2] }, { id: 'reply_status', value: [1] }, { id: 'user_id', value: [13] }],
  })
  assert.equal(lookups, 2)
  f.applyQuery({ status: 'all', user_id: '99' })
  await f.fetchPage(firstPage, fetchTickets)
  assert.deepEqual(calls[1]?.filter, [{ id: 'user_id', value: [99] }])
  assert.equal(lookups, 2)
})

test('数字及其他不含 @ 的输入不会被当作邮箱查找，也不会请求未限定的工单', async () => {
  const f = useTicketFilters(async () => assert.fail('不应进行邮箱查找'))
  const fetchTickets = async () => assert.fail('不应请求工单列表')
  f.selectField('email')
  for (const input of ['0', '123', '未填完整']) {
    f.updateKeyword(input)
    assert.equal(f.submitEmail(), true)
    assert.deepEqual(await f.fetchPage(firstPage, fetchTickets), { data: [], total: 0 })
  }
  f.applyQuery({ email: '0', status: 'all' })
  assert.deepEqual(await f.fetchPage(firstPage, fetchTickets), { data: [], total: 0 })
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (cause: unknown) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

test('并发读取共用查找失败结果，只有手动重试才重新解析；并发重试仍共用查找', async () => {
  const first = deferred<{ id: number }>()
  const retry = deferred<{ id: number }>()
  let lookups = 0
  const calls: TicketListParams[] = []
  const f = useTicketFilters(() => (++lookups === 1 ? first : retry).promise)
  const fetchTickets = async (params: TicketListParams) => { calls.push(params); return { data: [], total: 0 } }
  f.applyQuery({ email })
  const one = f.fetchPage(firstPage, fetchTickets)
  f.statusTab.value = '1'
  const two = f.fetchPage(firstPage, fetchTickets)
  const failures = Promise.allSettled([one, two])
  const lookupCause = new Error('本机模拟错误')
  first.reject(lookupCause)
  const [a, b] = await failures
  assert.ok(a.status === 'rejected' && b.status === 'rejected')
  assert.equal(a.reason, b.reason)
  assert.ok(a.reason instanceof TicketEmailLookupError)
  assert.equal(a.reason.cause, lookupCause)
  await assert.rejects(f.fetchPage(firstPage, fetchTickets), TicketEmailLookupError)
  assert.equal(lookups, 1)
  assert.equal(calls.length, 0)

  f.retryEmailLookup()
  const recovered = f.fetchPage(firstPage, fetchTickets)
  f.retryEmailLookup()
  const parallel = f.fetchPage({ ...firstPage, current: 2 }, fetchTickets)
  retry.resolve({ id: 3711 })
  await Promise.all([recovered, parallel])
  assert.equal(lookups, 2)
  assert.deepEqual(calls.map((call) => call.filter), Array(2).fill([
    { id: 'status', value: [1] }, { id: 'user_id', value: [3711] },
  ]))
})

test('清空、重新提交和打开深链接会隔离未完成的邮箱解析', async () => {
  const old = deferred<{ id: number }>()
  const replacement = deferred<{ id: number }>()
  const f = useTicketFilters((address) => (address === email ? old : replacement).promise)
  const calls: TicketListParams[] = []
  const fetchTickets = async (params: TicketListParams) => { calls.push(params); return { data: [1], total: 1 } }
  f.applyQuery({ email })
  const previousPage = f.fetchPage(firstPage, fetchTickets)
  f.updateKeyword('')
  await f.fetchPage(firstPage, fetchTickets)
  f.updateKeyword('other@example.com')
  f.submitEmail()
  const newPage = f.fetchPage(firstPage, fetchTickets)
  f.applyQuery({ status: 'all', user_id: '99' })
  await f.fetchPage(firstPage, fetchTickets)
  replacement.resolve({ id: 22 })
  old.resolve({ id: 11 })
  assert.deepEqual(await Promise.all([newPage, previousPage]), [{ data: [], total: 0 }, { data: [], total: 0 }])
  assert.deepEqual(calls.map((call) => call.filter), [[{ id: 'status', value: [0] }], [{ id: 'user_id', value: [99] }]])
})

test('排序期间同一范围只解析一次，旧的工单失败响应不会覆盖后加载的结果', async () => {
  const lookup = deferred<{ id: number }>()
  const originalTickets = deferred<{ data: number[]; total: number }>()
  let lookups = 0
  let sorted = false
  const f = useTicketFilters(() => { lookups++; return lookup.promise })
  const calls: TicketListParams[] = []
  const fetchTickets = (params: TicketListParams) => {
    calls.push(params)
    return params.sort ? Promise.resolve({ data: [22], total: 1 }) : originalTickets.promise
  }
  const table = usePagedTable<number>((page) => f.fetchPage({
    ...page, sort: sorted ? [{ id: 'id', desc: true }] : undefined,
  }, fetchTickets), { immediate: false })
  f.applyQuery({ email })
  const original = table.search()
  sorted = true
  const afterSort = table.search()
  lookup.resolve({ id: 11 })
  await afterSort
  assert.equal(calls.length, 2)
  assert.equal(lookups, 1)
  assert.deepEqual(calls.map((call) => call.filter), Array(2).fill([{ id: 'status', value: [0] }, { id: 'user_id', value: [11] }]))
  originalTickets.reject(new Error('本机模拟旧请求失败'))
  await original
  assert.deepEqual(table.data.value, [22])
  assert.equal(table.error.value, null)
  assert.equal(table.pagination.itemCount, 1)
})
