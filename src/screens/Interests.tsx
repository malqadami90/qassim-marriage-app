import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore, interests, now, getState } from '../store';
import { buildInterestCard, canSendInterest, daysLeft, STATUS_LABEL_MAN, STATUS_LABEL_WOMAN, toArDigits, containsContactInfo } from '../domain/rules';
import { CONFIG, Interest, InterestCard } from '../domain/types';
import { matchScore } from '../domain/match';
import { Icon, Screen, Sheet, TopBar, useToast, useUser, relDays } from '../ui/kit';

const pillFor = (st: string) =>
  st === 'PENDING' ? 'gold' : ['ACCEPTED', 'HANDED_OVER', 'IN_COORDINATION', 'MARRIED'].includes(st) ? 'green' : 'soft';

export function InterestsList() {
  const u = useUser()!;
  const all = useStore((s) => s.interests);
  const offers = useStore((s) => s.offers);
  const woman = u.role === 'woman';
  const list = all
    .filter((i) => (woman ? i.toWomanId === u.id : i.fromManId === u.id))
    .sort((a, b) => b.createdAt - a.createdAt);
  const [tab, setTab] = useState<'open' | 'done'>('open');
  const open = list.filter((i) => ['PENDING', 'ACCEPTED', 'HANDED_OVER', 'IN_COORDINATION'].includes(i.status));
  const done = list.filter((i) => !open.includes(i));
  const shown = tab === 'open' ? open : done;
  const T = woman ? STATUS_LABEL_WOMAN : STATUS_LABEL_MAN;
  return (
    <Screen>
      <TopBar title={woman ? 'طلبات الاهتمام الواردة' : 'طلبات اهتمامي'} sub={woman ? 'لك الحرية الكاملة في القبول أو الاعتذار' : 'رقمك لا يظهر لأي طرف'} />
      <div className="scroll"><div className="pad">
        <div className="seg">
          <button className={tab === 'open' ? 'on' : ''} onClick={() => setTab('open')}>النشطة ({toArDigits(open.length)})</button>
          <button className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>السابقة ({toArDigits(done.length)})</button>
        </div>
        {shown.map((i) => {
          const offer = offers.find((o) => o.id === i.toOfferId);
          const card = buildInterestCard(getState(), i);
          return (
            <Link key={i.id} to={`/interest/${i.id}`} className={`card press ${woman && i.status === 'PENDING' ? 'unread' : ''}`}>
              <div className="row"><b>{woman ? `${card.maskedSub} · ${toArDigits(card.age)} سنة` : `العرض ${toArDigits(i.toOfferId)}`}</b><span className={`pill ${pillFor(i.status)}`}>{T[i.status]}</span></div>
              <div className="muted">{woman ? `${card.marital} · ${card.city} · ${card.job}` : offer?.headline}</div>
              <div className="row"><span>{relDays(i.createdAt)} · {i.ref.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])}</span>
                {i.status === 'PENDING' && <b style={{ color: 'var(--warn)' }}>تنتهي المهلة بعد {toArDigits(daysLeft(i, now()))} أيام</b>}</div>
            </Link>
          );
        })}
        {!shown.length && (
          <div className="empty"><span className="ic"><Icon n="sparkle" s={28} /></span><b>لا توجد طلبات هنا</b>
            <p className="p">{woman ? 'ستصلك هنا طلبات الاهتمام من الإخوة المسجّلين، وتردّين عليها متى شئتِ.' : 'تصفّح عروض النساء وأبدِ اهتمامك بمن تناسبك، دون إظهار رقمك.'}</p>
            {!woman && <Link to="/home" className="btn" style={{ width: 'auto', padding: '0 24px' }}>تصفّح العروض</Link>}</div>
        )}
      </div></div>
    </Screen>
  );
}

