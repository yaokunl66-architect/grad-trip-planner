import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X, CheckCircle2 } from 'lucide-react'
import type { Member } from '../types'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const yuan = (n: number) => `¥${Number.isInteger(n) ? n.toLocaleString('zh-CN') : n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/* ---------- Card ---------- */
export function Card({ children, className, pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return <section className={cx('rounded-2xl border border-line bg-white shadow-card', pad && 'p-4 sm:p-5', className)}>{children}</section>
}
export function CardHead({ title, sub, icon, action, className }: { title: ReactNode; sub?: ReactNode; icon?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-4 flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-ink">{icon && <span className="text-slate-400 [&>svg]:h-[17px] [&>svg]:w-[17px]">{icon}</span>}{title}</h3>
        {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/* ---------- Button ---------- */
type BtnProps = { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark'; size?: 'sm' | 'md' | 'lg'; className?: string; disabled?: boolean; type?: 'button' | 'submit'; title?: string; href?: string }
export function Button({ children, onClick, variant = 'primary', size = 'md', className, disabled, type = 'button', title, href }: BtnProps) {
  const v = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    secondary: 'bg-white text-ink border border-line hover:bg-slate-50 shadow-sm',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50',
    dark: 'bg-ink text-white hover:bg-slate-800 shadow-sm',
  }[variant]
  const s = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-9 px-3.5 text-sm gap-1.5', lg: 'h-11 px-5 text-[15px] gap-2' }[size]
  const cls = cx('inline-flex shrink-0 items-center justify-center rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 disabled:pointer-events-none disabled:opacity-40 whitespace-nowrap', v, s, className)
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={cls} title={title}>{children}</a>
  return <button type={type} title={title} disabled={disabled} onClick={onClick} className={cls}>{children}</button>
}
export function IconButton({ children, onClick, label, className }: { children: ReactNode; onClick?: () => void; label: string; className?: string }) {
  return <button aria-label={label} title={label} onClick={onClick} className={cx('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink', className)}>{children}</button>
}

/* ---------- Badge ---------- */
export type Tone = 'brand' | 'amber' | 'rose' | 'green' | 'slate' | 'blue' | 'violet'
const toneCls: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-100', amber: 'bg-amber-50 text-amber-700 ring-amber-100', rose: 'bg-rose-50 text-rose-700 ring-rose-100',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-100', slate: 'bg-slate-50 text-slate-600 ring-slate-200', blue: 'bg-sky-50 text-sky-700 ring-sky-100', violet: 'bg-violet-50 text-violet-700 ring-violet-100',
}
export function Badge({ children, tone = 'slate', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ring-1 ring-inset', toneCls[tone], className)}>{children}</span>
}

/* ---------- Avatar ---------- */
export function Avatar({ m, size = 32, ring }: { m: Pick<Member, 'name' | 'color'>; size?: number; ring?: boolean }) {
  return (
    <span title={m.name} className={cx('inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white', ring && 'ring-2 ring-white')}
      style={{ background: m.color, width: size, height: size, fontSize: Math.max(10, size * 0.4) }}>{m.name.slice(0, 1)}</span>
  )
}
export function AvatarStack({ members, size = 28, max = 6 }: { members: Pick<Member, 'id' | 'name' | 'color'>[]; size?: number; max?: number }) {
  const extra = members.length - max
  return (
    <div className="flex items-center -space-x-2">
      {members.slice(0, max).map(m => <Avatar key={m.id} m={m} size={size} ring />)}
      {extra > 0 && <span className="inline-flex items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600 ring-2 ring-white" style={{ width: size, height: size }}>+{extra}</span>}
    </div>
  )
}

/* ---------- Segmented ---------- */
export function Segmented<T extends string>({ value, onChange, items, className }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={cx('inline-flex rounded-xl bg-slate-100 p-1', className)}>
      {items.map(it => (
        <button key={it.value} onClick={() => onChange(it.value)} className={cx('h-8 flex-1 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-all', value === it.value ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink')}>{it.label}</button>
      ))}
    </div>
  )
}

/* ---------- Progress ---------- */
export function Bar({ value, className, color = 'bg-brand-500', track = 'bg-slate-100', h = 'h-1.5' }: { value: number; className?: string; color?: string; track?: string; h?: string }) {
  return <div className={cx('overflow-hidden rounded-full', track, h, className)}><div className={cx('h-full rounded-full transition-all duration-500', color)} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
}

/* ---------- Stat ---------- */
export function Stat({ label, value, hint, tone }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: 'rose' | 'green' }) {
  return (
    <div className="min-w-0">
      <div className="text-[12px] text-muted">{label}</div>
      <div className={cx('num mt-1 truncate text-xl font-semibold tracking-tight', tone === 'rose' ? 'text-rose-600' : tone === 'green' ? 'text-emerald-600' : 'text-ink')}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-[12px] text-muted">{hint}</div>}
    </div>
  )
}

/* ---------- Form ---------- */
export const inputCls = 'h-10 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 disabled:bg-slate-50 disabled:text-slate-500'
export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return <label className={cx('block min-w-0', className)}><span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>{children}{hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}</label>
}

/* ---------- Sheet (移动端底部抽屉 / 桌面端居中对话框) ---------- */
export function Sheet({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="anim-fade absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('anim-rise relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-pop sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <IconButton label="关闭" onClick={onClose}><X size={18} /></IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- Toast ---------- */
const ToastCtx = createContext<(msg: string) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ t: string; k: number } | null>(null)
  const show = useCallback((t: string) => setMsg({ t, k: Date.now() }), [])
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 2200); return () => clearTimeout(id) }, [msg])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div key={msg.k} className="anim-rise pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 lg:bottom-8">
          <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-pop"><CheckCircle2 size={16} className="text-brand-300" />{msg.t}</div>
        </div>
      )}
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/* ---------- Empty ---------- */
export function Empty({ icon, title, desc, action }: { icon: ReactNode; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">{icon}</div>
      <div className="text-sm font-semibold text-ink">{title}</div>
      {desc && <p className="mt-1 max-w-xs text-[13px] text-muted">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ---------- Page header ---------- */
export function PageHead({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="text-[22px] font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  )
}

/* ---------- Relative time ---------- */
export function ago(ts: number) {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} 小时前`
  return `${Math.round(h / 24)} 天前`
}

