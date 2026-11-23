import { computed, ref, shallowRef } from 'vue'
import type { LocationQuery } from 'vue-router'
import type { TicketFilter, TicketListParams } from '@/api/ticket'
import type { PageResult } from '@/composables/usePagedTable'

type StatusTab = '0' | '1' | 'all'
type SearchField = 'subject' | 'email' | 'id' | 'user_id'

export const SEARCH_FIELDS: { label: string; value: SearchField; placeholder: string }[] = [
  { label: '主题', value: 'subject', placeholder: '搜索工单主题...' },
  { label: '用户邮箱', value: 'email', placeholder: '输入完整邮箱' },
  { label: '工单号', value: 'id', placeholder: '输入工单号' },
  { label: '用户 ID', value: 'user_id', placeholder: '输入用户 ID' },
]

const isNumericField = (field: SearchField) => field === 'id' || field === 'user_id'

function first(q: LocationQuery, key: string): string {
  const v = q[key]
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? ''
}

type FindEmailUser = (email: string) => Promise<{ id: number } | null>

export class TicketEmailLookupError extends Error {
  constructor(cause: unknown) {
    super('未能按邮箱查找用户，请重试。', { cause })
  }
}

function createEmailScope(email: string, findUserByEmail: FindEmailUser, revision: number) {
  let lookup: Promise<number | null> | undefined
  let failed = false

  function resolveUserId() {
    // 用户列表的通用等值筛选会把纯数字转成数值，不应把非邮箱传给它。
    if (!email.includes('@')) return Promise.resolve(null)
    if (!lookup) {
      lookup = findUserByEmail(email)
        .then((user) => {
          if (!user) return null
          if (!Number.isSafeInteger(user.id) || user.id <= 0) throw new Error('无效的用户 ID')
          return user.id
        })
        .catch((cause) => {
          failed = true
          throw new TicketEmailLookupError(cause)
        })
    }
    return lookup
  }

  function retryLookup() {
    if (failed) {
      failed = false
      lookup = undefined
    }
  }

  return { email, revision, resolveUserId, retryLookup }
}

export function useTicketFilters(findUserByEmail: FindEmailUser) {
  const statusTab = ref<StatusTab>('0')
  const levels = ref<number[]>([])
  const replyStatus = ref<number | null>(null)
  const searchField = ref<SearchField>('subject')
  const keyword = ref('')
  const emailScope = shallowRef<ReturnType<typeof createEmailScope>>()
  let nextRevision = 0
  const newEmailScope = (email: string) => createEmailScope(email, findUserByEmail, ++nextRevision)

  const queryFilters = computed(() => {
    const filter: TicketFilter[] = []
    if (statusTab.value !== 'all') filter.push({ id: 'status', value: [Number(statusTab.value)] })
    if (levels.value.length) filter.push({ id: 'level', value: [...levels.value] })
    if (replyStatus.value !== null) filter.push({ id: 'reply_status', value: [replyStatus.value] })
    const field = searchField.value
    if (field !== 'email') {
      const kw = keyword.value.trim()
      if (field === 'subject' && kw) filter.push({ id: 'subject', value: kw })
      if (isNumericField(field) && /^\d+$/.test(kw)) filter.push({ id: field, value: [Number(kw)] })
    }
    return { filter, email: emailScope.value?.email }
  })
  const filterKey = computed(() => JSON.stringify([queryFilters.value.filter, emailScope.value?.revision]))

  async function fetchPage<T>(
    params: Pick<TicketListParams, 'current' | 'pageSize' | 'sort'>,
    fetchTickets: (params: Omit<TicketListParams, 'email'>) => Promise<PageResult<T>>,
  ): Promise<PageResult<T>> {
    const scope = emailScope.value
    const key = filterKey.value
    const { filter } = queryFilters.value
    if (!scope) return fetchTickets({ ...params, filter })
    // 邮箱只用于这次范围首次定位；已定位或未匹配的结果在翻页、刷新和筛选时都保留。
    const userId = await scope.resolveUserId()
    // 查找期间若已切换搜索范围或筛选，不再发出旧的列表请求。
    if (userId === null || key !== filterKey.value) return { data: [], total: 0 }
    return fetchTickets({ ...params, filter: [...filter, { id: 'user_id', value: [userId] }] })
  }

  function retryEmailLookup() {
    emailScope.value?.retryLookup()
  }

  function selectField(field: SearchField) {
    if (field === searchField.value) return
    if (field === 'email' || searchField.value === 'email' || (isNumericField(field) && !/^\d*$/.test(keyword.value.trim()))) {
      keyword.value = ''
    }
    emailScope.value = undefined
    searchField.value = field
  }

  function updateKeyword(value: string) {
    keyword.value = value
    if (searchField.value === 'email' && !value.trim()) emailScope.value = undefined
  }

  function submitEmail(): boolean {
    const submitted = keyword.value.trim()
    if (searchField.value !== 'email' || !submitted) return false
    keyword.value = submitted
    emailScope.value = newEmailScope(submitted)
    statusTab.value = 'all'
    levels.value = []
    replyStatus.value = null
    return true
  }

  function reset() {
    statusTab.value = '0'
    levels.value = []
    replyStatus.value = null
    updateKeyword('')
  }

  function applyQuery(q: LocationQuery) {
    const status = first(q, 'status')
    statusTab.value = status === '1' || status === 'all' ? status : '0'
    const level = first(q, 'level')
    levels.value = level ? level.split(',').map(Number).filter((n) => n === 0 || n === 1 || n === 2) : []
    const reply = first(q, 'reply_status')
    replyStatus.value = reply === '0' || reply === '1' ? Number(reply) : null

    // 旧邮箱深链接开启新的范围，但仍要保留显式状态、优先级和回复条件。
    const routeEmail = first(q, 'email')
    const uid = first(q, 'user_id')
    emailScope.value = routeEmail ? newEmailScope(routeEmail) : undefined
    if (routeEmail) {
      searchField.value = 'email'
      keyword.value = routeEmail
    } else if (/^\d+$/.test(uid)) {
      searchField.value = 'user_id'
      keyword.value = uid
    } else {
      searchField.value = 'subject'
      keyword.value = ''
    }
    const id = first(q, 'id')
    return /^\d+$/.test(id) ? { id: Number(id), status: status === '1' ? 1 : 0 } : null
  }

  return {
    statusTab, levels, replyStatus, searchField, keyword, queryFilters, filterKey, fetchPage,
    selectField, updateKeyword, submitEmail, retryEmailLookup, reset, applyQuery,
  }
}
