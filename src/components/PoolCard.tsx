import { useState } from 'react'
import { Landmark, Settings2, BellRing, Check, TrendingDown, TrendingUp } from 'lucide-react'
import { useApp, copyText, log, uid } from '../store'
import { Card, CardHead, Button, Avatar, Sheet, Field, Bar, inputCls, yuan, useToast, cx } from './ui'
import { poolStats } from '../utils/pool'
import { track } from '../utils/track'

/**
 * 公共资金池：每人预存 → 统一支付 → 结束时多退少补。
 * 资金实际由保管人持有（如微信 / 支付宝），本工具只记账、不经手资金。
 */
export default function PoolCard({ compact }: { compact?: boolean }) {
  const { s, up } = useApp()
  const toast = useToast()
  const [setup, setSetup] = useState(false)
  const st = poolStats(s)
  const name = (id: string) => s.members.find(m => m.id === id)?.name ?? '—'
  const me = s.members.find(m => m.id === s.currentId)!
  const canManage = me.role === 'leader' || me.id === s.pool?.keeperId

  if (!st) return (
    <Card className="border-dashed">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Landmark size={22} /></div>
        <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-ink">开启公共资金池</div><div className="text-[13px] text-muted">每人先交一笔（如 ¥800），吃饭门票统一从池里付，最后多退少补，不用每顿饭都 AA</div></div>
        <Button onClick={() => setSetup(true)}>开启</Button>
      </div>
      <PoolSetup open={setup} onClose={() => setSetup(false)} />
    </Card>
  )

  const remind = `💰 资金池提醒：每人 ¥${st.perPerson}，交给 ${name(st.keeperId)}。\n还差：${st.unpaid.map(u => `${name(u.id)} ¥${u.lack}`).join('、')}\n当前余额 ¥${st.balance}，已从池里支出 ¥${st.spentFromPool}。`
  return (
    <Card>
      <CardHead icon={<Landmark size={18} />} title="公共资金池" sub={`每人 ${yuan(st.perPerson)} · 保管人 ${name(st.keeperId)} · 只记账不经手资金`} action={canManage && <Button size="sm" variant="ghost" onClick={() => setSetup(true)}><Settings2 size={14} />设置</Button>} />
      <div className="grid grid-cols-3 gap-3">
        <div><div className="text-[12px] text-muted">当前余额</div><div className={cx('num mt-0.5 text-2xl font-semibold tracking-tight', st.balance < st.perPerson ? 'text-rose-600' : 'text-ink')}>{yuan(st.balance)}</div></div>
        <div><div className="text-[12px] text-muted">已交</div><div className="num mt-0.5 text-lg font-semibold text-ink">{yuan(st.deposited)}<span className="text-[12px] font-normal text-muted"> / {yuan(st.target)}</span></div></div>
        <div><div className="text-[12px] text-muted">已从池支出</div><div className="num mt-0.5 text-lg font-semibold text-ink">{yuan(st.spentFromPool)}</div></div>
      </div>
      <div className="mt-3">
        <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" title={`已支出 ${yuan(st.spentFromPool)}，余额 ${yuan(st.balance)}，未交 ${yuan(st.target - st.deposited)}`}>
          <div className="h-full bg-[#f47230]" style={{ width: `${(st.spentFromPool / st.target) * 100}%` }} />
          <div className="ml-[2px] h-full bg-[#257de0]" style={{ width: `${(Math.max(0, st.balance) / st.target) * 100}%` }} />
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted"><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#f47230]" />已支出</span><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#257de0]" />余额</span><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-slate-200" />未交</span></div>
      </div>

      <div className={cx('mt-4 flex items-start gap-2.5 rounded-xl p-3 text-[13px]', st.projected < 0 ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-900')}>
        {st.projected < 0 ? <TrendingDown size={17} className="mt-0.5 shrink-0" /> : <TrendingUp size={17} className="mt-0.5 shrink-0" />}
        <div>
          <b>预测：</b>按预算拼图，剩余还要花约 {yuan(Math.round(st.remainingNeed))}。
          {st.projected < 0 ? <>全员交齐后仍差 <b className="num">{yuan(Math.round(-st.projected))}</b>，建议每人追加 <b className="num">{yuan(Math.ceil(-st.perHead / 10) * 10)}</b>。</> : <>全员交齐后预计结余 <b className="num">{yuan(Math.round(st.projected))}</b>，每人约退 <b className="num">{yuan(Math.floor(st.perHead))}</b>。</>}
          {!compact && st.projected < 0 && canManage && <button className="ml-1 font-medium text-brand-700 underline-offset-2 hover:underline" onClick={() => { const add = Math.ceil(-st.perHead / 10) * 10; up(x => { x.pool!.perPerson += add; log(x, 'trip', `发起资金池追加：每人 +¥${add}`) }); track('pool_topup', { add }); toast(`已发起追加，每人 +¥${add}`) }}>发起追加</button>}
        </div>
      </div>

      {!compact && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-[13px]"><span className="font-medium text-ink">交款情况</span><span className="text-muted">{s.members.length - st.unpaid.length}/{s.members.length} 已交齐</span></div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {st.byMember.map(b => { const m = s.members.find(x => x.id === b.id)!; const ok = b.paid >= st.perPerson; return (
              <li key={b.id} className="flex items-center gap-2 text-[12.5px]">
                <Avatar m={m} size={24} />
                <div className="min-w-0 flex-1"><div className="truncate text-slate-700">{m.name}</div><Bar value={b.paid / st.perPerson} h="h-1" color={ok ? 'bg-brand-500' : 'bg-amber-400'} /></div>
                {ok ? <Check size={14} className="shrink-0 text-brand-600" /> : canManage ? <button className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700 hover:bg-brand-50 hover:text-brand-700" onClick={() => { const lack = st.perPerson - b.paid; up(x => { x.expenses.unshift({ id: uid(), title: `${m.name} 交入资金池`, payerId: m.id, amount: lack, category: '资金池', participants: [st.keeperId], kind: 'deposit', day: -1, ts: Date.now() }); log(x, 'expense', `${m.name} 交入资金池 ¥${lack}`) }); track('pool_deposit'); toast(`已记录 ${m.name} 交款 ¥${lack}`) }}>已交</button> : <span className="num shrink-0 text-[11px] text-amber-700">差{b.paid ? st.perPerson - b.paid : st.perPerson}</span>}
              </li>
            ) })}
          </ul>
          {st.unpaid.length > 0 && <Button variant="secondary" size="sm" className="mt-3" onClick={async () => { if (await copyText(remind)) { track('pool_remind'); toast('催款文案已复制') } }}><BellRing size={14} />复制催交文案</Button>}
          <p className="mt-3 text-[11px] leading-relaxed text-muted">结束时，「最简结算」会把资金池结余退款、个人垫付报销和追加款一起算进最少转账清单。行程中途结算等于提前解散资金池，建议回来后再结。</p>
        </div>
      )}
      <PoolSetup open={setup} onClose={() => setSetup(false)} />
    </Card>
  )
}

