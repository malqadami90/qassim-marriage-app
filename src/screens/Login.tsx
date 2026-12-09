import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { session, registration } from '../store';
import { Field, PhoneInput, PasswordInput, Rings, VideoButton, homeFor } from '../ui/kit';

export function Login() {
  const nav = useNavigate();
  const [phone, setPhone] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  const go = (r: ReturnType<typeof session.login>) => {
    if (!r.ok) { setErr(r.reason); return; }
    nav(homeFor(r.data), { replace: true });
  };
  const submit = () => {
    setErr('');
    if (phone.length !== 9 || !phone.startsWith('5')) return setErr('أدخل رقم جوال سعودي صحيح (٩ أرقام يبدأ بـ ٥).');
    if (!pw) return setErr('أدخل كلمة المرور.');
    go(session.login(phone, pw));
  };
  const quick = (p: string) => { setPhone(p); setPw('1234'); setErr(''); };

  return (
    <div className="scroll">
      <div className="hero" style={{ padding: '46px 24px 34px', textAlign: 'center' }}>
        <div className="ring" style={{ width: 180, height: 180, top: -60, insetInlineStart: -50 }} />
        <div className="ring" style={{ width: 120, height: 120, bottom: -30, insetInlineEnd: -20 }} />
        <Rings s={44} />
        <h1 style={{ margin: '10px 0 2px', fontSize: 26 }}>مكتب القصيم للزواج</h1>
        <p style={{ margin: 0, color: 'var(--gold2)', fontWeight: 600 }}>وساطة موثوقة بروح الأسرة القصيمية</p>
      </div>
      <div className="pad" style={{ marginTop: -4 }}>
        <div className="card gold" aria-label="شرح التسجيل">
          <b>جديد في التطبيق؟</b>
          <p className="p" style={{ margin: 0 }}>شاهد شرح التسجيل خطوة بخطوة قبل أن تبدأ.</p>
          <VideoButton label="شرح التسجيل" time="٢ د" dark={false} />
        </div>
        <div className="banner demo">نسخة تجريبية: الدفع والرسائل محاكاة. كلمة مرور الحسابات التجريبية ١٢٣٤.</div>
        <Field label="رقم الجوال" error={err}>
          <PhoneInput value={phone} onChange={setPhone} />
        </Field>
        <Field label="كلمة المرور"><PasswordInput value={pw} onChange={setPw} placeholder="أدخل كلمة المرور" /></Field>
        <button className="btn" onClick={submit}>تسجيل الدخول</button>
        <Link to="/register/1" className="btn2" onClick={() => registration.resetDraft()}>إنشاء حساب جديد</Link>

        <div className="divider" />
        <p className="h3">حسابات تجريبية للتجربة السريعة</p>
        <div className="chips">
          <button className="chip" onClick={() => quick('500000001')}>عبدالله (رجل)</button>
          <button className="chip" onClick={() => quick('500000002')}>نورة (امرأة)</button>
          <button className="chip" onClick={() => quick('500000003')}>أم صالح (منسقة)</button>
          <button className="chip" onClick={() => quick('500000004')}>أبو فهد (منسق)</button>
          <button className="chip" onClick={() => quick('500000005')}>الإدارة</button>
          <button className="chip" onClick={() => quick('500000009')}>فيصل (باقة التوافق ٢٠٠)</button>
          <button className="chip" onClick={() => quick('500000006')}>عضو لم يدفع</button>
          <button className="chip" onClick={() => quick('500000007')}>عضو بانتظار المراجعة</button>
        </div>
        <p className="muted center">تُحفظ البيانات على جهازك فقط في هذه النسخة.</p>
      </div>
    </div>
  );
}
