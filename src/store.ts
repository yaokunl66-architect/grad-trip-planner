import { useCallback, useEffect, useState } from 'react'
import type { State } from './types'
import { demoState } from './data/mock'
import { track } from './utils/track'

const KEY = 'gtp-state-v2'
/** 兼容旧版本数据：缺字段补默认值 */
export function normalize(s: State): State {
  return { ...s, locked: s.locked ?? null, votes: s.votes ?? {}, expenses: s.expenses ?? [], items: s.items ?? [] }
}
function load(): State {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem('gtp-state-v1')
    if (raw) return normalize(JSON.parse(raw) as State)
  } catch { /* ignore */ }
  return demoState()
}
export function useApp() {
  const [s, setS] = useState<State>(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const up = useCallback((fn: (d: State) => void) => setS(prev => { const d = structuredClone(prev); fn(d); return d }), [])
  const reset = useCallback(() => { track('demo_reset'); setS(demoState()) }, [])
  const replace = useCallback((n: State) => setS(normalize(n)), [])
  return { s, up, reset, replace }
}
export const uid = () => Math.random().toString(36).slice(2, 9)
export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select()
    const ok = document.execCommand('copy'); a.remove(); return ok
  }
}
