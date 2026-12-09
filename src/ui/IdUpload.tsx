import React, { useState } from 'react';
import { checkIdImage, IdCheck } from '../domain/idcheck';
import { Icon, useToast } from './kit';

/** تصغير الصورة قبل حفظها محليًا */
export function shrink(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1000 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = () => rej(new Error('img'));
      img.src = String(fr.result);
    };
    fr.onerror = () => rej(new Error('read'));
    fr.readAsDataURL(file);
  });
}

/** رفع صورة الهوية مع فحوصات أولية؛ لا تُقبل صورة مرفوضة */
export function IdUpload({ value, onChange }: { value: string; onChange: (photo: string, summary: string) => void }) {
  const { show } = useToast();
  const [res, setRes] = useState<IdCheck | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <input className="input" type="file" accept="image/*" data-testid="id-file" style={{ paddingTop: 12 }} onChange={async (e) => {
        const file = e.target.files?.[0]; if (!file) return;
        setBusy(true);
        try {
          const url = await shrink(file);
          const r = await checkIdImage(url);
          setRes(r);
          if (r.ok) onChange(url, r.summary); else { onChange('', ''); show('الصورة غير مقبولة كهوية', true); }
        } catch { show('تعذّر قراءة الصورة', true); onChange('', ''); }
        setBusy(false);
      }} />
      {busy && <p className="muted">جارٍ فحص الصورة…</p>}
      {res && !res.ok && (
        <div className="banner warn" role="alert"><Icon n="warn" s={18} /><div>{res.reasons.map((x, i) => <div key={i}>{x}</div>)}</div></div>
      )}
      {value && <>
        <div className="banner info"><Icon n="check" s={18} />اجتازت الصورة الفحص الأولي. تتم مطابقتها يدويًا من إدارة المكتب قبل اعتماد حسابك.</div>
        <img alt="الهوية" src={value} style={{ width: '100%', borderRadius: 10, marginTop: 6, border: '1px solid var(--line)' }} />
      </>}
    </div>
  );
}
