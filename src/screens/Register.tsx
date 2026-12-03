import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { registration, useStore, session, getState } from '../store';
import { Chips, Field, PasswordInput, PhoneInput, Rings, TopBar, useToast, useUser, Icon } from '../ui/kit';
import { toArDigits } from '../domain/rules';

const CITIES = ['بريدة', 'عنيزة', 'الرس', 'البكيرية', 'المذنب', 'البدائع', 'القصيم'];
const EDU = ['ثانوي', 'دبلوم تقني', 'بكالوريوس', 'ماجستير', 'دكتوراه'];

function Head({ step, title, back }: { step: number; title: string; back: string }) {
  return (
    <div style={{ background: 'var(--green)' }}>
      <TopBar title={title} sub={`الخطوة ${toArDigits(step)} من ٥`} back={back} />
      <div className="steps" style={{ padding: '0 18px 14px' }}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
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

  if (n === 1) return (
    <>
      <Head step={1} title="إنشاء حساب" back="/login" />
      <div className="scroll"><div className="pad">
        <Field label="أنا">
          <div className="seg"><button className={d.gender === 'man' ? 'on' : ''} onClick={() => set({ gender: 'man', packageId: 'regular', marital: 'أعزب', nationality: 'سعودي', tribe: 'قبيلي', housing: 'مسكن مستقل' })}>رجل</button>
            <button className={d.gender === 'woman' ? 'on' : ''} onClick={() => set({ gender: 'woman', packageId: 'women', marital: 'عزباء', nationality: 'سعودية', tribe: 'قبيلية', housing: 'مع أسرتها' })}>امرأة</button></div>
        </Field>
        <Field label="الاسم الكامل" error={errs.fullName}><input className={`input ${errs.fullName ? 'err' : ''}`} value={d.fullName} onChange={(e) => set({ fullName: e.target.value })} placeholder="الاسم الثلاثي" /></Field>
        <Field label="رقم الجوال" error={errs.phone}><PhoneInput value={d.phone} onChange={(v) => set({ phone: v })} /></Field>
        <Field label="كلمة المرور (٤ أحرف على الأقل)" error={errs.password}><PasswordInput value={d.password} onChange={(v) => set({ password: v })} placeholder="كلمة المرور" /></Field>
        <Field label="المدينة"><Chips options={CITIES} value={d.city} onChange={(v) => set({ city: v })} /></Field>
        <label className="hstack" style={{ alignItems: 'flex-start' }}>
          <input type="checkbox" checked={d.terms} onChange={(e) => set({ terms: e.target.checked })} style={{ width: 22, height: 22, marginTop: 4 }} />
          <span className="p">أوافق على الشروط والأحكام وسياسة الخصوصية، وأقرّ بأن رقمي لن يُعرض لأي عضو وأن التواصل يتم عبر المنسقة.</span>
        </label>
        {errs.terms && <span className="errtext">{errs.terms}</span>}
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={() => next('/register/2', () => {
        const e: Record<string, string> = {};
        if (d.fullName.trim().split(/\s+/).length < 2) e.fullName = 'أدخل الاسم الكامل (اسمان على الأقل).';
        if (d.phone.length !== 9 || !d.phone.startsWith('5')) e.phone = 'رقم جوال سعودي من ٩ أرقام يبدأ بـ ٥.';
        else if (registration.phoneTaken(d.phone)) e.phone = 'هذا الرقم مسجّل مسبقًا. جرّب تسجيل الدخول.';
        if (d.password.length < 4) e.password = 'كلمة المرور قصيرة.';
        if (!d.terms) e.terms = 'يلزم الموافقة على الشروط للمتابعة.';
        return e;
      })}>التالي</button></div>
    </>
  );

  if (n === 2) {
    const maritals = women ? ['عزباء', 'مطلقة', 'أرملة'] : ['أعزب', 'مطلق', 'أرمل', 'متزوج'];
    return (
      <>
        <Head step={2} title="بياناتك الشخصية" back="/register/1" />
        <div className="scroll"><div className="pad">
          <Field label="العمر" error={errs.age}><input className={`input ${errs.age ? 'err' : ''}`} inputMode="numeric" value={d.age} onChange={(e) => set({ age: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="مثال: ٣٠" /></Field>
          <Field label="الحالة الاجتماعية"><Chips options={maritals} value={d.marital} onChange={(v) => set({ marital: v })} /></Field>
          <Field label="القبيلة"><Chips options={women ? ['قبيلية', 'غير قبيلية'] : ['قبيلي', 'غير قبيلي']} value={d.tribe} onChange={(v) => set({ tribe: v })} /></Field>
          <Field label="المؤهل الدراسي"><Chips options={EDU} value={d.education} onChange={(v) => set({ education: v })} /></Field>
          <Field label="المهنة" error={errs.job}><input className={`input ${errs.job ? 'err' : ''}`} value={d.job} onChange={(e) => set({ job: e.target.value })} placeholder="مثال: معلمة" /></Field>
          <Field label="السكن"><Chips options={women ? ['مع أسرتها', 'مسكن مستقل'] : ['مسكن مستقل', 'شقة ملك', 'مع الأسرة', 'إيجار']} value={d.housing} onChange={(v) => set({ housing: v })} /></Field>
          <Field label="نبذة عنك" error={errs.bio}><textarea className={`textarea ${errs.bio ? 'err' : ''}`} value={d.bio} onChange={(e) => set({ bio: e.target.value })} placeholder="اكتب نبذة مختصرة بدون أرقام تواصل" /></Field>
        </div></div>
        <div className="fixedbar"><button className="btn" onClick={() => next('/register/3', () => {
          const e: Record<string, string> = {};
          const a = Number(d.age);
          if (!(a >= 18 && a <= 80)) e.age = 'العمر بين ١٨ و ٨٠.';
          if (!d.job.trim()) e.job = 'أدخل المهنة.';
          if (d.bio.trim().length < 10) e.bio = 'اكتب نبذة لا تقل عن ١٠ أحرف.';
          return e;
        })}>التالي</button></div>
      </>
    );
  }

  if (n === 3) return (
    <>
      <Head step={3} title="المواصفات المطلوبة" back="/register/2" />
      <div className="scroll"><div className="pad">
        <Field label={women ? 'مواصفات الزوج المطلوب' : 'مواصفات الزوجة المطلوبة'} error={errs.wanted}>
          <textarea className={`textarea ${errs.wanted ? 'err' : ''}`} value={d.wanted} onChange={(e) => set({ wanted: e.target.value })} placeholder="العمر، الحالة، الدين والخلق، المدينة ..." />
        </Field>
        <Field label="المدن المفضّلة"><Chips multi options={['كل مدن القصيم', ...CITIES.slice(0, 5)]} value={d.preferredCities} onChange={(v) => set({ preferredCities: v })} /></Field>
        {women && (<>
          <div className="banner info">اسم وليّ الأمر ورقمه للمكتب فقط، ولا يظهران لأي عضو.</div>
          <Field label="اسم وليّ الأمر" error={errs.guardianName}><input className="input" value={d.guardianName} onChange={(e) => set({ guardianName: e.target.value })} /></Field>
          <Field label="جوال وليّ الأمر" error={errs.guardianPhone}><PhoneInput value={d.guardianPhone} onChange={(v) => set({ guardianPhone: v })} /></Field>
        </>)}
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={() => next('/register/4', () => {
        const e: Record<string, string> = {};
        if (d.wanted.trim().length < 10) e.wanted = 'اكتب المواصفات بما لا يقل عن ١٠ أحرف.';
        if (!d.preferredCities.length) e.wanted = 'اختر مدينة واحدة على الأقل.';
        if (women && !d.guardianName.trim()) e.guardianName = 'اسم وليّ الأمر مطلوب.';
        if (women && d.guardianPhone.length !== 9) e.guardianPhone = 'جوال وليّ الأمر ٩ أرقام.';
        return e;
      })}>التالي: الاشتراك والدفع</button></div>
    </>
  );

  if (n === 4) {
    const price = d.packageId === 'women' ? 100 : 500;
    const pay = () => {
      const r = registration.completePayment(me && me.payStatus === 'unpaid' ? me.id : undefined);
      if (!r.ok) return show(r.reason, true);
      nav('/register/5', { replace: true });
    };
    return (
      <>
        <Head step={4} title="الاشتراك والدفع" back={me && me.payStatus === 'unpaid' ? '/login' : '/register/3'} />
        <div className="scroll"><div className="pad">
          {me && me.payStatus === 'unpaid' && <div className="banner warn">أكمل سداد الرسوم لإرسال طلب التسجيل للمراجعة.</div>}
          <div className="card gold">
            <div className="row"><b>{d.packageId === 'women' ? 'باقة النساء' : 'الباقة العادية'}</b><span className="pill gold">٨ أشهر</span></div>
            <div className="big">{toArDigits(price)} ريال</div>
            <p className="p">وصول كامل لعروض مكاتب القصيم، وطلب مشاورة المنسقة، وإبداء الاهتمام{d.gender === 'woman' ? ' واستقبال الطلبات' : ''}.</p>
          </div>
          <Field label="طريقة الدفع (محاكاة)">
            <div className="chips">{([['mada','مدى'],['applepay','Apple Pay'],['card','بطاقة ائتمانية']] as const).map(([k,l]) => <button key={k} className={`chip ${d.payMethod===k?'on':''}`} onClick={() => set({ payMethod: k })}>{l}</button>)}</div>
          </Field>
          <div className="banner demo">الدفع تجريبي: لن يُخصم أي مبلغ فعلي. يُرسل الطلب بعد السداد إلى مراجعة المكتب.</div>
        </div></div>
        <div className="fixedbar"><button className="btn" onClick={pay}><Icon n="lock" /> ادفع {toArDigits(price)} ريال</button></div>
      </>
    );
  }

  return (
    <div className="scroll">
      <div className="hero" style={{ padding: '60px 24px 40px', textAlign: 'center' }}><Rings s={48} /><h1 style={{ margin: '14px 0 4px' }}>تم استلام طلبك</h1>
        <p style={{ margin: 0, color: 'var(--gold2)' }}>سيراجع المكتب بياناتك ويفعّل حسابك</p></div>
      <div className="pad">
        <div className="card mint"><p className="p">تم السداد وإرسال طلب التسجيل. سنشعرك عند اعتماد الحساب، وحتى ذلك الحين يمكنك تصفّح الخطوات التالية.</p></div>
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
        <p className="p">يشرح الفيديو خطوات التسجيل، وكيف تختار العرض وتطلب مشاورة المنسقة أو تبدي اهتمامك دون إظهار رقمك، وكيف يتم التنسيق خطوة بخطوة.</p>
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
          <p className="p">{u.status === 'rejected' ? u.rejectReason : active ? 'يمكنك الآن استخدام جميع الخدمات.' : 'يراجع المكتب بياناتك عادةً خلال ٢٤ ساعة. لا يمكنك طلب المشاورة أو إبداء الاهتمام قبل الاعتماد.'}</p></div>
        {active && <Link className="btn" to="/home">دخول التطبيق</Link>}
        <p className="muted center">للتجربة: بدّل إلى حساب «الإدارة» من لوحة التجربة واعتمد الحساب.</p>
      </div></div>
    </>
  );
}
