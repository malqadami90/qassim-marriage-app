import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore, coordination, now } from '../store';
import { gatekeeper, toArDigits } from '../domain/rules';
import { matchScore } from '../domain/match';
import { Icon, OfferCard, Screen, TopBar, VideoButton, useToast, useUser, Rings } from '../ui/kit';
import { Offer } from '../domain/types';

function UnreadBell() {
  const u = useUser();
  const n = useStore((s) => s.notifications.filter((x) => x.userId === u?.id && !x.readAt).length);
  return (
    <Link to="/notifications" className="iconbtn" aria-label="الإشعارات"><Icon n="bell" />{n > 0 && <span className="badge-dot">{toArDigits(n)}</span>}</Link>
  );
}
export { UnreadBell };

export function Home() {
  const u = useUser()!;
  const offices = useStore((s) => s.offices);
  const offers = useStore((s) => s.offers);
  const [q, setQ] = useState('');
  const list = offices.filter((o) => !q || (o.name + o.city + o.code).includes(q));
  const g = gatekeeper(u);
  return (
    <Screen>
      <div className="hero" style={{ padding: '0 0 16px' }}>
        <div className="ring" style={{ width: 160, height: 160, top: -50, insetInlineStart: -40 }} />
        <TopBar title={`أهلًا، ${u.fullName.split(' ')[0]}`} sub="مكاتب القصيم المعتمدة" right={<UnreadBell />} />
        <div style={{ padding: '0 18px' }}><VideoButton label="كيف يعمل التطبيق؟" time="٢ د" /></div>
      </div>
      <div className="scroll"><div className="pad">
        {!g.ok && <div className="banner warn"><Icon n="info" s={18} />{g.reason}</div>}
        <input className="input" placeholder="ابحث عن مكتب أو مدينة" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="feat">
          <div><Icon n="shield" />خصوصية</div><div><Icon n="headset" />منسقة</div><div><Icon n="sparkle" />اهتمام</div><div><Icon n="heart" />توافق</div>
        </div>
        {list.map((o) => {
          const cnt = offers.filter((x) => x.officeId === o.id && x.status === 'active').length;
          return (
            <Link key={o.id} to={`/office/${o.id}`} className="card press">
              <div className="hstack">
                <span className="dot" style={{ width: 44, height: 44, fontSize: 18, background: 'var(--gold)' }}>{o.initial}</span>
                <div style={{ flex: 1 }}><b>{o.name}</b><div className="muted">{o.city} · {o.code}</div></div>
                <span className="pill gold"><Icon n="star" s={12} />&nbsp;{toArDigits(o.rating)}</span>
              </div>
              <div className="row"><span>{toArDigits(o.weddings)} زواج ناجح</span><span>{toArDigits(cnt)} عرض نشط</span></div>
            </Link>
          );
        })}
        {!list.length && <div className="empty"><b>لا توجد مكاتب مطابقة</b></div>}
      </div></div>
    </Screen>
  );
}

export function OfficeScreen() {
  const { id } = useParams();
  const u = useUser()!;
  const office = useStore((s) => s.offices.find((o) => o.id === id));
  const offers = useStore((s) => s.offers.filter((o) => o.officeId === id && o.status === 'active'));
  const [tab, setTab] = useState<'woman' | 'man'>(u.role === 'man' ? 'woman' : 'man');
  const nav = useNavigate();
  if (!office) return null;
  const list = offers.filter((o) => o.gender === tab);
  return (
    <Screen>
      <TopBar title={office.name} sub={`${office.city} · المنسقة ${office.coordinatorName}`} back="/home" />
      <div className="scroll"><div className="pad">
        <div className="seg">
          <button className={tab === 'woman' ? 'on' : ''} onClick={() => setTab('woman')}>عروض النساء ({toArDigits(offers.filter((o) => o.gender === 'woman').length)})</button>
          <button className={tab === 'man' ? 'on' : ''} onClick={() => setTab('man')}>عروض الرجال ({toArDigits(offers.filter((o) => o.gender === 'man').length)})</button>
        </div>
        {list.map((o) => <OfferCard key={o.id} o={o} onAsk={u.role !== o.gender ? () => nav(`/offer/${o.id}`) : undefined} askLabel="عرض التفاصيل" />)}
        {!list.length && <div className="empty"><b>لا توجد عروض حاليًا</b></div>}
      </div></div>
    </Screen>
  );
}

