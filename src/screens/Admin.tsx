import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, admin, session } from '../store';
import { toArDigits } from '../domain/rules';
import { Icon, Sheet, TopBar, useToast, useUser, relDays } from '../ui/kit';
import { UnreadBell } from './Browse';

export function AdminHome() {
  const nav = useNavigate();
  const { show } = useToast();
  const [tab, setTab] = useState<'apps' | 'fin' | 'rep' | 'audit'>('apps');
  const [rej, setRej] = useState<string | null>(null);
  const [rf, setRf] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [amt, setAmt] = useState('');
  const s = useStore((x) => x);
  const pend = s.users.filter((u) => u.status === 'pending_review');
  const openRep = s.reports.filter((r) => r.status === 'open');
  const rev = s.payments.reduce((a, p) => a + p.amount - p.refunded, 0);
  return (
    <>
      <TopBar title="لوحة الإدارة" sub="مكتب القصيم للزواج" right={<><UnreadBell /><button className="iconbtn" aria-label="خروج" onClick={() => { session.logout(); nav('/login'); }}><Icon n="logout" /></button></>} />
      <div className="scroll"><div className="pad">
        <div className="kv">
          <div className="card"><span className="muted">بانتظار المراجعة</span><span className="big">{toArDigits(pend.length)}</span></div>
          <div className="card"><span className="muted">صافي الإيراد (ريال)</span><span className="big">{toArDigits(rev)}</span></div>
          <div className="card"><span className="muted">الأعضاء النشطون</span><span className="big">{toArDigits(s.users.filter((u) => u.status === 'active' && (u.role === 'man' || u.role === 'woman')).length)}</span></div>
          <div className="card"><span className="muted">بلاغات مفتوحة</span><span className="big">{toArDigits(openRep.length)}</span></div>
        </div>
        <div className="seg">{([['apps', 'الطلبات'], ['fin', 'المالية'], ['rep', 'البلاغات'], ['audit', 'السجل']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

        {tab === 'apps' && <>
          {pend.map((u) => (
            <div className="card" key={u.id}>
              <div className="row"><b>{u.fullName}</b><span className={`pill ${u.role === 'woman' ? 'women' : 'men'}`}>{u.role === 'woman' ? 'امرأة' : 'رجل'}</span></div>
              <div className="muted">{u.city} · {toArDigits(u.profile?.age ?? '')} سنة · {u.subscriptionNumber} · {relDays(u.createdAt)}</div>
              <p className="p">{u.profile?.bio}</p>
              <button className="btn3" onClick={() => setView(u.id)}><Icon n="eye" s={18} />&nbsp;عرض البيانات كاملة قبل القرار</button>
              <div className="hstack"><button className="btn-sm" style={{ flex: 1 }} onClick={() => { admin.approve(u.id); show('تم اعتماد الحساب'); }}>اعتماد</button>
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => setRej(u.id)}>رفض</button></div>
            </div>))}
          {!pend.length && <div className="empty"><b>لا توجد طلبات بانتظار المراجعة</b></div>}
        </>}

        {tab === 'fin' && s.payments.slice().sort((a, b) => b.at - a.at).map((p) => {
          const u = s.users.find((x) => x.id === p.userId);
          return (
            <div className="card" key={p.id}>
              <div className="row"><b>{u?.fullName}</b><b>{toArDigits(p.amount)} ريال</b></div>
              <div className="muted">{relDays(p.at)} · {p.method}{p.refunded ? ` · مسترد ${toArDigits(p.refunded)}` : ''}</div>
              {p.refunded < p.amount && <button className="btn3" onClick={() => setRf(p.id)}>استرداد</button>}
            </div>);
        })}
        {tab === 'rep' && <>
          {s.reports.map((r) => (
            <div className="card" key={r.id}><div className="row"><b>بلاغ عن الطلب {s.interests.find((i) => i.id === r.interestId)?.ref}</b><span className={`pill ${r.status === 'open' ? 'gold' : 'soft'}`}>{r.status === 'open' ? 'مفتوح' : 'مغلق'}</span></div>
              <p className="p">{r.reason}</p>{r.status === 'open' && <button className="btn3" onClick={() => admin.closeReport(r.id)}>إغلاق البلاغ</button>}</div>))}
          {!s.reports.length && <div className="empty"><b>لا توجد بلاغات</b></div>}
        </>}
        {tab === 'audit' && <div className="card"><table className="tbl"><thead><tr><th>الإجراء</th><th>المرجع</th><th>الوقت</th></tr></thead><tbody>
          {s.activity.slice(0, 60).map((a) => <tr key={a.id}><td>{a.action}</td><td>{a.ref ? toArDigits(a.ref) : ''}</td><td>{relDays(a.at)}</td></tr>)}</tbody></table>
          {!s.activity.length && <p className="muted">لا توجد أنشطة بعد.</p>}</div>}
      </div></div>

      {view && (() => { const u = s.users.find((x) => x.id === view); const p = u?.profile; if (!u || !p) return null;
        const pay = s.payments.find((x) => x.userId === u.id);
        const R = (l: string, v?: string | number) => v ? <div className="row" key={l}><span>{l}</span><b>{typeof v === 'number' ? toArDigits(v) : v}</b></div> : null;
        return (
          <Sheet onClose={() => setView(null)} title="بيانات المسجّل">
            <div className="stack" style={{ maxHeight: '72vh', overflow: 'auto' }}>
              <h2 className="h3" style={{ fontSize: 17 }}>بيانات المسجّل كاملة</h2>
              <p className="sec-title" style={{ borderTop: 0, paddingTop: 0 }}>الحساب</p>
              {R('الاسم', u.fullName)}{R('الجوال', '+966 ' + u.phone)}{R('الجنس', u.role === 'woman' ? 'أنثى' : 'ذكر')}{R('الرقم الاشتراكي', u.subscriptionNumber)}
              {R('الباقة', u.packageId === 'women' ? 'باقة النساء (شهر)' : 'الباقة الأعلى (٨ أشهر)')}{pay ? R('المبلغ المدفوع', `${pay.amount} ريال`) : null}
              <p className="sec-title">البيانات الشخصية</p>
              {R('العمر', p.age)}{R('الحالة الاجتماعية', p.marital)}{R('الدولة', p.country)}{R('المدينة', u.city)}{R('الجنسية', p.nationality)}{R('طبيعة العمل', p.job)}
              {R('الطول', p.height ? p.height + ' سم' : '')}{R('الوزن', p.weight ? p.weight + ' كجم' : '')}{R('لون البشرة', p.skin)}{R('نسبة الجمال', p.beauty)}
              {R('القبيلية', p.tribe)}{R('القبيلة', p.tribeName)}{R('أولاد', p.hasChildren === 'نعم' ? `نعم (${p.childrenCount})` : p.hasChildren)}{R('قبول التعدد', p.acceptsPolygamy)}
              {R('التعليم', p.education)}{R('السكن', p.housing)}{R('الوسيط/ة', p.mediatorId)}
              <p className="sec-title">النبذة والمواصفات</p>
              <p className="p">{p.bio}</p>
              <p className="h3">المواصفات المطلوبة</p><p className="p">{p.wanted}</p>
              <div className="hstack"><button className="btn-sm" style={{ flex: 1 }} onClick={() => { admin.approve(u.id); setView(null); show('تم اعتماد الحساب'); }}>اعتماد</button>
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => { setView(null); setRej(u.id); }}>رفض</button></div>
            </div>
          </Sheet>); })()}
      {rej && <Sheet onClose={() => setRej(null)} title="رفض"><h2 className="h3" style={{ fontSize: 17 }}>سبب الرفض (إلزامي)</h2>
        <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" onClick={() => { const r = admin.reject(rej, text); if (!r.ok) return show((r as any).reason, true); setRej(null); setText(''); }}>تأكيد الرفض</button></Sheet>}
      {rf && <Sheet onClose={() => setRf(null)} title="استرداد"><h2 className="h3" style={{ fontSize: 17 }}>استرداد مبلغ</h2>
        <input className="input" inputMode="numeric" placeholder="المبلغ بالريال" value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ''))} />
        <textarea className="textarea" placeholder="السبب (إلزامي)" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" onClick={() => { const r = admin.refund(rf, Number(amt), text); if (!r.ok) return show((r as any).reason, true); show('تم تسجيل الاسترداد'); setRf(null); setText(''); setAmt(''); }}>تأكيد</button></Sheet>}
    </>
  );
}
