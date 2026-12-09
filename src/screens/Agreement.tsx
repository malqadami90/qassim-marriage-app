import React, { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore, coordination } from '../store';
import { TERMS } from '../domain/terms';
import { MarriageForm } from '../domain/types';
import { Field, Icon, Select, TopBar, useToast, useUser } from '../ui/kit';
import { IdUpload } from '../ui/IdUpload';
import { toArDigits } from '../domain/rules';

const SKINS = ['بيضاء', 'حنطية', 'قمحية', 'سمراء', 'داكنة'];
const YN = ['نعم', 'لا'];
const YNA = ['نعم', 'لا', 'لا يهم'];
const EDU = ['ثانوي', 'دبلوم', 'جامعي', 'ماجستير', 'دكتوراه'];
const CITIES = ['بريدة', 'عنيزة', 'الرس', 'البكيرية', 'المذنب', 'البدائع', 'رياض الخبراء', 'الأسياح', 'أي مدينة', 'خارج القصيم'];

export function Agreement() {
  const { id } = useParams();
  const u = useUser()!;
  const nav = useNavigate();
  const { show } = useToast();
  const c = useStore((s) => s.coordinations.find((x) => x.id === id));
  const [read, setRead] = useState(false);
  const [agree, setAgree] = useState(false);
  const [errs, setErrs] = useState('');
  const [f, setF] = useState<MarriageForm>(() => {
    const p = u.profile;
    return {
      fullName: '', birthYear: '', address: '', job: p?.job || '', tribe: p?.tribeName || '', clan: '', age: String(p?.age || ''), height: p?.height || '', weight: p?.weight || '',
      skin: p?.skin || '', smoking: '', marital: p?.marital || '', children: p?.childrenCount || '0', education: p?.education || '', income: '', health: 'لا', healthNote: '',
      wAgeFrom: '', wAgeTo: '', wSkin: 'لا يهم', wHeight: '', wWeight: '', wDivorcedWithKids: 'لا يهم', wNationality: 'سعودية', wWorks: 'لا يهم', wCity: u.city || '',
      wTribal: 'لا يهم', wLegalView: 'نعم', wWantsKids: '', housing: p?.housing || '', wEducation: '', signature: '',
    };
  });
  const set = (k: keyof MarriageForm, v: string) => setF((x) => ({ ...x, [k]: v }));
  const box = useRef<HTMLDivElement>(null);
  if (!c || c.initiatorId !== u.id) return <TopBar title="غير متاح" back="/coordination" />;
  const I = (k: keyof MarriageForm, ph: string, num = false, max = 40) => (
    <input className="input" inputMode={num ? 'numeric' : undefined} value={(f[k] as string) || ''} placeholder={ph} maxLength={max}
      onChange={(e) => set(k, num ? e.target.value.replace(/\D/g, '') : e.target.value)} />
  );

  /* ---- لم تؤكد المنسقة بعد ---- */
  if (!c.womanConfirmedAt) return (<><TopBar title="الإقرار والنموذج" back="/coordination" />
    <div className="pad"><div className="empty"><span className="ic"><Icon n="clock" s={28} /></span><b>بانتظار موافقة الفتاة النهائية</b>
      <p className="p">ستخبرك المنسقة فور تأكيد موافقة الفتاة، وسيصلك إشعار لقراءة الشروط وتعبئة النموذج.</p></div></div></>);

  /* ---- اكتمل ---- */
  if (c.formSubmittedAt) return (<><TopBar title="الإقرار والنموذج" back="/coordination" />
    <div className="pad"><div className="card mint"><span className="pill green" style={{ alignSelf: 'flex-start' }}><Icon n="check" s={14} />&nbsp;اكتمل</span>
      <p className="p">{c.dataSharedAt ? 'شاركت المنسقة بياناتك كاملة مع الفتاة. ستوافيك بالخطوة التالية.' : 'وصل نموذجك إلى المنسقة وستشارك بياناتك مع الفتاة قريبًا.'}</p></div>
      <Link to="/coordination" className="btn">العودة للوساطة</Link></div></>);

  /* ---- 1) الشروط ---- */
  if (!c.termsAcceptedAt) return (
    <>
      <TopBar title="الشروط والأحكام" sub="الخطوة ١ من ٢ — اقرأ جيدًا قبل الموافقة" back="/coordination" />
      <div className="scroll"><div className="pad">
        <div className="banner info"><Icon n="info" s={18} />وافقت الفتاة موافقة نهائية. للمتابعة اقرأ الشروط حتى نهايتها ثم وافق عليها.</div>
        <div className="terms" ref={box} tabIndex={0} onScroll={(e) => { const t = e.currentTarget; if (t.scrollTop + t.clientHeight >= t.scrollHeight - 8) setRead(true); }}>
          {TERMS.map((s, i) => (<div key={i}><h4>{toArDigits(i + 1)}. {s.title}</h4><ul>{s.items.map((t, k) => <li key={k}>{t}</li>)}</ul></div>))}
        </div>
        {!read && <p className="muted center">مرّر النص حتى النهاية لتفعيل الموافقة</p>}
        <label className="hstack" style={{ alignItems: 'flex-start', opacity: read ? 1 : .5 }}>
          <input type="checkbox" disabled={!read} checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 22, height: 22, marginTop: 4 }} />
          <span className="p">قرأتُ جميع الشروط والأحكام وإقرار العميل، وأوافق عليها وأقرّ بها إقرارًا ملزمًا.</span>
        </label>
      </div></div>
      <div className="fixedbar"><button className="btn" disabled={!agree} onClick={() => { const r = coordination.acceptTerms(c.id); if (!r.ok) show(r.reason, true); }}>أوافق وأتابع إلى النموذج</button></div>
    </>
  );

  /* ---- 2) النموذج ---- */
  const submit = async () => {
    const r = coordination.submitForm(c.id, f);
    if (!r.ok) { setErrs(r.reason); show(r.reason, true); return; }
    show('أُرسل النموذج إلى المنسقة');
  };
  return (
    <>
      <TopBar title="نموذج بيانات الزواج" sub="الخطوة ٢ من ٢ — يصل للمنسقة لتشاركه مع الفتاة" back="/coordination" />
      <div className="scroll"><div className="pad">
        <div className="banner info"><Icon n="lock" s={18} />هذا النموذج يراه المكتب والمنسقة، وتشاركه المنسقة مع الفتاة بعد اكتماله.</div>
        <Field label="الاسم رباعي *">{I('fullName', 'الاسم الرباعي', false, 60)}</Field>
        <div className="grid2">
          <Field label="تاريخ الميلاد (السنة) *">{I('birthYear', 'مثال: ١٩٩٠', true, 4)}</Field>
          <Field label="العمر *">{I('age', 'العمر', true, 2)}</Field>
        </div>
        <Field label="العنوان *">{I('address', 'المدينة والحي', false, 60)}</Field>
        <Field label="الوظيفة *">{I('job', 'الوظيفة', false, 40)}</Field>
        <div className="grid2">
          <Field label="القبيلة">{I('tribe', 'القبيلة')}</Field>
          <Field label="الفخذ">{I('clan', 'الفخذ')}</Field>
        </div>
        <div className="grid2">
          <Field label="الطول (سم)">{I('height', 'الطول', true, 3)}</Field>
          <Field label="الوزن (كجم)">{I('weight', 'الوزن', true, 3)}</Field>
        </div>
        <div className="grid2">
          <Field label="لون البشرة"><Select value={f.skin} onChange={(v) => set('skin', v)} options={SKINS} /></Field>
          <Field label="التدخين"><Select value={f.smoking} onChange={(v) => set('smoking', v)} options={YN} /></Field>
        </div>
        <div className="grid2">
          <Field label="الحالة الاجتماعية *"><Select value={f.marital} onChange={(v) => set('marital', v)} options={['غير متزوج', 'متزوج', 'مطلق', 'أرمل']} /></Field>
          <Field label="عدد الأطفال">{I('children', 'العدد', true, 2)}</Field>
        </div>
        <div className="grid2">
          <Field label="الشهادة"><Select value={f.education} onChange={(v) => set('education', v)} options={EDU} /></Field>
          <Field label="الدخل الشهري (ريال)">{I('income', 'الدخل', true, 6)}</Field>
        </div>
        <Field label="مشكلة صحية"><Select value={f.health} onChange={(v) => set('health', v)} options={YN} /></Field>
        {f.health === 'نعم' && <Field label="اذكر المشكلة الصحية">{I('healthNote', 'التفاصيل', false, 100)}</Field>}
        <Field label="مكان السكن"><Select value={f.housing} onChange={(v) => set('housing', v)} options={['مسكن مستقل', 'شقة ملك', 'مع الأسرة', 'إيجار']} /></Field>

        <p className="sec-title">مواصفات الزوجة المطلوبة</p>
        <div className="grid2">
          <Field label="العمر من">{I('wAgeFrom', 'من', true, 2)}</Field>
          <Field label="إلى">{I('wAgeTo', 'إلى', true, 2)}</Field>
        </div>
        <div className="grid2">
          <Field label="لون البشرة"><Select value={f.wSkin} onChange={(v) => set('wSkin', v)} options={[...SKINS, 'لا يهم']} /></Field>
          <Field label="الجنسية"><Select value={f.wNationality} onChange={(v) => set('wNationality', v)} options={['سعودية', 'خليجية', 'مقيمة', 'لا يهم']} /></Field>
        </div>
        <div className="grid2">
          <Field label="الطول">{I('wHeight', 'الطول', true, 3)}</Field>
          <Field label="الوزن">{I('wWeight', 'الوزن', true, 3)}</Field>
        </div>
        <div className="grid2">
          <Field label="مطلقة معها أطفال"><Select value={f.wDivorcedWithKids} onChange={(v) => set('wDivorcedWithKids', v)} options={YNA} /></Field>
          <Field label="تعمل"><Select value={f.wWorks} onChange={(v) => set('wWorks', v)} options={YNA} /></Field>
        </div>
        <div className="grid2">
          <Field label="المدينة"><Select value={f.wCity} onChange={(v) => set('wCity', v)} options={CITIES} /></Field>
          <Field label="قبيلية"><Select value={f.wTribal} onChange={(v) => set('wTribal', v)} options={YNA} /></Field>
        </div>
        <div className="grid2">
          <Field label="النظرة الشرعية"><Select value={f.wLegalView} onChange={(v) => set('wLegalView', v)} options={YN} /></Field>
          <Field label="تريد إنجاب"><Select value={f.wWantsKids} onChange={(v) => set('wWantsKids', v)} options={YN} /></Field>
        </div>
        <Field label="الشهادة المطلوبة"><Select value={f.wEducation} onChange={(v) => set('wEducation', v)} options={[...EDU, 'عادي']} /></Field>

        <p className="sec-title">التوقيع والهوية</p>
        <Field label="التوقيع (اكتب اسمك كتوقيع إلكتروني) *">{I('signature', 'اسمك', false, 60)}</Field>
        <Field label="صورة من البطاقة *">
          <IdUpload value={f.idPhoto || ''} onChange={(photo) => set('idPhoto', photo)} />
        </Field>
        {errs && <span className="errtext">{errs}</span>}
      </div></div>
      <div className="fixedbar"><button className="btn" onClick={submit}><Icon n="send" /> إرسال النموذج إلى المنسقة</button></div>
    </>
  );
}
