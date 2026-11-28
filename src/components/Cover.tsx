import type { Dest } from '../types'
import { cx } from './ui'

const GRAD: Record<string, string> = {
  chongqing: 'linear-gradient(135deg,#1e1b4b 0%,#7c2d12 55%,#f59e0b 100%)',
}
/** 目的地封面：有实拍图用图（站内托管，国内访问稳定），否则用品牌渐变兜底 */
export default function Cover({ d, className, children, overlay = true }: { d: Dest; className?: string; children?: React.ReactNode; overlay?: boolean }) {
  return (
    <div className={cx('relative overflow-hidden bg-slate-200', className)} style={!d.photo ? { background: GRAD[d.id] ?? 'linear-gradient(135deg,#12655b,#43b8a4)' } : undefined}>
      {d.photo && <img src={d.photo} alt={d.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      {!d.photo && <div className="absolute inset-0 flex items-center justify-center text-[64px] font-black tracking-widest text-white/15">{d.name}</div>}
      {overlay && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />}
      {children && <div className="relative h-full">{children}</div>}
    </div>
  )
}
