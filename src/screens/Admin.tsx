import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, admin, session, restrictions } from '../store';
import { toArDigits, PACKAGES, responseRate } from '../domain/rules';
import { Field, Icon, Select, Sheet, TopBar, useToast, useUser, relDays } from '../ui/kit';
import { BannerCard, Stars } from '../ui/widgets';
import { UnreadBell } from './Browse';

export function AdminHome() {
  const nav = useNavigate();
  const { show } = useToast();
  const [tab, setTab] = useState<'apps' | 'coords' | 'restr' | 'ads' | 'fin' | 'rep' | 'audit'>('apps');
  const [rateFor, setRateFor] = useState<string | null>(null);
  const [stars, setStars] = useState(5);
  const [susp, setSusp] = useState<string | null>(null);
  const [nb, setNb] = useState({ title: '', subtitle: '', theme: 'green' as 'green' | 'gold' | 'rose' | 'blue' });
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
        <div className="seg">{([['apps', 'الطلبات'], ['coords', 'المنسقون'], ['restr', 'التقييد'], ['ads', 'الإعلانات'], ['fin', 'المالية'], ['rep', 'البلاغات'], ['audit', 'السجل']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

        {tab === 'apps' && <>
          {pend.map((u) => (
            <div className="card" key={u.id}>
              <div className="row"><b>{u.fullName}</b><span className={`pill ${u.role === 'woman' ? 'women' : 'men'}`}>{u.role === 'woman' ? 'امرأة' : 'رجل'}</span></div>
              <div className="muted">{u.city} · {toArDigits(u.profile?.age ?? '')} سنة · {u.subscriptionNumber} · {relDays(u.createdAt)}</div>
              <p className="p">{u.profile?.bio}</p>
              <button className="btn3" onClick={() => setView(u.id)}><Icon n="eye" s={18} />&nbsp;عرض البيانات كاملة قبل القرار</button>
              <div className="hstack"><button className="btn-sm" style={{ flex: 1 }} onClick={() => { const r = admin.approve(u.id); if (!r.ok) return show(r.reason, true); show('تم اعتماد الحساب'); }}>اعتماد</button>
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => setRej(u.id)}>رفض</button></div>
            </div>))}
          {!pend.length && <div className="empty"><b>لا توجد طلبات بانتظار المراجعة</b></div>}
        </>}

        {tab === 'coords' && <>
          <div className="banner info"><Icon n="info" s={18} />التقييم يظهر للمنسق فقط. يمكنك إيقاف المنسق عند ضعف استجابته للعملاء.</div>
          {s.users.filter((x) => x.role === 'coordinator').map((c) => {
            const r = responseRate(s, c.id); const off = s.offices.find((o) => o.id === c.officeId);
            return (
              <div className="card" key={c.id} data-coord={c.id}>
                <div className="row"><b>{c.fullName}</b>{c.status === 'suspended' ? <span className="pill rose">موقوف</span> : <span className="pill green">نشط</span>}</div>
                <div className="muted">{off?.name} · زيارات {toArDigits(off?.visits ?? 0)} · استجابة {r.pct === null ? '—' : `${toArDigits(r.pct)}٪`} ({toArDigits(r.responded)}/{toArDigits(r.total)})</div>
                {c.coordRating ? <div className="hstack"><Stars value={c.coordRating.stars} size={16} /><span className="muted">{c.coordRating.note}</span></div> : <span className="muted">لم يُقيَّم بعد</span>}
                {c.suspension && <p className="p">سبب الإيقاف: {c.suspension.reason}</p>}
                <div className="hstack">
                  <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => { setStars(c.coordRating?.stars ?? 5); setText(c.coordRating?.note ?? ''); setRateFor(c.id); }}>تقييم</button>
                  {c.status === 'suspended'
                    ? <button className="btn-sm" style={{ flex: 1 }} onClick={() => { admin.reactivateCoordinator(c.id); show('أُعيد تفعيل المنسق'); }}>إعادة تفعيل</button>
                    : <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => { setText(''); setSusp(c.id); }}>إيقاف</button>}
                </div>
              </div>);
          })}
        </>}

        {tab === 'restr' && <>
          <div className="banner info"><Icon n="info" s={18} />جميع حالات التقييد التي نفّذها المنسقون مع أسبابها.</div>
          {s.restrictions.map((r) => (
            <div className="card" key={r.id}>
              <div className="row"><b>{r.label}</b><span className={`pill ${r.liftedAt ? 'soft' : 'rose'}`}>{r.liftedAt ? 'مرفوع' : 'مقيّد'}</span></div>
              <div className="muted">{r.gender === 'woman' ? 'امرأة' : 'رجل'} · بواسطة {r.byName} · {relDays(r.at)}</div>
              <p className="p">السبب: {r.reason}</p>
              {!r.liftedAt && <button className="btn3" onClick={() => { restrictions.lift(r.id); show('رُفع التقييد'); }}>رفع التقييد</button>}
            </div>))}
          {!s.restrictions.length && <div className="empty"><b>لا توجد حالات تقييد</b></div>}
        </>}

        {tab === 'ads' && <>
          <div className="card">
            <b>إضافة بنر إعلاني</b>
            <Field label="العنوان"><input className="input" data-testid="ad-title" maxLength={50} value={nb.title} onChange={(e) => setNb({ ...nb, title: e.target.value })} /></Field>
            <Field label="النص الفرعي"><input className="input" maxLength={90} value={nb.subtitle} onChange={(e) => setNb({ ...nb, subtitle: e.target.value })} /></Field>
            <Field label="اللون"><Select value={{ green: 'أخضر', gold: 'ذهبي', rose: 'وردي', blue: 'أزرق' }[nb.theme]} options={['أخضر', 'ذهبي', 'وردي', 'أزرق']}
              onChange={(v) => setNb({ ...nb, theme: ({ 'أخضر': 'green', 'ذهبي': 'gold', 'وردي': 'rose', 'أزرق': 'blue' } as const)[v as 'أخضر'] })} /></Field>
            <p className="muted">معاينة</p>
            <BannerCard b={{ title: nb.title || 'عنوان الإعلان', subtitle: nb.subtitle || 'نص فرعي', theme: nb.theme }} />
            <button className="btn" data-testid="ad-add" onClick={() => { const r = admin.addBanner({ ...nb, link: undefined }); if (!r.ok) return show(r.reason, true); setNb({ title: '', subtitle: '', theme: 'green' }); show('أُضيف البنر وظهر في أعلى الصفحة الرئيسية'); }}>نشر البنر</button>
          </div>
          {s.banners.map((b) => (
            <div className="card" key={b.id}>
              <BannerCard b={b} />
              <div className="hstack">
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => admin.toggleBanner(b.id)}>{b.active ? 'إيقاف الظهور' : 'تفعيل'}</button>
                <button className="btn-sm sec" onClick={() => admin.removeBanner(b.id)}>حذف</button>
              </div>
            </div>))}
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
              {R('الباقة', u.packageId ? `${PACKAGES[u.packageId].label} (${PACKAGES[u.packageId].durationLabel})` : '')}{pay ? R('المبلغ المدفوع', `${pay.amount} ريال`) : null}
              <p className="sec-title">الهوية</p>
              {u.idPhoto ? <>
                {R('رقم الهوية', u.idNumber)}{R('الفحص الآلي الأولي', u.idChecks)}
                <img alt="هوية العميل" src={u.idPhoto} style={{ width: '100%', borderRadius: 10, border: '1px solid var(--line)' }} />
                <div className="banner info"><Icon n="info" s={18} />الفحص الآلي أوّلي فقط (أبعاد ووضوح الصورة وصحة رقم الهوية). طابق الاسم والرقم والصورة بنفسك قبل الاعتماد.</div>
                <button className={`btn-sm ${u.idVerifiedAt ? 'sec' : ''}`} data-testid="verify-id" onClick={() => admin.verifyId(u.id, !u.idVerifiedAt)}>{u.idVerifiedAt ? 'تمت مطابقة الهوية ✓ (إلغاء)' : 'اعتماد مطابقة الهوية'}</button>
              </> : <div className="banner warn"><Icon n="warn" s={18} />لم يرفق العميل هوية.</div>}
              <p className="sec-title">البيانات الشخصية</p>
              {R('العمر', p.age)}{R('الحالة الاجتماعية', p.marital)}{R('الدولة', p.country)}{R('المدينة', u.city)}{R('الجنسية', p.nationality)}{R('طبيعة العمل', p.job)}
              {R('الطول', p.height ? p.height + ' سم' : '')}{R('الوزن', p.weight ? p.weight + ' كجم' : '')}{R('لون البشرة', p.skin)}{R('نسبة الجمال', p.beauty)}
              {R('القبيلية', p.tribe)}{R('القبيلة', p.tribeName)}{R('أولاد', p.hasChildren === 'نعم' ? `نعم (${p.childrenCount})` : p.hasChildren)}{R('قبول التعدد', p.acceptsPolygamy)}
              {R('التعليم', p.education)}{R('السكن', p.housing)}{R('الوسيط/ة', p.mediatorId)}
              <p className="sec-title">النبذة والمواصفات</p>
              <p className="p">{p.bio}</p>
              <p className="h3">المواصفات المطلوبة</p><p className="p">{p.wanted}</p>
              <div className="hstack"><button className="btn-sm" style={{ flex: 1 }} onClick={() => { const r = admin.approve(u.id); if (!r.ok) return show(r.reason, true); setView(null); show('تم اعتماد الحساب'); }}>اعتماد</button>
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => { setView(null); setRej(u.id); }}>رفض</button></div>
            </div>
          </Sheet>); })()}
      {rateFor && <Sheet onClose={() => setRateFor(null)} title="تقييم المنسق">
        <h2 className="h3" style={{ fontSize: 17 }}>تقييم {s.users.find((x) => x.id === rateFor)?.fullName}</h2>
        <Stars value={stars} onChange={setStars} size={30} />
        <textarea className="textarea" placeholder="ملاحظة للمنسق (اختياري)" value={text} onChange={(e) => setText(e.target.value)} />
        <p className="muted">يظهر التقييم للمنسق فقط ولا يراه العملاء.</p>
        <button className="btn" data-testid="rate-save" onClick={() => { admin.rate(rateFor, stars, text); setRateFor(null); setText(''); show('حُفظ التقييم'); }}>حفظ التقييم</button></Sheet>}
      {susp && <Sheet onClose={() => setSusp(null)} title="إيقاف منسق">
        <h2 className="h3" style={{ fontSize: 17 }}>إيقاف {s.users.find((x) => x.id === susp)?.fullName}</h2>
        <div className="banner warn"><Icon n="warn" s={18} />لن يتمكن المنسق من الدخول حتى تعيد تفعيله، ويختفي مكتبه من الصفحة الرئيسية.</div>
        <textarea className="textarea" data-testid="susp-reason" placeholder="سبب الإيقاف (إلزامي) — مثل ضعف الاستجابة للعملاء" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" data-testid="susp-go" onClick={() => { const r = admin.suspendCoordinator(susp, text); if (!r.ok) return show(r.reason, true); setSusp(null); setText(''); show('أُوقف المنسق'); }}>تأكيد الإيقاف</button></Sheet>}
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