export function OfferDetail() {
  const { id } = useParams();
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const offer = useStore((s) => s.offers.find((o) => o.id === Number(id)));
  const office = useStore((s) => s.offices.find((o) => o.id === offer?.officeId));
  const ints = useStore((s) => s.interests);
  const coords = useStore((s) => s.coordinations);
  const existing = coords.find((c) => c.initiatorId === u.id && c.offerId === offer?.id && ['requested', 'active'].includes(c.status));
  const pend = ints.find((i) => i.fromManId === u.id && i.toOfferId === offer?.id && i.status === 'PENDING');
  if (!offer || !office) return <TopBar title="العرض غير موجود" back />;
  const mine = offer.linkedUserId === u.id;
  const opposite = u.role !== offer.gender;
  const women = offer.gender === 'woman';
  const score = matchScore(u, offer);
  const canInterest = u.role === 'man' && women;
  const consult = () => {
    const g = gatekeeper(u);
    if (!g.ok) return show(g.reason, true);
    nav(`/consult/${offer.id}`);
  };
  const interest = () => {
    const g = gatekeeper(u);
    if (!g.ok) return show(g.reason, true);
    nav(`/interest/new/${offer.id}`);
  };
  return (
    <>
      <TopBar title={`العرض ${toArDigits(offer.id)}`} sub={office.name} back right={<span className={`pill ${women ? 'women' : 'men'}`}>{women ? 'امرأة' : 'رجل'}</span>} />
      <div className="scroll"><div className="pad">
        <div className="card gold">
          <b>{offer.headline}</b>
          <div className="chips" style={{ gap: 6 }}>{offer.tags.map((t, i) => <span className="tag" key={i}>{toArDigits(t)}</span>)}</div>
          {opposite && <div className="row"><span>نسبة التوافق التقديرية</span><b style={{ color: 'var(--green)' }}>{toArDigits(score)}٪</b></div>}
        </div>
        <div className="card">
          <p className="h3">البيانات</p>
          <div className="row"><span>العمر</span><b>{toArDigits(offer.age)} سنة</b></div>
          <div className="row"><span>الحالة الاجتماعية</span><b>{offer.marital}</b></div>
          <div className="row"><span>المدينة</span><b>{offer.city}</b></div>
          <div className="row"><span>الجنسية</span><b>{offer.nationality}</b></div>
          <div className="row"><span>القبيلة</span><b>{offer.tribe}</b></div>
          <div className="row"><span>المؤهل</span><b>{offer.education}</b></div>
          <div className="row"><span>المهنة</span><b>{offer.job}</b></div>
          <div className="row"><span>السكن</span><b>{offer.housing}</b></div>
        </div>
        <div className="card"><p className="h3">نبذة</p><p className="p">{offer.bio}</p></div>
        <div className="card"><p className="h3">المواصفات المطلوبة</p><p className="p">{offer.wanted}</p></div>
        <div className="banner info"><Icon n="lock" s={18} />رقم صاحب العرض لا يظهر لأحد. التنسيق كله عبر المنسقة {office.coordinatorName}.</div>
      </div></div>
      <div className="fixedbar">
        {mine ? <div className="banner info">هذا عرضك، ويظهر للأعضاء بدون اسمك ولا رقمك.</div> :
          !opposite ? <div className="banner info">يمكنك طلب مشاورة عروض الطرف الآخر فقط.</div> : (<>
            {canInterest && (pend
              ? <Link to={`/interest/${pend.id}`} className="btn2 gold">طلب الاهتمام معلّق · عرض الحالة</Link>
              : <button className="btn" onClick={interest}><Icon n="sparkle" /> أبدِ اهتمامك</button>)}
            {existing
              ? <Link to="/coordination" className="btn2">متابعة طلب المشاورة</Link>
              : <button className={canInterest ? 'btn2' : 'btn'} onClick={consult}><Icon n="headset" /> اطلب مشاورة المنسقة</button>}
          </>)}
      </div>
    </>
  );
}

export function Consult() {
  const { id } = useParams();
  const nav = useNavigate();
  const { show } = useToast();
  const offer = useStore((s) => s.offers.find((o) => o.id === Number(id)));
  const office = useStore((s) => s.offices.find((o) => o.id === offer?.officeId));
  if (!offer || !office) return null;
  const go = () => {
    const r = coordination.requestConsult(offer.id);
    if (!r.ok) return show(r.reason, true);
    show('أُرسل طلب المشاورة إلى المنسقة');
    nav('/coordination', { replace: true });
  };
  return (
    <>
      <TopBar title="طلب مشاورة" sub={`العرض ${toArDigits(offer.id)}`} back />
      <div className="scroll"><div className="pad">
        <div className="card gold"><div className="hstack"><Rings s={26} color="#b8903c" /><b>المنسقة {office.coordinatorName}</b></div>
          <p className="p">ستتواصل معك المنسقة، وتعرّف الطرف الآخر بطلبك، وتنسّق الجلسة والرؤية الشرعية. لا يُكشف رقمك لأحد.</p></div>
        <div className="card"><p className="h3">ما سيحدث</p>
          {['استلام المنسقة للطلب', 'جلسة وساطة', 'موافقة الطرفين على الرؤية الشرعية', 'عقد القران'].map((t, i) => (
            <div className="tl" key={i}><span className="dot off">{toArDigits(i + 1)}</span><span className="p">{t}</span></div>))}</div>
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={go}>تأكيد طلب المشاورة</button></div>
    </>
  );
}

export function Matches() {
  const u = useUser()!;
  const offers = useStore((s) => s.offers);
  const list = offers
    .filter((o) => o.status === 'active' && o.gender !== u.role && o.linkedUserId !== u.id)
    .map((o) => ({ o, s: matchScore(u, o) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 12);
  return (
    <Screen>
      <TopBar title="التوافق" sub="الأقرب لمواصفاتك" right={<UnreadBell />} />
      <div className="scroll"><div className="pad">
        <div className="banner info">النسبة تقديرية بحسب المدينة والعمر والحالة والقبيلة والمواصفات.</div>
        {list.map(({ o, s }) => (
          <div key={o.id} className="stack">
            <div className="row"><span className="pill green">توافق {toArDigits(s)}٪</span></div>
            <OfferCard o={o} onAsk={undefined} />
          </div>
        ))}
      </div></div>
    </Screen>
  );
}
