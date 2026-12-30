// Carry only facts from completed files. Replays and resumable operations
// read a frozen copy, never a changing global "latest" result.
export function historyFor(records, number) {
  const context = {}
  for (const card of Object.values(records || {})) {
    const mark = card?.logs?.[0]?.imprint
    if (!mark || mark.number >= number) continue
    if (!context[mark.mode] || (context[mark.mode].serial || 0) < (mark.serial || 0))
      context[mark.mode] = structuredClone(mark)
  }
  return context
}
export function numberReport(records, entry) {
  const mark = entry.logs?.[0]?.imprint
  if (!mark) return
  mark.serial = 1 + Math.max(0, ...Object.values(records).map((x) => x?.logs?.[0]?.imprint?.serial || 0))
}
export function imprint(s, m) {
  const intro = { city: 1, rail: 2, tide: 3, summit: 4 }
  const number = m?.number || intro[s.mode]
  const key = { mode: s.mode, number, edition: s.edition, expert: s.hard, exit: s.exit }
  if (m) return { ...key, ...m.imprint?.(s) }
  if (s.hall)
    return {
      ...key,
      margin: !!s.hall.margin,
      guest: s.hall.identified ? s.hall.who : null,
      receipt: !!s.hall.traced,
    }
  if (s.tide) return { ...key, full: !!s.clue, two: !!s.found.copyHub }
  if (s.mode === 'rail') return { ...key, relay: s.relayFirst || null }
  return { ...key, entry: s.entry || null }
}
