import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore, coordination, interests, offers as offerApi, session, getState, now, restrictions, visits, manLock, manKeyOf } from '../store';
import { buildInterestCard, toArDigits, responseRate, maskSub } from '../domain/rules';
import { MarriageTicker, Stars } from '../ui/widgets';
import { MarriageForm, Offer } from '../domain/types';
import { Field, Icon, Select, Sheet, TopBar, useConfirm, useToast, useUser, relDays } from '../ui/kit';
import { UnreadBell } from './Browse';

const STAGES = ['استلام', 'جلسة وساطة', 'موافقة الطرفين', 'عقد القران'];
const CITIES = ['بريدة', 'عنيزة', 'الرس', 'البكيرية', 'المذنب', 'البدائع', 'رياض الخبراء', 'الأسياح', 'القصيم', 'القصيم (أخرى)', 'خارج القصيم'];
const SKINS = ['بيضاء', 'حنطية', 'قمحية', 'سمراء', 'داكنة'];
const EDU = ['ثانوي', 'دبلوم تقني', 'بكالوريوس', 'ماجستير', 'دكتوراه'];
const BEAUTY = ['٥٠٪', '٦٠٪', '٧٠٪', '٨٠٪', '٩٠٪', '١٠٠٪'];

export function CoordinatorHome() {
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<'handover' | 'active' | 'men' | 'offers'>('handover');
  const [closing, setClosing] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState<Offer | 'new' | null>(null);
  const [formView, setFormView] = useState<string | null>(null);
  const s = useStore((x) => x);
  const mine = (c: { coordinatorId: string }) => c.coordinatorId === u.id;
  const handovers = s.interests.filter((i) => mine(i) && i.status === 'HANDED_OVER');
  const active = s.coordinations.filter((c) => mine(c) && c.status === 'active');
  const toShare = active.filter((c) => c.formSubmittedAt && !c.dataSharedAt);
  const myOffers = s.offers.filter((o) => o.officeId === u.officeId);
  const office = s.offices.find((o) => o.id === u.officeId);
  const rate = responseRate(s, u.id);
  const rating = u.coordRating;
  const [restrict, setRestrict] = useState<{ offerId?: number; userId?: string; label: string } | null>(null);
  const [why, setWhy] = useState('');
  const [startFor, setStartFor] = useState<{ offerId?: number; userId?: string; label: string } | null>(null);
  const [womanSel, setWomanSel] = useState('');
  const myWomen = myOffers.filter((o) => o.gender === 'woman' && o.status === 'active');
  type ManRow = { key: string; offerId?: number; userId?: string; label: string; line: string; own: boolean };
  const men: ManRow[] = [
    ...s.offers.filter((o) => o.gender === 'man' && o.status === 'active' && !o.restricted).map((o) => ({
      key: `o${o.id}`, offerId: o.id, label: `${toArDigits(o.id)} · ${o.displayName || o.headline}`,
      line: `${toArDigits(o.age)} سنة · ${o.marital} · ${o.city} · ${o.job}`, own: o.officeId === u.officeId })),
    ...s.users.filter((x) => x.role === 'man' && x.status === 'active' && x.payStatus === 'paid' && x.profile).map((x) => ({
      key: `u${x.id}`, userId: x.id, label: `عضو مسجّل ${maskSub(x.subscriptionNumber || '')}`,
      line: `${toArDigits(x.profile!.age)} سنة · ${x.profile!.marital} · ${x.city} · ${x.profile!.job}`, own: false })),
  ];
  const fv = formView ? s.coordinations.find((c) => c.id === formView) : undefined;

  return (
    <>
      <TopBar title={office?.name || 'لوحة المنسقة'} sub={`المنسقة ${u.fullName}`} right={<><UnreadBell /><button className="iconbtn" aria-label="خروج" onClick={() => { session.logout(); nav('/login'); }}><Icon n="logout" /></button></>} />
      <div className="scroll"><div className="pad">
        <div className="card coordhead">
          <div className="row"><b>لوحة أدائك</b>{rating && <span className="pill gold">تقييم الإدارة</span>}</div>
          <div className="kv3">
            <div><span className="big" data-testid="visits">{toArDigits(office?.visits ?? 0)}</span><span className="muted">زيارة لصفحة مكتبك</span></div>
            <div><span className="big">{rate.pct === null ? '—' : `${toArDigits(rate.pct)}٪`}</span><span className="muted">نسبة استجابتك</span></div>
            <div><span className="big">{toArDigits(office?.weddings ?? 0)}</span><span className="muted">حالة زواج</span></div>
          </div>
          {rating && <div className="ratebox"><Stars value={rating.stars} size={18} /><span className="p">{rating.note || 'شكرًا لجهودك.'}</span><span className="muted">هذا التقييم يظهر لك فقط ولا يراه العملاء.</span></div>}
          {rate.pct !== null && rate.pct < 50 && <div className="banner warn"><Icon n="warn" s={18} />نسبة استجابتك منخفضة. بادري بالرد على الطلبات المحالة إليك، فقد توقف الإدارة الحساب عند ضعف الاستجابة.</div>}
        </div>
        <div className="card">
          <div className="row"><b>شريط الأفراح في صفحة مكتبك</b>
            <button className={`switch ${office?.tickerOn ? 'on' : ''}`} role="switch" aria-checked={!!office?.tickerOn} aria-label="إظهار الشريط" onClick={() => office && visits.setTicker(office.id, !office.tickerOn)}><i /></button></div>
          <span className="muted">{office?.tickerOn ? 'الشريط ظاهر لزوار صفحة مكتبك.' : 'الشريط مخفي عن زوار صفحة مكتبك.'}</span>
          {office?.tickerOn && <MarriageTicker officeId={office.id} />}
        </div>
        <div className="kv">
          <div className="card"><span className="muted">إحالات جديدة</span><span className="big">{toArDigits(handovers.length)}</span></div>
          <div className="card"><span className="muted">بيانات بانتظار المشاركة</span><span className="big">{toArDigits(toShare.length)}</span></div>
        </div>
        <div className="seg">
          {([['handover', 'الإحالات'], ['active', 'قيد التنسيق'], ['men', 'الرجال'], ['offers', 'عروضي']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>

        {tab === 'handover' && <>
          <div className="banner info"><Icon n="info" s={18} />طلبات اهتمام وافقت عليها صاحبة العرض مبدئيًا. بيانات الرجل ظاهرة بدون جواله.</div>
          {handovers.map((i) => { const c = buildInterestCard(getState(), i); return (
            <div className="card" key={i.id}>
              <div className="row"><b>{c.maskedSub} ← العرض {toArDigits(i.toOfferId)}</b><span className="pill green">موافقة مبدئية</span></div>
              <div className="muted">{toArDigits(c.age)} سنة · {c.marital} · {c.city} · {c.job} · توافق {toArDigits(c.score)}٪</div>
              {i.message && <p className="p">«{i.message}»</p>}
              <button className="btn-sm" onClick={async () => {
                const w = coordination.duplicateWarning(i.toOfferId, u.id);
                if (w && !(await confirm({ title: 'تنبيه: عرض سبق تنسيقه', body: `المنسق ${w.coordinatorName} نسّق هذا العرض سابقًا (${toArDigits(w.attempts)} محاولات). هل تريد المتابعة؟`, confirmLabel: 'متابعة التنسيق' }))) return;
                const r = interests.startHandover(i.id); if (!r.ok) return show(r.reason, true); show('بدأ التنسيق'); setTab('active');
              }}>ابدأ التنسيق</button>
            </div>); })}
          {!handovers.length && <div className="empty"><b>لا توجد إحالات حاليًا</b></div>}
        </>}

        {tab === 'active' && <>
          {active.map((c) => (
            <div className="card" key={c.id}>
              <div className="row"><b>العرض {toArDigits(c.offerId)}</b><span className="pill green">{STAGES[c.stage]}</span></div>
              <div className="chips" style={{ gap: 4 }}>{STAGES.map((t, i) => <span key={i} className={`pill ${i <= c.stage ? 'green' : 'soft'}`}>{t}</span>)}</div>
              <div className="divider" />
              <div className="tl"><span className={`dot ${c.womanConfirmedAt ? '' : 'wait'}`}>{c.womanConfirmedAt ? <Icon n="check" s={14} /> : '١'}</span><span className="p">موافقة الفتاة النهائية</span></div>
              <div className="tl"><span className={`dot ${c.termsAcceptedAt ? '' : 'off'}`}>{c.termsAcceptedAt ? <Icon n="check" s={14} /> : '٢'}</span><span className="p">إقرار الرجل بالشروط</span></div>
              <div className="tl"><span className={`dot ${c.formSubmittedAt ? '' : 'off'}`}>{c.formSubmittedAt ? <Icon n="check" s={14} /> : '٣'}</span><span className="p">نموذج بيانات الزواج</span></div>
              <div className="tl"><span className={`dot ${c.dataSharedAt ? '' : 'off'}`}>{c.dataSharedAt ? <Icon n="check" s={14} /> : '٤'}</span><span className="p">مشاركة البيانات مع الفتاة</span></div>
              {!c.womanConfirmedAt && <button className="btn-sm" onClick={async () => { if (await confirm({ title: 'تأكيد موافقة الفتاة النهائية', body: 'هل تواصلتِ مع الفتاة وأكّدت موافقتها؟ سيصل الرجل إشعار لقراءة الشروط والإقرار بها ثم تعبئة نموذج بيانات الزواج.', confirmLabel: 'نعم، وافقت نهائيًا', cancelLabel: 'رجوع' })) { coordination.confirmWoman(c.id); show('أُشعر الرجل بقراءة الشروط وتعبئة النموذج'); } }}><Icon n="check" s={16} /> تأكيد موافقة الفتاة النهائية</button>}
              {c.womanConfirmedAt && !c.formSubmittedAt && <div className="banner warn">بانتظار إقرار الرجل بالشروط وتعبئته للنموذج.</div>}
              {c.formSubmittedAt && <div className="hstack">
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => setFormView(c.id)}>عرض النموذج</button>
                {!c.dataSharedAt && <button className="btn-sm" style={{ flex: 1 }} onClick={async () => { if (await confirm({ title: 'تأكيد مشاركة البيانات', body: 'هل شاركتِ بيانات الراغب كاملة مع الفتاة؟ سيُشعَر الطرفان بذلك.', confirmLabel: 'نعم، تمت المشاركة' })) { coordination.markShared(c.id); show('سُجّلت مشاركة البيانات مع الفتاة وأُشعر الطرفان'); } }}>تمت مشاركته مع الفتاة</button>}
              </div>}
              {c.lockUntil && !c.lockReleasedAt && c.lockUntil > now() && (
                <div className="banner info"><Icon n="lock" s={18} /><div>الرجل محجوز لك حتى {new Date(c.lockUntil).toLocaleDateString('ar-SA')}. يمكنك إتاحته لبقية المنسقين بتحديث الحالة يدويًا.
                  <button className="link" style={{ display: 'block' }} onClick={async () => { if (await confirm({ title: 'تحديث الحالة يدويًا', body: 'سيُتاح هذا الرجل لبقية المنسقين للتنسيق له. هل تريدين المتابعة؟', confirmLabel: 'نعم، أتح الرجل' })) { coordination.releaseLock(c.id); show('تم رفع القفل'); } }}>تحديث الحالة يدويًا (إتاحة الرجل)</button></div></div>)}
              <div className="hstack">
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => { coordination.advance(c.id); }}>{c.stage >= 2 ? 'تسجيل عقد القران' : 'المرحلة التالية'}</button>
                <button className="btn-sm sec" onClick={() => setClosing(c.id)}>إغلاق</button>
                <Link className="btn-sm sec" to={`/chat/${c.id}`} aria-label="محادثة"><Icon n="chat" s={16} /></Link>
              </div>
            </div>))}
          {!active.length && <div className="empty"><b>لا توجد طلبات قيد التنسيق</b></div>}
        </>}

        {tab === 'men' && <>
          <div className="banner info"><Icon n="info" s={18} />الرجال متاحون لجميع المنسقين. عند بدء التنسيق لرجل يُحجز لك ١٠ أيام ولا يستطيع غيرك التنسيق له خلالها.</div>
          {men.map((m) => {
            const lk = manLock(s, m.key, u.id);
            const mine = s.coordinations.find((c) => c.status === 'active' && c.lockUntil && !c.lockReleasedAt && c.coordinatorId === u.id && manKeyOf(s, c) === m.key);
            return (
              <div className="card" key={m.key} data-man={m.key}>
                <div className="row"><b>{m.label}</b>
                  {lk ? <span className="pill rose" data-testid="locked">جاري التنسيق له من منسق آخر</span> : mine ? <span className="pill green">قيد التنسيق لديك</span> : <span className="pill soft">متاح</span>}</div>
                <div className="muted">{m.line}</div>
                <div className="hstack">
                  <button className="btn-sm" style={{ flex: 1 }} disabled={!!lk || !myWomen.length} onClick={() => { setWomanSel(''); setStartFor({ offerId: m.offerId, userId: m.userId, label: m.label }); }}>{lk ? 'غير متاح مؤقتًا' : 'بدء التنسيق'}</button>
                  <button className="btn-sm sec" onClick={() => { setWhy(''); setRestrict({ offerId: m.offerId, userId: m.userId, label: m.label }); }}>تقييد</button>
                </div>
              </div>);
          })}
          {!men.length && <div className="empty"><b>لا يوجد رجال حاليًا</b></div>}
        </>}

        {tab === 'offers' && <>
          <div className="banner info"><Icon n="info" s={18} />يمكنك استعراض جميع بيانات الراغبين والراغبات في مكتبك والتعديل عليها.</div>
          <button className="btn" onClick={() => setEditing('new')}><Icon n="plus" /> إضافة عرض</button>
          {myOffers.filter((o) => o.gender === 'woman' || true).map((o) => (
            <div className="card" key={o.id}>
              <div className="row"><b>{toArDigits(o.id)} · {o.headline}</b><span className={`pill ${o.status === 'active' ? 'green' : 'soft'}`}>{o.status === 'active' ? 'نشط' : o.status === 'married' ? 'تزوّج' : 'مخفي'}</span></div>
              <div className="muted">{toArDigits(o.age)} سنة · {o.marital} · {o.city} · {o.job}</div>
              <div className="hstack">
                <button className="btn-sm sec" style={{ flex: 1 }} onClick={() => setEditing(o)}>عرض وتعديل البيانات</button>
                {o.status !== 'married' && !o.restricted && <button className="btn-sm sec" onClick={() => (o.status === 'active' ? offerApi.hide(o.id) : offerApi.show(o.id))}>{o.status === 'active' ? 'إخفاء' : 'إظهار'}</button>}
                {!o.restricted && o.status !== 'married' && <button className="btn-sm sec" onClick={() => { setWhy(''); setRestrict({ offerId: o.id, label: `${toArDigits(o.id)} · ${o.displayName || o.headline}` }); }}>تقييد</button>}
                {o.restricted && <span className="pill rose">مقيّد</span>}
              </div>
            </div>))}
        </>}
      </div></div>

      {closing && (
        <Sheet onClose={() => setClosing(null)} title="إغلاق">
          <h2 className="h3" style={{ fontSize: 17 }}>إغلاق الطلب</h2>
          <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة داخلية (لا تُعرض للأطراف)" />
          <button className="btn" onClick={() => { coordination.close(closing, note || 'لم يتم النصيب'); setClosing(null); setNote(''); show('أُغلق الطلب'); }}>تأكيد الإغلاق</button>
        </Sheet>)}
      {restrict && (
        <Sheet onClose={() => setRestrict(null)} title="تقييد عميل">
          <h2 className="h3" style={{ fontSize: 17 }}>تقييد: {restrict.label}</h2>
          <div className="banner warn"><Icon n="warn" s={18} />سيُمنع العميل من الدخول للتطبيق وتُغلق تنسيقاته الجارية، وتصل حالة التقييد وسببها لإدارة التطبيق.</div>
          <Field label="سبب التقييد (إلزامي)"><textarea className="textarea" data-testid="restrict-reason" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="مثال: عدم الجدية وعدم الرد على التنسيق" /></Field>
          <button className="btn" data-testid="restrict-go" onClick={() => { const r = restrictions.restrict(restrict, why); if (!r.ok) return show(r.reason, true); show('تم التقييد وأُبلغت الإدارة'); setRestrict(null); }}>تأكيد التقييد</button>
        </Sheet>)}
      {startFor && (
        <Sheet onClose={() => setStartFor(null)} title="بدء التنسيق">
          <h2 className="h3" style={{ fontSize: 17 }}>بدء التنسيق: {startFor.label}</h2>
          <Field label="اختاري من نسائك المضافات تحت اسمك">
            <Select value={womanSel} onChange={setWomanSel} placeholder="اختر الراغبة" options={myWomen.map((w) => `${toArDigits(w.id)} · ${w.displayName || w.headline}`)} />
          </Field>
          <button className="btn" disabled={!womanSel} onClick={() => {
            const id = Number(womanSel.split(' · ')[0].replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
            const r = coordination.startForMan(startFor, id); if (!r.ok) return show(r.reason, true);
            show('بدأ التنسيق وحُجز الرجل ١٠ أيام'); setStartFor(null); setTab('active');
          }}>ابدأ التنسيق</button>
        </Sheet>)}
      {editing && <OfferForm offer={editing === 'new' ? undefined : editing} officeId={u.officeId!} city={u.city} onClose={() => setEditing(null)} />}
      {fv?.form && <Sheet onClose={() => setFormView(null)} title="نموذج بيانات الزواج"><FormView f={fv.form} /></Sheet>}
    </>
  );
}

const LABELS: [keyof MarriageForm, string][] = [
  ['fullName', 'الاسم رباعي'], ['birthYear', 'تاريخ الميلاد'], ['age', 'العمر'], ['address', 'العنوان'], ['job', 'الوظيفة'], ['tribe', 'القبيلة'], ['clan', 'الفخذ'],
  ['height', 'الطول'], ['weight', 'الوزن'], ['skin', 'لون البشرة'], ['smoking', 'التدخين'], ['marital', 'الحالة الاجتماعية'], ['children', 'عدد الأطفال'],
  ['education', 'الشهادة'], ['income', 'الدخل الشهري'], ['health', 'مشكلة صحية'], ['healthNote', 'تفاصيل الصحة'], ['housing', 'مكان السكن'],
];
const WLABELS: [keyof MarriageForm, string][] = [
  ['wAgeFrom', 'العمر من'], ['wAgeTo', 'إلى'], ['wSkin', 'لون البشرة'], ['wHeight', 'الطول'], ['wWeight', 'الوزن'], ['wDivorcedWithKids', 'مطلقة معها أطفال'],
  ['wNationality', 'الجنسية'], ['wWorks', 'تعمل'], ['wCity', 'المدينة'], ['wTribal', 'قبيلية'], ['wLegalView', 'النظرة الشرعية'], ['wWantsKids', 'تريد إنجاب'], ['wEducation', 'الشهادة'],
];
function FormView({ f }: { f: MarriageForm }) {
  const rows = (L: [keyof MarriageForm, string][]) => L.filter(([k]) => f[k]).map(([k, l]) => <div className="row" key={k}><span>{l}</span><b>{String(f[k])}</b></div>);
  return (
    <div className="stack" style={{ maxHeight: '68vh', overflow: 'auto' }}>
      <h2 className="h3" style={{ fontSize: 17 }}>نموذج بيانات الزواج</h2>
      {rows(LABELS)}
      <p className="sec-title">مواصفات الزوجة المطلوبة</p>
      {rows(WLABELS)}
      <p className="sec-title">التوقيع</p>
      <div className="row"><span>التوقيع</span><b>{f.signature}</b></div>
      {f.idPhoto && <img alt="البطاقة" src={f.idPhoto} style={{ width: '100%', borderRadius: 10, border: '1px solid var(--line)' }} />}
    </div>
  );
}

function OfferForm({ offer, officeId, city, onClose }: { offer?: Offer; officeId: string; city: string; onClose: () => void }) {
  const { show } = useToast();
  const owner = useStore((s) => s.users.find((x) => x.id === offer?.linkedUserId));
  const [o, setO] = useState<Partial<Offer>>(() => offer ? { ...offer } : { gender: 'woman', marital: 'عزباء', city, nationality: 'سعودية', tribe: 'قبيلية', education: '', housing: '', country: 'السعودية' });
  const set = (k: keyof Offer, v: any) => setO((x) => ({ ...x, [k]: v }));
  const g = o.gender as 'woman' | 'man';
  const txt = (k: keyof Offer, ph: string, num = false) => <input className="input" inputMode={num ? 'numeric' : undefined} placeholder={ph} value={String(o[k] ?? '')} onChange={(e) => set(k, num ? e.target.value.replace(/\D/g, '') : e.target.value)} />;
  const save = () => {
    const age = Number(o.age);
    if (!(age >= 18) || !o.job?.trim() || (o.bio || '').trim().length < 8 || (o.wanted || '').trim().length < 8 || !o.education || !o.housing) return show('أكمل الحقول الأساسية (العمر، المهنة، المؤهل، السكن، النبذة، المواصفات)', true);
    const tags = [`${toArDigits(age)} سنة`, o.marital!, o.job!, o.housing!];
    const patch = { ...o, age, tags, headline: `${o.tribe?.startsWith('غير') ? o.tribe : o.tribe} ${o.marital} - ${o.city}`.replace(/\s+/g, ' ') } as Offer;
    if (offer) { offerApi.update(offer.id, patch); show('حُفظت التعديلات'); }
    else { offerApi.add({ ...(patch as any), officeId }); show('أُضيف العرض'); }
    onClose();
  };
  return (
    <Sheet onClose={onClose} title="بيانات العرض">
      <div className="stack" style={{ maxHeight: '74vh', overflow: 'auto' }}>
        <h2 className="h3" style={{ fontSize: 17 }}>{offer ? `بيانات العرض ${toArDigits(offer.id)}` : 'إضافة عرض'}</h2>
        {owner && <div className="banner info"><Icon n="lock" s={18} />صاحب العرض (للمنسقة فقط): {owner.fullName} · جوال {owner.phone}</div>}
        <Field label="الاسم الظاهر للأطراف الأخرى"><input className="input" maxLength={20} placeholder="مثال: نورة (اسم أول أو لقب فقط)" value={o.displayName || ''} onChange={(e) => set('displayName', e.target.value)} /></Field>
        <p className="muted" style={{ margin: '-4px 0 2px' }}>هذا هو الاسم الوحيد الذي يراه الأعضاء على العرض. لا تكتب اسمًا كاملًا ولا رقمًا.</p>
        {!offer && <div className="seg"><button className={g === 'woman' ? 'on' : ''} onClick={() => setO((x) => ({ ...x, gender: 'woman', marital: 'عزباء', nationality: 'سعودية', tribe: 'قبيلية' }))}>امرأة</button><button className={g === 'man' ? 'on' : ''} onClick={() => setO((x) => ({ ...x, gender: 'man', marital: 'غير متزوج', nationality: 'سعودي', tribe: 'قبيلي' }))}>رجل</button></div>}
        <div className="grid2">
          <Field label="العمر">{txt('age', 'العمر', true)}</Field>
          <Field label="الحالة"><Select value={o.marital || ''} onChange={(v) => set('marital', v)} options={g === 'woman' ? ['عزباء', 'مطلقة', 'أرملة'] : ['غير متزوج', 'متزوج', 'مطلق', 'أرمل']} /></Field>
        </div>
        <Field label="طبيعة العمل">{txt('job', 'المهنة')}</Field>
        <div className="grid2">
          <Field label="المدينة"><Select value={o.city || ''} onChange={(v) => set('city', v)} options={CITIES} /></Field>
          <Field label="الجنسية"><Select value={o.nationality || ''} onChange={(v) => set('nationality', v)} options={g === 'woman' ? ['سعودية', 'خليجية', 'مقيمة', 'من الخارج'] : ['سعودي', 'خليجي', 'مقيم', 'من الخارج']} /></Field>
        </div>
        <div className="grid2">
          <Field label="قبيلية أم لا"><Select value={o.tribe || ''} onChange={(v) => set('tribe', v)} options={g === 'woman' ? ['قبيلية', 'غير قبيلية'] : ['قبيلي', 'غير قبيلي']} /></Field>
          <Field label="القبيلة">{txt('tribeName', 'القبيلة')}</Field>
        </div>
        <div className="grid2">
          <Field label="الطول">{txt('height', 'سم', true)}</Field>
          <Field label="الوزن">{txt('weight', 'كجم', true)}</Field>
        </div>
        <div className="grid2">
          <Field label="لون البشرة"><Select value={o.skin || ''} onChange={(v) => set('skin', v)} options={SKINS} /></Field>
          {g === 'woman' && <Field label="نسبة الجمال"><Select value={o.beauty || ''} onChange={(v) => set('beauty', v)} options={BEAUTY} /></Field>}
        </div>
        <div className="grid2">
          <Field label="لديه/ا أولاد"><Select value={o.hasChildren || ''} onChange={(v) => set('hasChildren', v)} options={['لا', 'نعم']} /></Field>
          <Field label="عددهم">{txt('childrenCount', 'العدد', true)}</Field>
        </div>
        {g === 'woman' && <Field label="تقبل التعدد"><Select value={o.acceptsPolygamy || ''} onChange={(v) => set('acceptsPolygamy', v)} options={['نعم', 'لا', 'حسب الظروف']} /></Field>}
        <Field label="المؤهل"><Select value={o.education || ''} onChange={(v) => set('education', v)} options={EDU} /></Field>
        <Field label="السكن"><Select value={o.housing || ''} onChange={(v) => set('housing', v)} options={g === 'woman' ? ['مع أسرتها', 'مسكن مستقل'] : ['مسكن مستقل', 'شقة ملك', 'مع الأسرة', 'إيجار']} /></Field>
        <Field label="نبذة"><textarea className="textarea" value={o.bio || ''} onChange={(e) => set('bio', e.target.value)} /></Field>
        <Field label="المواصفات المطلوبة"><textarea className="textarea" value={o.wanted || ''} onChange={(e) => set('wanted', e.target.value)} /></Field>
        <button className="btn" onClick={save}>حفظ</button>
      </div>
    </Sheet>
  );
}
