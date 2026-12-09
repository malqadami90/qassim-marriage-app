import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore, coordination, now, visits, packages } from '../store';
import { gatekeeper, toArDigits, canBrowse, PACKAGES } from '../domain/rules';
import { BannerCarousel, MarriageTicker } from '../ui/widgets';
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

const TONES = ['#1f5d4a', '#8a6d1f', '#7a3b4f', '#2c4f7a', '#4b5d2a', '#5a3e7a', '#2e6a6a', '#7a4a22'];

/** شاشة الباقة الأساسية: لا تصفّح للبيانات، اقتراحات فقط مع دعوة للترقية */
function MatchOnlyHome() {
  const u = useUser()!;
  const sug = useStore((s) => s.notifications.filter((n) => n.userId === u.id && n.type === 'suggest'));
  return (
    <>
      <div className="card gold">
        <div className="row"><b>باقة التوافق</b><span className="pill gold">{toArDigits(PACKAGES.basic.price)} ريال</span></div>
        <p className="p">تصلك هنا اقتراحات النساء المتوافقات مع مواصفاتك. للاطلاع على بياناتهن وإبداء الاهتمام ونقل الطلب للمنسقة، اشترك في الباقة الأعلى.</p>
        <Link to="/upgrade" className="btn" data-testid="upgrade-cta"><Icon n="sparkle" /> الترقية للباقة الأعلى — {toArDigits(PACKAGES.regular.price)} ريال</Link>
      </div>
      <p className="sec-title">اقتراحاتك</p>
      {sug.map((n) => <Link key={n.id} to={n.link || '/upgrade'} className="card press"><b>{n.title}</b><p className="p">{n.body}</p></Link>)}
      {!sug.length && <div className="empty"><b>لا توجد اقتراحات بعد</b><p className="p">سنُشعرك فور وصول عرض يتوافق مع مواصفاتك.</p></div>}
    </>
  );
}

export function Home() {
  const u = useUser()!;
  const offices = useStore((s) => s.offices);
  const offers = useStore((s) => s.offers);
  const suspended = useStore((s) => new Set(s.users.filter((x) => x.role === 'coordinator' && x.status === 'suspended').map((x) => x.officeId)));
  const [q, setQ] = useState('');
  const list = offices.filter((o) => !suspended.has(o.id) && (!q || (o.name + o.city + o.code).includes(q)));
  const g = gatekeeper(u);
  const browse = canBrowse(u);
  return (
    <Screen>
      <div className="hero" style={{ padding: '0 0 16px' }}>
        <div className="ring" style={{ width: 160, height: 160, top: -50, insetInlineStart: -40 }} />
        <TopBar title={`أهلًا، ${u.fullName.split(' ')[0]}`} sub="مكاتب القصيم المعتمدة" right={<UnreadBell />} />
        <div style={{ padding: '0 18px' }}><VideoButton label="كيف يعمل التطبيق؟" time="٢ د" /></div>
      </div>
      <div className="scroll"><div className="pad">
        <BannerCarousel />
        {!g.ok && <div className="banner warn"><Icon n="info" s={18} />{g.reason}</div>}
        {!browse ? <MatchOnlyHome /> : <>
          <div className="searchbox"><Icon n="search" s={18} /><input placeholder="ابحث عن مكتب أو مدينة" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <MarriageTicker all />
          <p className="sec-title">المكاتب المعتمدة <span className="muted">({toArDigits(list.length)})</span></p>
          {list.map((o, i) => {
            const cnt = offers.filter((x) => x.officeId === o.id && x.status === 'active').length;
            return (
              <Link key={o.id} to={`/office/${o.id}`} className="ofc press" data-office={o.id}>
                <div className="ofc-top" style={{ background: `linear-gradient(135deg, ${TONES[i % TONES.length]}, ${TONES[(i + 3) % TONES.length]})` }}>
                  <span className="ofc-clip"><i className="r1" /><i className="r2" /></span>
                  <span className="ofc-av">{o.initial}</span>
                  <span className="ofc-rate"><Icon n="star" s={13} />{toArDigits(o.rating)}</span>
                </div>
                <div className="ofc-body">
                  <b>{o.name}</b>
                  <div className="muted">{o.city} · {o.code} · المنسقة {o.coordinatorName}</div>
                  <div className="ofc-stats">
                    <div><b>{toArDigits(o.weddings)}</b><span>زواج ناجح</span></div>
                    <div><b>{toArDigits(cnt)}</b><span>عرض نشط</span></div>
                    <div><b>{toArDigits(o.visits)}</b><span>زيارة</span></div>
                  </div>
                </div>
              </Link>
            );
          })}
          {!list.length && <div className="empty"><b>لا توجد مكاتب مطابقة</b></div>}
        </>}
      </div></div>
    </Screen>
  );
}

