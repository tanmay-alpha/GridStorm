/** Remembers which pages' help bars the visitor closed (localStorage; ignored when unavailable). */
const KEY = 'gridstorm-help-hidden'

export function hiddenHelp(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

function save(keys: Set<string>) {
  try {
    if (keys.size) localStorage.setItem(KEY, JSON.stringify([...keys]))
    else localStorage.removeItem(KEY)
  } catch {
    // storage unavailable (private mode): the choice lasts for this page view only
  }
}

export function hideHelp(key: string) {
  const keys = hiddenHelp()
  keys.add(key)
  save(keys)
}

export function showAllHelp() {
  save(new Set())
}
