import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ActivityKind, State } from './types'
import { demoState } from './data/mock'
import { track } from './utils/track'

const KEY = 'gtp-state-v3'
export function normalize(s: State): State | null {
  if (!s || s.version !== 3 || !Array.isArray(s.members) || !s.trip) return null
  return { ...s, locked: s.locked ?? null, votes: s.votes ?? {}, expenses: s.expenses ?? [], items: s.items ?? [], tasks: s.tasks ?? [], activity: s.activity ?? [] }
}
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) { const s = normalize(JSON.parse(raw)); if (s) return s } } catch { /* ignore */ }
  return demoState()
}

export const uid = () => Math.random().toString(36).slice(2, 9)
/** 在 up() 内调用：记录团动态 */
export function log(d: State, kind: ActivityKind, text: string, actorId = d.currentId) {
  d.activity.unshift({ id: uid(), ts: Date.now(), actorId, kind, text })
  d.activity = d.activity.slice(0, 60)
}

export function useAppState() {
  const [s, setS] = useState<State>(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const up = useCallback((fn: (d: State) => void) => setS(prev => { const d = structuredClone(prev); fn(d); return d }), [])
  const reset = useCallback(() => { track('demo_reset'); setS(demoState()) }, [])
  const replace = useCallback((n: State) => setS(normalize(n) ?? demoState()), [])
  return { s, up, reset, replace }
}
export type App = ReturnType<typeof useAppState>
export const AppCtx = createContext<App | null>(null)
export const useApp = () => useContext(AppCtx)!

export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select()
    const ok = document.execCommand('copy'); a.remove(); return ok
  }
}