/** تنبيه ترقية الباقة: لمن لا تشمل باقته تصفّح البيانات */
export function UpgradeScreen() {
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const [m, setM] = useState('mada');
  if (u.packageId !== 'basic') return <><TopBar title="الترقية" back="/home" /><div className="pad"><div className="empty"><b>باقتك الحالية تشمل جميع الخدمات</b></div></div></>;
  return (
    <>
      <TopBar title="الترقية للباقة الأعلى" back="/home" />
      <div className="scroll"><div className="pad">
        <div className="card gold">
          <div className="row"><b>{PACKAGES.regular.label}</b><span className="pill gold">{PACKAGES.regular.durationLabel}</span></div>
          <div className="big">{toArDigits(PACKAGES.regular.price)} <small>ريال</small></div>
          <ul className="flist"><li><Icon n="check" s={16} />تصفّح كامل لعروض المكاتب</li><li><Icon n="check" s={16} />إبداء الاهتمام ونقل الطلب للمنسقة</li><li><Icon n="check" s={16} />تنسيق كامل حتى عقد القران</li></ul>
        </div>
        <div className="chips">{([['mada', 'مدى'], ['applepay', 'Apple Pay'], ['card', 'بطاقة ائتمانية']] as const).map(([k, l]) => <button key={k} className={`chip ${m === k ? 'on' : ''}`} onClick={() => setM(k)}>{l}</button>)}</div>
        <div className="banner demo">الدفع تجريبي: لن يُخصم أي مبلغ فعلي.</div>
      </div></div>
      <div className="fixedbar"><button className="btn" data-testid="upgrade-pay" onClick={() => { const r = packages.upgrade(m); if (!r.ok) return show(r.reason, true); show('تمت الترقية بنجاح'); nav('/home', { replace: true }); }}><Icon n="lock" /> ادفع {toArDigits(PACKAGES.regular.price)} ريال</button></div>
    </>
  );
}

/** معاينة اقتراح لصاحب باقة التوافق: نسبة التوافق فقط دون بيانات */
export function SuggestTeaser() {
  const { id } = useParams();
  const u = useUser()!;
  const offer = useStore((s) => s.offers.find((o) => o.id === Number(id)));
  if (!offer) return <TopBar title="الاقتراح" back="/home" />;
  return (
    <>
      <TopBar title="اقتراح مناسب لك" back="/home" />
      <div className="scroll"><div className="pad">
        <div className="card gold center" style={{ alignItems: 'center' }}>
          <span className="big" style={{ fontSize: 44 }}>{toArDigits(matchScore(u, offer))}٪</span>
          <b>نسبة التوافق مع مواصفاتك</b>
          <p className="p">يوجد عرض يتوافق مع مواصفاتك من {offer.city}. بياناته مخفية في باقة التوافق.</p>
        </div>
        <div className="banner info"><Icon n="lock" s={18} />للاطلاع على التفاصيل وإبداء الاهتمام ونقل الطلب للمنسقة، اشترك في الباقة الأعلى ({toArDigits(PACKAGES.regular.price)} ريال).</div>
        <Link to="/upgrade" className="btn"><Icon n="sparkle" /> الترقية للباقة الأعلى</Link>
      </div></div>
    </>
  );
}