function ProfileCard({ c }: { c: InterestCard }) {
  return (
    <div className="card">
      <div className="row"><b>{c.maskedSub}</b><span className="pill green">توافق {toArDigits(c.score)}٪</span></div>
      <div className="divider" />
      <div className="row"><span>العمر</span><b>{toArDigits(c.age)} سنة</b></div>
      <div className="row"><span>المدينة</span><b>{c.city}</b></div>
      <div className="row"><span>الحالة الاجتماعية</span><b>{c.marital}</b></div>
      <div className="row"><span>الجنسية</span><b>{c.nationality}</b></div>
      <div className="row"><span>القبيلة</span><b>{c.tribe}</b></div>
      <div className="row"><span>المؤهل</span><b>{c.education}</b></div>
      <div className="row"><span>المهنة</span><b>{c.job}</b></div>
      <div className="row"><span>السكن</span><b>{c.housing}</b></div>
      <p className="p">{c.bio}</p>
      <p className="h3">المواصفات التي يرغبها</p><p className="p">{c.wanted}</p>
    </div>
  );
}

export function InterestDetail() {
  const { id } = useParams();
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const i = useStore((s) => s.interests.find((x) => x.id === id));
  const [sheet, setSheet] = useState<null | 'accept' | 'decline' | 'report'>(null);
  const [reason, setReason] = useState('');
  if (!i) return <TopBar title="الطلب غير موجود" back="/interests" />;
  const woman = u.role === 'woman';
  if ((woman && i.toWomanId !== u.id) || (!woman && i.fromManId !== u.id)) return <TopBar title="غير متاح" back="/interests" />;
  const card = buildInterestCard(getState(), i);
  const office = getState().offices.find((o) => o.id === i.officeId)!;
  const offer = getState().offers.find((o) => o.id === i.toOfferId);
  if (woman && !i.readByWoman) interests.markRead(i.id);

  /* ---- واجهة المرأة ---- */
  if (woman) return (
    <>
      <TopBar title="طلب اهتمام" sub={`${card.ref} · ${relDays(i.createdAt)}`} back="/interests" />
      <div className="scroll"><div className="pad">
        <div className="banner info"><Icon n="shield" s={18} />بيانات صاحب الطلب أمامك بدون اسمه ورقمه. لا يصلك أي تواصل مباشر، وردّك سرّي ومحترم.</div>
        <ProfileCard c={card} />
        {card.message && <div className="card gold"><p className="h3">رسالته</p><p className="p">«{card.message}»</p></div>}
        {i.status === 'PENDING' && <div className="muted center">تنتهي المهلة بعد {toArDigits(daysLeft(i, now()))} أيام. لا يُحسب الصمت رفضًا ولا قبولًا.</div>}
        {i.status === 'HANDED_OVER' && <div className="card mint"><p className="p">وافقتِ مبدئيًا، وأُحيل الطلب إلى منسقتك {office.coordinatorName} لإكمال التنسيق.</p></div>}
        {i.status === 'IN_COORDINATION' && <Link to="/coordination" className="btn2">متابعة التنسيق</Link>}
        {['DECLINED', 'EXPIRED', 'WITHDRAWN', 'CLOSED'].includes(i.status) && <div className="card"><p className="p">{STATUS_LABEL_WOMAN[i.status]}</p></div>}
      </div></div>
      {i.status === 'PENDING' && (
        <div className="fixedbar">
          <button className="btn" onClick={() => setSheet('accept')}><Icon n="check" /> موافقة مبدئية</button>
          <button className="btn2" onClick={() => setSheet('decline')}>اعتذار</button>
        </div>
      )}
      {sheet === 'accept' && (
        <Sheet onClose={() => setSheet(null)} title="تأكيد الموافقة">
          <h2 className="h3" style={{ fontSize: 17 }}>تأكيد الموافقة المبدئية</h2>
          <p className="p">سيُحال الطلب إلى المنسقة {office.coordinatorName} لتكمل التنسيق. لن يُكشف رقمك، والموافقة المبدئية لا تُلزمك بشيء قبل الجلسة والرؤية الشرعية.</p>
          <button className="btn" onClick={() => { const r = interests.accept(i.id); setSheet(null); show(r.ok ? 'تم إرسال موافقتك إلى المنسقة' : (r as any).reason, !r.ok); }}>تأكيد الموافقة</button>
          <button className="btn3" onClick={() => setSheet(null)}>رجوع</button>
        </Sheet>)}
      {sheet === 'decline' && (
        <Sheet onClose={() => setSheet(null)} title="اعتذار">
          <h2 className="h3" style={{ fontSize: 17 }}>الاعتذار عن الطلب</h2>
          <p className="p">سيصل المرسل ردّ لطيف دون ذكر أي سبب أو بيانات عنك.</p>
          <button className="btn" onClick={() => { interests.decline(i.id); setSheet(null); show('تم الاعتذار بلطف وأُبلغ المرسل'); }}>اعتذار</button>
          <button className="btn2" onClick={() => { interests.decline(i.id, 'block'); setSheet(null); show('تم الاعتذار وحظر المرسل من إرسال طلبات جديدة لك'); }}>اعتذار وحظر المرسل</button>
          <button className="link danger" onClick={() => setSheet('report')}>الإبلاغ عن إساءة</button>
        </Sheet>)}
      {sheet === 'report' && (
        <Sheet onClose={() => setSheet(null)} title="إبلاغ">
          <h2 className="h3" style={{ fontSize: 17 }}>الإبلاغ عن الطلب</h2>
          <textarea className="textarea" placeholder="اكتب سبب البلاغ" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn" onClick={() => { const r = interests.report(i.id, reason); if (!r.ok) return show((r as any).reason, true); setSheet(null); show('وصل البلاغ للإدارة وتم حظر المرسل'); }}>إرسال البلاغ والحظر</button>
        </Sheet>)}
    </>
  );

  /* ---- واجهة الرجل ---- */
  const st = i.status;
  const polite = st === 'DECLINED';
  return (
    <>
      <TopBar title="طلب اهتمامي" sub={`${i.ref} · العرض ${toArDigits(i.toOfferId)}`} back="/interests" />
      <div className="scroll"><div className="pad">
        <div className={`card ${st === 'HANDED_OVER' || st === 'IN_COORDINATION' ? 'mint' : polite ? 'gold' : ''}`}>
          <span className={`pill ${pillFor(st)}`} style={{ alignSelf: 'flex-start' }}>{STATUS_LABEL_MAN[st]}</span>
          {st === 'PENDING' && <p className="p">وصل طلبك إلى الطرف الآخر. تنتهي المهلة بعد {toArDigits(daysLeft(i, now()))} أيام.</p>}
          {(st === 'HANDED_OVER' || st === 'ACCEPTED') && <p className="p">بشراك! وافق الطرف الآخر مبدئيًا على طلبك، وأُحيل الطلب إلى المنسقة <b>{office.coordinatorName}</b> لإكمال التنسيق. ستتواصل معك المنسقة قريبًا.</p>}
          {st === 'IN_COORDINATION' && <p className="p">بدأت المنسقة <b>{office.coordinatorName}</b> التنسيق. تابع المراحل من صفحة الوساطة.</p>}
          {polite && <>
            <p className="p" style={{ fontSize: 14 }}>جزاك الله خيرًا على اهتمامك وحسن ظنّك.</p>
            <p className="p">لم يُكتب التوفيق في هذا العرض، والخيرة فيما اختاره الله. نسأل الله أن ييسّر لك من هي خير لك وأقرّ لعينك.</p>
            <p className="muted">يمكنك استعراض عروض أخرى بكل ارتياح.</p></>}
          {st === 'EXPIRED' && <p className="p">مضت المهلة دون ردٍّ على طلبك. يمكنك استعراض عروض أخرى أو التواصل مع المنسقة {office.coordinatorName}.</p>}
          {st === 'WITHDRAWN' && <p className="p">سحبتَ هذا الطلب.</p>}
          {st === 'CLOSED' && <p className="p">أُغلق الطلب. نسأل الله لك التوفيق.</p>}
          {st === 'MARRIED' && <p className="p" style={{ fontSize: 15 }}>مبارك! بارك الله لكما وجمع بينكما في خير.</p>}
        </div>
        <div className="card"><p className="h3">العرض</p><b>{offer?.headline}</b>
          <div className="chips" style={{ gap: 6 }}>{offer?.tags.map((t, k) => <span className="tag" key={k}>{toArDigits(t)}</span>)}</div>
          <Link to={`/offer/${i.toOfferId}`} className="link" style={{ alignSelf: 'flex-start' }}>عرض التفاصيل</Link></div>
        {i.message && <div className="card"><p className="h3">رسالتك</p><p className="p">«{i.message}»</p></div>}
      </div></div>
      <div className="fixedbar">
        {st === 'PENDING' && <button className="btn2" onClick={() => { interests.withdraw(i.id); show('تم سحب الطلب'); }}>سحب الطلب</button>}
        {(st === 'DECLINED' || st === 'EXPIRED' || st === 'WITHDRAWN') && <Link to="/home" className="btn">تصفّح عروض أخرى</Link>}
        {st === 'IN_COORDINATION' && <Link to="/coordination" className="btn">متابعة التنسيق</Link>}
      </div>
    </>
  );
}

