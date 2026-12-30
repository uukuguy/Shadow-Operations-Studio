const intro = { city: 1, rail: 2, tide: 3, summit: 4 }

// Pre-06 archives predate imprints. Recover only details the archived
// report actually recorded. Never make a second visit mandatory.
function fromReport(key, card) {
  const mode = key.replace(/X$/, '')
  const number = mode === 'oriole' ? 5 : intro[mode]
  const log = card?.logs?.[0]
  if (!number || !card?.clears || !log) return
  const evidence = log.evidence || {}
  const [row, col] = (log.key || '').split('-')
  const edition = (Number(log.file?.match(/\d+/)?.[0]) || 1) - 1
  const base = { mode, number, edition: Math.max(0, edition % 12), expert: key.endsWith('X'), exit: col }
  // The original fifth chapter captured the two observers on film.
  // Their actual readings, including mistakes, survive in that roll.
  if (mode === 'oriole') {
    const o = log.recording?.ops
    if (!o) return base
    return {
      ...base,
      badge: o.plan?.badge,
      fox: o.plan?.fox,
      seen: o.initialRead,
      nod: o.reported,
      counter: o.counter,
      again: !!o.w?.again,
      first: o.first,
      pair: o.pair,
      stamp: o.plate,
      split: o.split,
    }
  }
  if (mode === 'city') return { ...base, entry: row }
  if (mode === 'rail') return { ...base, relay: col === 'relay' || col === 'front' }
  if (mode === 'tide') return { ...base, full: !!evidence.wideShot, two: col === 'copyHub' }
  return { ...base, margin: !!evidence.margin, receipt: !!evidence.trail || col === 'trail' }
}

// Carry only facts from completed files. Replays and resumable operations
// read a frozen copy, never a changing global "latest" result.
export function historyFor(records, number) {
  const context = {}
  for (const [key, card] of Object.entries(records || {})) {
    const mark = card?.logs?.[0]?.imprint ?? fromReport(key, card)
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
