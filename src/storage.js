// Some local file viewers and private windows deny localStorage. Keep
// snapshots in this tab so that returning to the menu never loses a case.
export function createStore(resolve = () => globalThis.localStorage) {
  const prefix = 'so.v2.'
  const pending = new Map()
  let unavailable = false
  return {
    get temporary() {
      return unavailable || pending.size > 0
    },
    read(key) {
      let raw = pending.get(key)
      if (raw === undefined) {
        try {
          raw = resolve().getItem(prefix + key)
        } catch {
          unavailable = true
          return null
        }
      }
      try {
        return raw == null ? null : JSON.parse(raw)
      } catch {
        return null
      }
    },
    write(key, value) {
      const raw = JSON.stringify(value)
      try {
        resolve().setItem(prefix + key, raw)
        pending.delete(key)
        unavailable = false
        return true
      } catch {
        pending.set(key, raw)
        return false
      }
    },
  }
}
