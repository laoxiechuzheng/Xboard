export function canSaveEdit(draft: string, current: string) {
  return !!draft.trim() && draft.trim() !== current.trim()
}

export function editShortcut(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'isComposing' | 'keyCode'>) {
  if (e.isComposing || e.keyCode === 229) return
  if (e.key === 'Escape') return 'cancel'
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) return 'save'
}

export function shouldFollowMessages(
  ticketChanged: boolean, maxId: number, previousMax: number, force: boolean, nearBottom: boolean,
) {
  return ticketChanged || (maxId > previousMax && (force || nearBottom))
}