function PoolSetup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, up } = useApp()
  const toast = useToast()
  const leader = s.members.find(m => m.role === 'leader')!
  const [f, setF] = useState({ keeperId: s.pool?.keeperId ?? leader.id, perPerson: s.pool?.perPerson ?? 800 })
  const [k, setK] = useState(false)
  if (open && !k) { setK(true); setF({ keeperId: s.pool?.keeperId ?? leader.id, perPerson: s.pool?.perPerson ?? 800 }) }
  if (!open && k) setK(false)
  return (
    <Sheet open={open} onClose={onClose} title="资金池设置" footer={<>
      {s.pool?.enabled && <Button variant="danger" size="lg" onClick={() => { if (confirm('关闭资金池？已记录的交款与池付消费会保留在账本里')) { up(x => { x.pool = { ...x.pool!, enabled: false } }); onClose() } }}>关闭</Button>}
      <Button size="lg" className="flex-1" disabled={f.perPerson <= 0} onClick={() => { up(x => { x.pool = { enabled: true, ...f }; log(x, 'trip', `${x.pool && s.pool?.enabled ? '更新' : '开启'}了资金池：每人 ¥${f.perPerson}`) }); track('pool_setup', f); toast('资金池已保存'); onClose() }}>保存</Button>
    </>}>
      <div className="space-y-4">
        <Field label="每人预存（元）" hint="参考：预算拼图人均 × 1.1，留出余量"><input type="number" min={0} step={50} inputMode="numeric" className={inputCls} value={f.perPerson} onChange={e => setF({ ...f, perPerson: +e.target.value })} /></Field>
        <Field label="保管人（钱交给谁）"><select className={inputCls} value={f.keeperId} onChange={e => setF({ ...f, keeperId: e.target.value })}>{s.members.map(m => <option key={m.id} value={m.id}>{m.name}{m.role === 'leader' ? '（团长）' : ''}</option>)}</select></Field>
        <div className="rounded-xl bg-slate-50 p-3 text-[12px] leading-relaxed text-muted">规则：交款记为「成员 → 保管人」；记账时选「从资金池付」，这笔钱从池里扣；个人垫付照常记。最后结算时，结余按应摊退回，不够的按应摊补齐。</div>
      </div>
    </Sheet>
  )
}
