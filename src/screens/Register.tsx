import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { registration, useStore, session, getState } from '../store';
import { Chips, Field, PasswordInput, PhoneInput, Rings, Select, TopBar, useToast, useUser, Icon } from '../ui/kit';
import { toArDigits, PACKAGES } from '../domain/rules';
import { TERMS } from '../domain/terms';
import { validNationalId } from '../domain/idcheck';
import { IdUpload } from '../ui/IdUpload';

const CITIES = ['بريدة', 'عنيزة', 'الرس', 'البكيرية', 'المذنب', 'البدائع', 'رياض الخبراء', 'الأسياح', 'عيون الجواء', 'الشماسية', 'القصيم (أخرى)', 'خارج القصيم'];
const SKINS = ['بيضاء', 'حنطية', 'قمحية', 'سمراء', 'داكنة'];
const BEAUTY = ['٥٠٪', '٦٠٪', '٧٠٪', '٨٠٪', '٩٠٪', '١٠٠٪'];
const NATS = ['سعودي', 'خليجي', 'مقيم', 'من الخارج'];
const NATS_W = ['سعودية', 'خليجية', 'مقيمة', 'من الخارج'];
const EDU = ['ثانوي', 'دبلوم تقني', 'بكالوريوس', 'ماجستير', 'دكتوراه'];