export function InterestCompose() {
  const { offerId } = useParams();
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const offer = useStore((s) => s.offers.find((o) => o.id === Number(offerId)));
  const [msg, setMsg] = useState('');
  const [agree, setAgree] = useState(false);
  if (!offer) return null;
  const s = getState();
  const check = canSendInterest(s, u, offer, msg.trim() || undefined, now());
  const bad = msg && containsContactInfo(msg);
  const preview: InterestCard = {
    ref: 'INT-معاينة', maskedSub: u.subscriptionNumber ? `QAS-••••${u.subscriptionNumber.replace(/\D/g, '').slice(-2)}` : 'QAS-••••', age: u.profile!.age, city: u.city, nationality: u.profile!.nationality,
    tribe: u.profile!.tribe, marital: u.profile!.marital, education: u.profile!.education, job: u.profile!.job, housing: u.profile!.housing,
    bio: u.profile!.bio, wanted: u.profile!.wanted, message: msg || undefined, score: matchScore(u, offer), officeName: '', coordinatorName: '',
  };
  const send = () => {
    const r = interests.send(offer.id, msg.trim() || undefined);
    if (!r.ok) return show(r.reason, true);
    show('أُرسل طلب اهتمامك. رقمك لم يظهر لأحد.');
    nav(`/interest/${r.data!.id}`, { replace: true });
  };
  return (
    <>
      <TopBar title="إبداء الاهتمام" sub={`العرض ${toArDigits(offer.id)}`} back />
      <div className="scroll"><div className="pad">
        <div className="banner info"><Icon n="lock" s={18} />هكذا ستظهر بياناتك للطرف الآخر. اسمك الكامل ورقمك لا يظهران أبدًا.</div>
        <ProfileCard c={preview} />
        <div className="field"><label className="label">رسالة قصيرة (اختياري)</label>
          <textarea className={`textarea ${bad ? 'err' : ''}`} maxLength={CONFIG.MESSAGE_MAX_CHARS} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="مثال: أرجو التوفيق، وأسأل الله أن يجمع بيننا على خير" />
          <div className="row"><span className={bad ? 'errtext' : 'muted'}>{bad ? 'لا يمكن إرفاق أرقام أو حسابات تواصل' : 'بدون أرقام أو حسابات'}</span><span className="muted">{toArDigits(msg.length)}/{toArDigits(CONFIG.MESSAGE_MAX_CHARS)}</span></div></div>
        <label className="hstack" style={{ alignItems: 'flex-start' }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 22, height: 22, marginTop: 4 }} />
          <span className="p">أتعهّد بقبول الردّ أيًّا كان باحترام، وأن التنسيق يتم عبر المنسقة فقط.</span>
        </label>
        {!check.ok && <div className="banner warn"><Icon n="info" s={18} />{check.reason}</div>}
      </div></div>
      <div className="fixedbar"><button className="btn" disabled={!check.ok || !agree} onClick={send}><Icon n="send" /> إرسال الطلب</button></div>
    </>
  );
}
