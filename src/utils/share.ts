import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { State } from '../types'

/** 把整个旅行团压缩进链接 hash，无需后端即可跨设备打开同一个团（快照，非实时同步） */
export function shareLink(s: State): string {
  const code = compressToEncodedURIComponent(JSON.stringify({ ...s, currentId: '' }))
  return `${location.origin}${location.pathname}#t=${code}`
}
export function readSharedFromHash(): State | null {
  const m = location.hash.match(/^#t=(.+)$/)
  if (!m) return null
  try {
    const s = JSON.parse(decompressFromEncodedURIComponent(m[1]) || 'null') as State | null
    return s && Array.isArray(s.members) && s.trip ? s : null
  } catch { return null }
}
export function clearHash() { history.replaceState(null, '', location.pathname + location.search) }
