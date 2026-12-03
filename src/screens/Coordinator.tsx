import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore, coordination, interests, offers as offerApi, session, getState } from '../store';
import { buildInterestCard, toArDigits } from '../domain/rules';
import { Chips, Field, Icon, Sheet, TopBar, useToast, useUser, relDays } from '../ui/kit';
import { UnreadBell } from './Browse';

const STAGES = ['استلام', 'جلسة وساطة', 'موافقة الطرفين', 'عقد القران'];

export function CoordinatorHome() {
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const [tab, setTab] = useState<'handover' | 'requests' | 'active' | 'offers'>('handover');
  const [view, setView] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const s = useStore((x) => x);
  const mine = (c: { coordinatorId: string }) => c.coordinatorId === u.id;
  const handovers = s.interests.filter((i) => mine(i) && i.status === 'HANDED_OVER');
  const requests = s.coordinations.filter((c) => mine(c) && c.status === 'requested');
  const active = s.coordinations.filter((c) => mine(c) && c.status === 'active');
  const myOffers = s.offers.filter((o) => o.officeId === u.officeId);
  const office = s.offices.find((o) => o.id === u.officeId);

  const startConsult = (id: string, offerId: number) => {
    const w = coordination.duplicateWarning(offerId, u.id);
    if (w && !confirm(`تنبيه: المنسق ${w.coordinatorName} نسّق هذا العرض سابقًا (${toArDigits(w.attempts)} محاولات). هل تريد المتابعة؟`)) return;
    coordination.start(id); show('بدأ التنسيق');
  };

  return (
    <>
      <TopBar title={office?.name || 'لوحة المنسقة'} sub={`المنسقة ${u.fullName}`} right={<><UnreadBell /><button className="iconbtn" aria-label="خروج" onClick={() => { session.logout(); nav('/login'); }}><Icon n="logout" /></button></>} />
      <div className="scroll"><div className="pad">
        <div className="kv">
          <div className="card"><span className="muted">إحالات جديدة</span><span className="big">{toArDigits(handovers.length)}</span></div>
          <div className="card"><span className="muted">طلبات مشاورة</span><span className="big">{toArDigits(requests.length)}</span></div>
        </div>
        <div className="seg" style={{ flexWrap: 'wrap' }}>
          {([['handover', 'الإحالات'], ['requests', 'المشاورات'], ['active', 'قيد التنسيق'], ['offers', 'العروض']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>

        {tab === 'handover' && <>
          <div className="banner info"><Icon n="info" s={18} />طلبات اهتمام وافقت عليها صاحبة العرض مبدئيًا. بيانات الرجل ظاهرة بدون جواله.</div>
          {handovers.map((i) => { const c = buildInterestCard(getState(), i); return (
            <div className="card" key={i.id}>
              <div className="row"><b>{c.maskedSub} ← العرض {toArDigits(i.toOfferId)}</b><span className="pill green">موافقة مبدئية</span></div>
              <div className="muted">{toArDigits(c.age)} سنة · {c.marital} · {c.city} · {c.job} · توافق {toArDigits(c.score)}٪</div>
              {i.message && <p className="p">«{i.message}»</p>}
              <div className="hstack"><button className="btn-sm" style={{ flex: 1 }} onClick={() => {
                const w = coordination.duplicateWarning(i.toOfferId, u.id);
                if (w && !confirm(`تنبيه: المنسق ${w.coordinatorName} نسّق هذا العرض سابقًا (${toArDigits(w.attempts)} محاولات). متابعة؟`)) return;
                interests.startHandover(i.id); show('بدأ التنسيق'); setTab('active');
              }}>ابدأ التنسيق</button></div>
            </div>); })}
          {!handovers.length && <div className="empty"><b>لا توجد إحالات حاليًا</b></div>}
        </>}

        {tab === 'requests' && <>
          {requests.map((c) => { const init = s.users.find((x) => x.id === c.initiatorId); return (
            <div className="card" key={c.id}>
              <div className="row"><b>العرض {toArDigits(c.offerId)}</b><span className="pill gold">جديد</span></div>
              <div className="muted">{init?.fullName ? `${init.fullName.split(' ')[0]} …` : ''} · {relDays(c.createdAt)} · المحاولة {toArDigits(c.attempts)}</div>
              <button className="btn-sm" onClick={() => startConsult(c.id, c.offerId)}>ابدأ التنسيق</button>
            </div>); })}
          {!requests.length && <div className="empty"><b>لا توجد طلبات مشاورة</b></div>}
        </>}

        {tab === 'active' && <>
          {active.map((c) => (
            <div className="card" key={c.id}>
              <div className="row"><b>العرض {toArDigits(c.offerId)}</b><span className="pill green">{STAGES[c.stage]}</span></div>
              <div className="chips" style={{ gap: 4 }}>{STAGES.map((t, i) => <span key={i} className={`pill ${i <= c.stage ? 'green' : 'soft'}`}>{t}</span>)}</div>
              <div className="hstack">
                <button className="btn-sm" style={{ flex: 1 }} onClick={() => { coordination.advance(c.id); }}>{c.stage >= 2 ? 'تسجيل عقد القران' : 'المرحلة التالية'}</button>
                <button className="btn-sm sec" onClick={() => setClosing(c.id)}>إغلاق</button>
                <Link className="btn-sm sec" to={`/chat/${c.id}`} aria-label="محادثة"><Icon n="chat" s={16} /></Link>
              </div>
            </div>))}
          {!active.length && <div className="empty"><b>لا توجد طلبات قيد التنسيق</b></div>}
        </>}

        {tab === 'offers' && <>
          <button className="btn" onClick={() => setAdding(true)}><Icon n="plus" /> إضافة عرض</button>
          {myOffers.map((o) => (
            <div className="card" key={o.id}>
              <div className="row"><b>{toArDigits(o.id)} · {o.headline}</b><span className={`pill ${o.status === 'active' ? 'green' : 'soft'}`}>{o.status === 'active' ? 'نشط' : o.status === 'married' ? 'تزوّج' : 'مخفي'}</span></div>
              {o.status !== 'married' && <button className="btn3" onClick={() => (o.status === 'active' ? offerApi.hide(o.id) : offerApi.show(o.id))}>{o.status === 'active' ? 'إخفاء' : 'إظهار'}</button>}
            </div>))}
        </>}
      </div></div>

      {closing && (
        <Sheet onClose={() => setClosing(null)} title="إغلاق">
          <h2 className="h3" style={{ fontSize: 17 }}>إغلاق الطلب</h2>
          <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة داخلية (لا تُعرض للأطراف)" />
          <button className="btn" onClick={() => { coordination.close(closing, note || 'لم يتم النصيب'); setClosing(null); setNote(''); }}>تأكيد الإغلاق</button>
        </Sheet>)}
      {adding && <AddOffer officeId={u.officeId!} city={u.city} onClose={() => setAdding(false)} />}
    </>
  );
}

function AddOffer({ officeId, city, onClose }: { officeId: string; city: string; onClose: () => void }) {
  const { show } = useToast();
  const [g, setG] = useState<'woman' | 'man'>('woman');
  const [age, setAge] = useState('');
  const [marital, setMarital] = useState('عزباء');
  const [job, setJob] = useState('');
  const [bio, setBio] = useState('');
  const [wanted, setWanted] = useState('');
  const save = () => {
    const a = Number(age);
    if (!(a >= 18) || !job.trim() || bio.trim().length < 8 || wanted.trim().length < 8) return show('أكمل جميع الحقول', true);
    offerApi.add({ officeId, gender: g, headline: `${marital} - ${city}`, age: a, marital, job, city, nationality: g === 'woman' ? 'سعودية' : 'سعودي',
      tribe: g === 'woman' ? 'قبيلية' : 'قبيلي', education: 'بكالوريوس', housing: g === 'woman' ? 'مع أسرتها' : 'مسكن مستقل', bio, wanted, tags: [`${toArDigits(a)} سنة`, marital, job] });
    show('أُضيف العرض'); onClose();
  };
  return (
    <Sheet onClose={onClose} title="إضافة عرض">
      <h2 className="h3" style={{ fontSize: 17 }}>إضافة عرض</h2>
      <div className="seg"><button className={g === 'woman' ? 'on' : ''} onClick={() => { setG('woman'); setMarital('عزباء'); }}>امرأة</button><button className={g === 'man' ? 'on' : ''} onClick={() => { setG('man'); setMarital('أعزب'); }}>رجل</button></div>
      <Field label="العمر"><input className="input" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 2))} /></Field>
      <Field label="الحالة"><Chips options={g === 'woman' ? ['عزباء', 'مطلقة', 'أرملة'] : ['أعزب', 'مطلق', 'أرمل', 'متزوج']} value={marital} onChange={setMarital} /></Field>
      <Field label="المهنة"><input className="input" value={job} onChange={(e) => setJob(e.target.value)} /></Field>
      <Field label="نبذة"><textarea className="textarea" value={bio} onChange={(e) => setBio(e.target.value)} /></Field>
      <Field label="المواصفات المطلوبة"><textarea className="textarea" value={wanted} onChange={(e) => setWanted(e.target.value)} /></Field>
      <button className="btn" onClick={save}>حفظ العرض</button>
    </Sheet>
  );
}
