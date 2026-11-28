import { useCallback, useEffect, useState } from 'react'
import type { State } from './types'
import { demoState } from './data/mock'

const KEY = 'gtp-state-v1'
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as State } catch { /* ignore */ }
  return demoState()
}
export function useApp() {
  const [s, setS] = useState<State>(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const up = useCallback((fn: (d: State) => void) => setS(prev => { const d = structuredClone(prev); fn(d); return d }), [])
  const reset = useCallback(() => setS(demoState()), [])
  const replace = useCallback((n: State) => setS(n), [])
  return { s, up, reset, replace }
}
export const uid = () => Math.random().toString(36).slice(2, 9)
export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select()
    const ok = document.execCommand('copy'); a.remove(); return ok
  }
}