function Head({ step, title, back }: { step: number; title: string; back: string }) {
  return (
    <div style={{ background: 'var(--green)' }}>
      <TopBar title={title} sub={`الخطوة ${toArDigits(step)} من ٦`} back={back} />
      <div className="steps" style={{ padding: '0 18px 14px' }}>{[1, 2, 3, 4, 5, 6].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
    </div>
  );
}

export function Register() {
  const { step } = useParams();
  const n = Number(step) || 1;
  const nav = useNavigate();
  const { show } = useToast();
  const d = useStore((s) => s.draft);
  const me = useUser();
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = registration.setDraft;
  const women = d.gender === 'woman';

  const next = (to: string, check: () => Record<string, string>) => {
    const e = check();
    setErrs(e);
    if (Object.keys(e).length) { show('راجع الحقول المطلوبة', true); return; }
    nav(to);
  };

  const marOpts = women ? ['عزباء', 'مطلقة', 'أرملة'] : ['غير متزوج', 'متزوج', 'مطلق', 'أرمل'];
  const offices = getState().offices;
  const needNum = (v: string, lo: number, hi: number) => { const x = Number(v); return x >= lo && x <= hi; };

  if (n === 1) return (
    <>
      <Head step={1} title="إنشاء حساب" back="/login" />
      <div className="scroll"><div className="pad">
        <p className="muted center">البيانات الشخصية تظهر لمشرف المكتب فقط ولا تظهر لزوار الموقع</p>
        <Field label="الجنس">
          <Select value={women ? 'أنثى' : 'ذكر'} options={['ذكر', 'أنثى']} onChange={(v) => v === 'أنثى'
            ? set({ gender: 'woman', packageId: 'women', marital: '', nationality: 'سعودية', tribe: '', housing: '' })
            : set({ gender: 'man', packageId: 'regular', marital: '', nationality: 'سعودي', tribe: '', housing: '' })} />
        </Field>
        <Field label="الاسم" error={errs.fullName}><input className={`input ${errs.fullName ? 'err' : ''}`} value={d.fullName} onChange={(e) => set({ fullName: e.target.value })} placeholder="اسمك الكامل" /></Field>
        <Field label="رقم الجوال" error={errs.phone}><PhoneInput value={d.phone} onChange={(v) => set({ phone: v })} /></Field>
        <Field label="كلمة المرور (٤ أحرف على الأقل)" error={errs.password}><PasswordInput value={d.password} onChange={(v) => set({ password: v })} placeholder="كلمة المرور" /></Field>
        <Field label="الدولة"><Select value={d.country} onChange={(v) => set({ country: v })} options={['السعودية', 'الإمارات', 'الكويت', 'البحرين', 'قطر', 'عُمان', 'اليمن', 'مصر', 'السودان', 'أخرى']} /></Field>
        <Field label="المدينة" error={errs.city}><Select error={!!errs.city} value={d.city} onChange={(v) => set({ city: v })} options={CITIES} placeholder="اختر المدينة" /></Field>
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={() => next('/register/2', () => {
        const e: Record<string, string> = {};
        if (d.fullName.trim().split(/\s+/).length < 2) e.fullName = 'أدخل الاسم الكامل (اسمان على الأقل).';
        if (d.phone.length !== 9 || !d.phone.startsWith('5')) e.phone = 'رقم جوال سعودي من ٩ أرقام يبدأ بـ ٥.';
        else if (registration.phoneTaken(d.phone)) e.phone = 'هذا الرقم مسجّل مسبقًا. جرّب تسجيل الدخول.';
        if (d.password.length < 4) e.password = 'كلمة المرور قصيرة.';
        if (!d.city) e.city = 'اختر المدينة.';
        return e;
      })}>التالي</button></div>
    </>
  );

  if (n === 2) return (
    <>
      <Head step={2} title="بياناتك الشخصية" back="/register/1" />
      <div className="scroll"><div className="pad">
        <div className="grid2">
          <Field label="العمر" error={errs.age}><input className={`input ${errs.age ? 'err' : ''}`} inputMode="numeric" value={d.age} onChange={(e) => set({ age: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="عمرك" /></Field>
          <Field label="الحالة الاجتماعية" error={errs.marital}><Select error={!!errs.marital} value={d.marital} onChange={(v) => set({ marital: v })} options={marOpts} placeholder="اختر" /></Field>
        </div>
        <Field label="طبيعة العمل" error={errs.job}><input className={`input ${errs.job ? 'err' : ''}`} value={d.job} onChange={(e) => set({ job: e.target.value })} placeholder="طبيعة عملك" /></Field>
        <div className="grid2">
          <Field label="الطول (سم)" error={errs.height}><input className={`input ${errs.height ? 'err' : ''}`} inputMode="numeric" value={d.height} onChange={(e) => set({ height: e.target.value.replace(/\D/g, '').slice(0, 3) })} placeholder="الطول" /></Field>
          <Field label="الوزن (كجم)" error={errs.weight}><input className={`input ${errs.weight ? 'err' : ''}`} inputMode="numeric" value={d.weight} onChange={(e) => set({ weight: e.target.value.replace(/\D/g, '').slice(0, 3) })} placeholder="الوزن" /></Field>
        </div>
        <div className="grid2">
          <Field label="لون البشرة" error={errs.skin}><Select error={!!errs.skin} value={d.skin} onChange={(v) => set({ skin: v })} options={SKINS} /></Field>
          {women
            ? <Field label="نسبة الجمال" error={errs.beauty}><Select error={!!errs.beauty} value={d.beauty} onChange={(v) => set({ beauty: v })} options={BEAUTY} /></Field>
            : <Field label="الجنسية"><Select value={d.nationality} onChange={(v) => set({ nationality: v })} options={NATS} /></Field>}
        </div>
        {women && <Field label="الجنسية"><Select value={d.nationality} onChange={(v) => set({ nationality: v })} options={NATS_W} /></Field>}
        <div className="grid2">
          <Field label="قبيلية أم لا" error={errs.tribe}><Select error={!!errs.tribe} value={d.tribe} onChange={(v) => set({ tribe: v })} options={women ? ['قبيلية', 'غير قبيلية'] : ['قبيلي', 'غير قبيلي']} /></Field>
          <Field label="القبيلة" error={errs.tribeName}><input className={`input ${errs.tribeName ? 'err' : ''}`} disabled={d.tribe.startsWith('غير')} value={d.tribeName} onChange={(e) => set({ tribeName: e.target.value })} placeholder="ما هي قبيلتك؟" /></Field>
        </div>
        <div className="grid2">
          <Field label={women ? 'لديك أولاد؟' : 'لديك أولاد؟'}><Select value={d.hasChildren} onChange={(v) => set({ hasChildren: v, childrenCount: v === 'لا' ? '' : d.childrenCount })} options={['لا', 'نعم']} /></Field>
          <Field label="عددهم" error={errs.childrenCount}><input className="input" disabled={d.hasChildren !== 'نعم'} inputMode="numeric" value={d.childrenCount} onChange={(e) => set({ childrenCount: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="العدد" /></Field>
        </div>
        {women && <Field label="هل تقبلين التعدد؟" error={errs.acceptsPolygamy}><Select error={!!errs.acceptsPolygamy} value={d.acceptsPolygamy} onChange={(v) => set({ acceptsPolygamy: v })} options={['نعم', 'لا', 'حسب الظروف']} /></Field>}
        <Field label="التعليم" error={errs.education}><Select error={!!errs.education} value={d.education} onChange={(v) => set({ education: v })} options={EDU} /></Field>
        <Field label="السكن" error={errs.housing}><Select error={!!errs.housing} value={d.housing} onChange={(v) => set({ housing: v })} options={women ? ['مع أسرتها', 'مسكن مستقل'] : ['مسكن مستقل', 'شقة ملك', 'مع الأسرة', 'إيجار']} /></Field>
        <Field label="نبذة عنك" error={errs.bio}><textarea className={`textarea ${errs.bio ? 'err' : ''}`} value={d.bio} onChange={(e) => set({ bio: e.target.value })} placeholder="اكتب نبذة مختصرة بدون أرقام تواصل" /></Field>
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={() => next('/register/3', () => {
        const e: Record<string, string> = {};
        if (!needNum(d.age, 18, 80)) e.age = 'العمر بين ١٨ و ٨٠.';
        if (!d.marital) e.marital = 'اختر الحالة.';
        if (!d.job.trim()) e.job = 'أدخل طبيعة العمل.';
        if (!needNum(d.height, 120, 220)) e.height = 'الطول بين ١٢٠ و ٢٢٠.';
        if (!needNum(d.weight, 35, 250)) e.weight = 'الوزن بين ٣٥ و ٢٥٠.';
        if (!d.skin) e.skin = 'اختر لون البشرة.';
        if (women && !d.beauty) e.beauty = 'اختر نسبة الجمال.';
        if (!d.tribe) e.tribe = 'اختر.';
        if (d.tribe && !d.tribe.startsWith('غير') && !d.tribeName.trim()) e.tribeName = 'أدخل القبيلة.';
        if (d.hasChildren === 'نعم' && !d.childrenCount) e.childrenCount = 'أدخل العدد.';
        if (women && !d.acceptsPolygamy) e.acceptsPolygamy = 'اختر.';
        if (!d.education) e.education = 'اختر المؤهل.';
        if (!d.housing) e.housing = 'اختر السكن.';
        if (d.bio.trim().length < 10) e.bio = 'اكتب نبذة لا تقل عن ١٠ أحرف.';
        return e;
      })}>التالي</button></div>
    </>
  );

  if (n === 3) return (
    <>
      <Head step={3} title="المواصفات المطلوبة" back="/register/2" />
      <div className="scroll"><div className="pad">
        <Field label={women ? 'مواصفات الزوج المطلوب' : 'مواصفات الزوجة المطلوبة'} error={errs.wanted}>
          <textarea className={`textarea ${errs.wanted ? 'err' : ''}`} value={d.wanted} onChange={(e) => set({ wanted: e.target.value })} placeholder="العمر، الحالة، الدين والخلق، المدينة ..." />
        </Field>
        <Field label="المدن المفضّلة"><Chips multi options={['كل مدن القصيم', ...CITIES.slice(0, 5)]} value={d.preferredCities} onChange={(v) => set({ preferredCities: v })} /></Field>
        <Field label="الوسيط/ة" error={errs.mediatorId}>
          <Select error={!!errs.mediatorId} value={d.mediatorId} onChange={(v) => set({ mediatorId: v })} placeholder="الوسيط/ة"
            options={['بدون وسيط', ...offices.map((o) => o.coordinatorName)]} />
        </Field>
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={() => next('/register/4', () => {
        const e: Record<string, string> = {};
        if (d.wanted.trim().length < 10) e.wanted = 'اكتب المواصفات بما لا يقل عن ١٠ أحرف.';
        if (!d.mediatorId) e.mediatorId = 'اختر الوسيط/ة أو «بدون وسيط».';
        if (!d.preferredCities.length) e.wanted = 'اختر مدينة واحدة على الأقل.';
        return e;
      })}>التالي: اختيار الباقة</button></div>
    </>
  );

  if (n === 4) {
    const list: ('basic' | 'regular' | 'women')[] = women ? ['women'] : ['basic', 'regular'];
    const cur = list.includes(d.packageId) ? d.packageId : list[list.length - 1];
    return (
      <>
        <Head step={4} title="اختر باقتك" back={me && me.payStatus === 'unpaid' ? '/login' : '/register/3'} />
        <div className="scroll"><div className="pad">
          {me && me.payStatus === 'unpaid' && <div className="banner warn">أكمل اختيار الباقة وسداد الرسوم لإرسال طلب التسجيل للمراجعة.</div>}
          {list.map((k) => {
            const P = PACKAGES[k];
            const feats = k === 'basic'
              ? [['check', 'استلام إشعارات التوافق مع مواصفاتك'], ['check', 'معرفة نسبة التوافق مع كل مقترح'], ['close', 'لا يتيح تصفّح بيانات الراغبات'], ['close', 'لا يتيح إبداء الاهتمام ونقل الطلب للمنسقة']]
              : k === 'regular'
                ? [['check', 'تصفّح كامل لعروض المكاتب'], ['check', 'إبداء الاهتمام ونقل الطلب للمنسقة'], ['check', 'تنسيق كامل حتى عقد القران'], ['check', 'إشعارات التوافق']]
                : [['check', 'استقبال طلبات الاهتمام والرد عليها'], ['check', 'تنسيق المنسقة معك بعد موافقتك المبدئية'], ['check', 'خصوصية كاملة لرقمك واسمك']];
            const on = cur === k;
            return (
              <button key={k} type="button" data-pkg={k} className={`pkg ${on ? 'on' : ''}`} onClick={() => set({ packageId: k })} aria-pressed={on}>
                <div className="row"><b>{P.label}</b><span className={`pill ${k === 'regular' ? 'gold' : 'green'}`}>{P.durationLabel}</span></div>
                <div className="big">{toArDigits(P.price)} <small>ريال</small></div>
                <ul className="flist">{feats.map(([ic, t], i) => <li key={i} className={ic === 'close' ? 'no' : ''}><Icon n={ic} s={16} />{t}</li>)}</ul>
                {k === 'regular' && !women && <span className="ribbon">الأكثر اكتمالًا</span>}
              </button>
            );
          })}
          {!women && <p className="muted center">يمكنك البدء بباقة التوافق (٢٠٠ ريال) والترقية للباقة الأعلى (٥٠٠ ريال) في أي وقت.</p>}
        </div></div>
        <div className="fixedbar"><button className="btn" onClick={() => { set({ packageId: cur }); nav('/register/5'); }}>التالي: الشروط والهوية</button></div>
      </>
    );
  }

  if (n === 5) {
    const agreed = d.termsAcceptedAt > 0;
    const idErr = errs.id;
    return (
      <>
        <Head step={5} title="الشروط والهوية" back="/register/4" />
        <div className="scroll"><div className="pad">
          <p className="sec-title">الشروط والأحكام</p>
          <div className="terms" tabIndex={0}>
            {TERMS.map((t, i) => (<div key={i}><h4>{toArDigits(i + 1)}. {t.title}</h4><ul>{t.items.map((x, k) => <li key={k}>{x}</li>)}</ul></div>))}
          </div>
          <label className="hstack" style={{ alignItems: 'flex-start' }}>
            <input type="checkbox" data-testid="agree" checked={agreed} onChange={(e) => set({ termsAcceptedAt: e.target.checked ? Date.now() : 0 })} style={{ width: 22, height: 22, marginTop: 4 }} />
            <span className="p">قرأتُ الشروط والأحكام وسياسة الخصوصية، وأقرّ بها وأوافق عليها، وأعلم أن رقمي لن يُعرض لأي عضو وأن التواصل يتم عبر المنسقة.</span>
          </label>
          {errs.terms && <span className="errtext">{errs.terms}</span>}

          <p className="sec-title">توثيق الهوية</p>
          <p className="muted">نطلب الهوية الوطنية لضمان جدّية الأعضاء وسلامة الجميع. تظهر لإدارة المكتب فقط ولا تُعرض لأي عضو.</p>
          <Field label="رقم الهوية الوطنية / الإقامة (١٠ أرقام)" error={errs.idNumber}>
            <input className={`input ${errs.idNumber ? 'err' : ''}`} data-testid="id-number" inputMode="numeric" maxLength={10} value={d.idNumber}
              onChange={(e) => set({ idNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="١٠ أرقام" />
          </Field>
          <Field label="صورة الهوية (الوجه الأمامي) *" error={errs.idPhoto}>
            <IdUpload value={d.idPhoto} onChange={(photo, sum) => set({ idPhoto: photo, idChecks: sum })} />
          </Field>
          {idErr && <span className="errtext">{idErr}</span>}
        </div></div>
        <div className="fixedbar"><button className="btn" onClick={() => next('/register/6', () => {
          const e: Record<string, string> = {};
          if (!agreed) e.terms = 'يلزم الإقرار بالشروط والأحكام للمتابعة.';
          if (!validNationalId(d.idNumber)) e.idNumber = 'رقم الهوية غير صحيح. تحقق من الأرقام (١٠ أرقام تبدأ بـ ١ أو ٢).';
          if (!d.idPhoto) e.idPhoto = 'أرفق صورة هوية واضحة.';
          return e;
        })}>التالي: الدفع</button></div>
      </>
    );
  }

  if (n === 6) {
    const P = PACKAGES[d.packageId];
    const pay = () => {
      const r = registration.completePayment(me && me.payStatus === 'unpaid' ? me.id : undefined);
      if (!r.ok) return show(r.reason, true);
      nav('/register/7', { replace: true });
    };
    return (
      <>
        <Head step={6} title="الدفع" back="/register/5" />
        <div className="scroll"><div className="pad">
          <div className="card gold">
            <div className="row"><b>{P.label}</b><span className="pill gold">{P.durationLabel}</span></div>
            <div className="big">{toArDigits(P.price)} ريال</div>
            <p className="p">{P.short}</p>
          </div>
          <Field label="طريقة الدفع (محاكاة)">
            <div className="chips">{([['mada','مدى'],['applepay','Apple Pay'],['card','بطاقة ائتمانية']] as const).map(([k,l]) => <button key={k} className={`chip ${d.payMethod===k?'on':''}`} onClick={() => set({ payMethod: k })}>{l}</button>)}</div>
          </Field>
          <div className="banner demo">الدفع تجريبي: لن يُخصم أي مبلغ فعلي. يُرسل الطلب بعد السداد إلى مراجعة المكتب.</div>
        </div></div>
        <div className="fixedbar"><button className="btn" onClick={pay}><Icon n="lock" /> ادفع {toArDigits(P.price)} ريال</button></div>
      </>
    );
  }

  return (
    <div className="scroll">
      <div className="hero" style={{ padding: '60px 24px 40px', textAlign: 'center' }}><Rings s={48} /><h1 style={{ margin: '14px 0 4px' }}>تم استلام طلبك</h1>
        <p style={{ margin: 0, color: 'var(--gold2)' }}>سيراجع المكتب بياناتك وهويتك ويفعّل حسابك</p></div>
      <div className="pad">
        <div className="card mint"><p className="p">تم السداد وإرسال طلب التسجيل. سنشعرك عند اعتماد الحساب، وحتى ذلك الحين يمكنك متابعة حالة الطلب.</p></div>
        <Link to="/pending" className="btn">متابعة حالة الطلب</Link>
      </div>
    </div>
  );
}

export function VideoScreen() {
  return (
    <>
      <TopBar title="شرح الخدمة" sub="فيديو توضيحي" back />
      <div className="scroll"><div className="pad">
        <div className="card" style={{ background: 'var(--green)', color: '#fff', minHeight: 190, alignItems: 'center', justifyContent: 'center' }}>
          <span className="play" style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--gold2)', color: 'var(--green2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon n="play" s={26} /></span>
          <b>فيديو الشرح (نموذج)</b>
        </div>
        <p className="p">يشرح الفيديو خطوات التسجيل، وكيف تختار العرض وتبدي اهتمامك دون إظهار رقمك، وكيف يتم التنسيق خطوة بخطوة.</p>
      </div></div>
    </>
  );
}

export function Pending() {
  const u = useUser()!;
  const nav = useNavigate();
  const active = u.status === 'active';
  return (
    <>
      <TopBar title="حالة الطلب" sub={u.subscriptionNumber} right={<button className="iconbtn" aria-label="خروج" onClick={() => { session.logout(); nav('/login'); }}><Icon n="logout" /></button>} />
      <div className="scroll"><div className="pad">
        <div className="empty"><span className="ic"><Icon n={active ? 'check' : u.status === 'rejected' ? 'close' : 'clock'} s={30} /></span>
          <b style={{ fontSize: 17 }}>{active ? 'تم اعتماد حسابك' : u.status === 'rejected' ? 'تعذّر اعتماد الحساب' : 'طلبك قيد المراجعة'}</b>
          <p className="p">{u.status === 'rejected' ? u.rejectReason : active ? 'يمكنك الآن استخدام جميع الخدمات.' : 'يراجع المكتب بياناتك عادةً خلال ٢٤ ساعة. لا يمكنك إبداء الاهتمام أو استقبال الطلبات قبل الاعتماد.'}</p></div>
        {active && <Link className="btn" to="/home">دخول التطبيق</Link>}
        <p className="muted center">للتجربة: بدّل إلى حساب «الإدارة» من لوحة التجربة واعتمد الحساب.</p>
      </div></div>
    </>
  );
}