/* ---------- Tabs（下划线式，页面内分区） ---------- */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; count?: number }[] }) {
  return (
    <div className="no-scrollbar -mx-4 mb-5 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      <div className="flex gap-6">
        {items.map(it => (
          <button key={it.value} onClick={() => onChange(it.value)} className={cx('relative flex h-10 shrink-0 items-center gap-1.5 text-sm font-medium transition-colors', value === it.value ? 'text-ink' : 'text-muted hover:text-ink')}>
            {it.label}{it.count != null && <span className={cx('num rounded-full px-1.5 text-[11px]', value === it.value ? 'bg-ink text-white' : 'bg-slate-100 text-slate-500')}>{it.count}</span>}
            {value === it.value && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-ink" />}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------- Callout（统一的提示条：中性底 + 语义色竖线） ---------- */
export function Callout({ tone = 'info', icon, title, children, action, className }: { tone?: 'info' | 'warn' | 'good' | 'bad'; icon?: ReactNode; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  const bar = { info: 'bg-sky-500', warn: 'bg-amber-500', good: 'bg-emerald-500', bad: 'bg-rose-500' }[tone]
  const ic = { info: 'text-sky-600', warn: 'text-amber-600', good: 'text-emerald-600', bad: 'text-rose-600' }[tone]
  return (
    <div className={cx('relative flex items-start gap-3 overflow-hidden rounded-xl border border-line bg-slate-50/70 py-3 pl-4 pr-3 text-[13px] leading-relaxed text-slate-700', className)}>
      <span className={cx('absolute inset-y-0 left-0 w-[3px]', bar)} />
      {icon && <span className={cx('mt-0.5 shrink-0 [&>svg]:h-4 [&>svg]:w-4', ic)}>{icon}</span>}
      <div className="min-w-0 flex-1">{title && <div className="font-semibold text-ink">{title}</div>}{children}</div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

/* ---------- 表格样式 ---------- */
export const th = 'px-3 py-2.5 text-left text-[12px] font-medium text-muted whitespace-nowrap'
export const td = 'px-3 py-3 text-[13px] text-slate-700 align-middle'