export function OfficeScreen() {
  const { id } = useParams();
  const u = useUser()!;
  const office = useStore((s) => s.offices.find((o) => o.id === id));
  const offers = useStore((s) => s.offers.filter((o) => o.officeId === id && o.status === 'active'));
  const [tab, setTab] = useState<'woman' | 'man'>(u.role === 'man' ? 'woman' : 'man');
  const nav = useNavigate();
  useEffect(() => { if (id && canBrowse(u)) visits.record(id); }, [id]);
  if (!canBrowse(u)) return <Navigate to="/home" replace />;
  if (!office) return null;
  const list = offers.filter((o) => o.gender === tab);
  return (
    <Screen>
      <TopBar title={office.name} sub={`${office.city} · المنسقة ${office.coordinatorName}`} back="/home" />
      <div className="scroll"><div className="pad">
        <div className="card ofc-meta"><div className="ofc-stats"><div><b>{toArDigits(office.visits)}</b><span>زيارة</span></div><div><b>{toArDigits(office.weddings)}</b><span>زواج ناجح</span></div><div><b>{toArDigits(office.rating)}</b><span>التقييم</span></div></div></div>
        {office.tickerOn && <MarriageTicker officeId={office.id} />}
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
  if (!canBrowse(u)) return <Navigate to="/upgrade" replace />;
  if (!offer || !office) return <TopBar title="العرض غير موجود" back />;
  const mine = offer.linkedUserId === u.id;
  const opposite = u.role !== offer.gender;
  const women = offer.gender === 'woman';
  const score = matchScore(u, offer);
  const canInterest = u.role === 'man' && women;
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
          <b>{offer.displayName ? `${offer.displayName} · ` : ''}{offer.headline}</b>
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
          {offer.height && <div className="row"><span>الطول</span><b>{toArDigits(offer.height)} سم</b></div>}
          {offer.weight && <div className="row"><span>الوزن</span><b>{toArDigits(offer.weight)} كجم</b></div>}
          {offer.skin && <div className="row"><span>لون البشرة</span><b>{offer.skin}</b></div>}
          {offer.beauty && <div className="row"><span>نسبة الجمال</span><b>{offer.beauty}</b></div>}
          {offer.hasChildren && <div className="row"><span>أولاد</span><b>{offer.hasChildren === 'نعم' ? `نعم (${toArDigits(offer.childrenCount || '')})` : 'لا'}</b></div>}
          {offer.acceptsPolygamy && <div className="row"><span>تقبل التعدد</span><b>{offer.acceptsPolygamy}</b></div>}
        </div>
        <div className="card"><p className="h3">نبذة</p><p className="p">{offer.bio}</p></div>
        <div className="card"><p className="h3">المواصفات المطلوبة</p><p className="p">{offer.wanted}</p></div>
        <div className="banner info"><Icon n="lock" s={18} />رقم صاحب العرض لا يظهر لأحد. بعد الموافقة المبدئية يصلك الطلب إلى المنسقة {office.coordinatorName} لإكمال التنسيق.</div>
      </div></div>
      <div className="fixedbar">
        {mine ? <div className="banner info">هذا عرضك، ويظهر للأعضاء بدون اسمك ولا رقمك.</div> :
          !opposite ? <div className="banner info">هذا عرض من نفس جنسك. يمكنك الاطلاع عليه فقط.</div> :
          canInterest ? (pend
            ? <Link to={`/interest/${pend.id}`} className="btn2 gold">طلب الاهتمام معلّق · عرض الحالة</Link>
            : existing
              ? <Link to="/coordination" className="btn2">طلبك لدى المنسقة · المتابعة</Link>
              : <button className="btn" onClick={interest}><Icon n="sparkle" /> أبدِ اهتمامك</button>)
          : <div className="banner info">تصلك طلبات اهتمام الإخوة مباشرة وتردّين عليها، فلا حاجة لتواصلك أنتِ.</div>}
      </div>
    </>
  );
}

export function Matches() {
  const u = useUser()!;
  const offers = useStore((s) => s.offers);
  if (!canBrowse(u)) return <Navigate to="/home" replace />;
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
