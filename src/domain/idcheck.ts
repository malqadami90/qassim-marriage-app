/** فحوصات أولية على الهوية — لا تُغني عن مراجعة الإدارة (لا يمكن التحقق من أصالة الهوية دون خدمة رسمية) */
export function validNationalId(id: string): boolean {
  if (!/^[12]\d{9}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const d = Number(id[i]);
    if (i % 2 === 0) { const x = d * 2; sum += x > 9 ? x - 9 : x; } else sum += d;
  }
  return sum % 10 === 0;
}

export interface IdCheck { ok: boolean; reasons: string[]; summary: string }

export function checkIdImage(dataUrl: string): Promise<IdCheck> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve({ ok: false, reasons: ['تعذّر قراءة الصورة. أرفق صورة واضحة بصيغة JPG أو PNG.'], summary: 'غير مقروءة' });
    img.onload = () => {
      const reasons: string[] = [];
      const w = img.naturalWidth, h = img.naturalHeight;
      if (Math.min(w, h) < 300 || Math.max(w, h) < 450) reasons.push('الصورة صغيرة أو غير واضحة. صوّر البطاقة من مسافة أقرب وبدقة أعلى.');
      const ratio = Math.max(w, h) / Math.min(w, h);
      if (ratio < 1.25 || ratio > 1.9) reasons.push('أبعاد الصورة لا تشبه بطاقة هوية. صوّر البطاقة كاملة وقصّ الأطراف الزائدة.');
      const c = document.createElement('canvas');
      const sw = 240, sh = Math.max(1, Math.round(240 * h / w));
      c.width = sw; c.height = sh;
      const ctx = c.getContext('2d');
      let stats = 'n/a';
      if (ctx) {
        ctx.drawImage(img, 0, 0, sw, sh);
        const d = ctx.getImageData(0, 0, sw, sh).data;
        const lum: number[] = [];
        let rs = 0, gs = 0, bs = 0;
        for (let i = 0; i < d.length; i += 4) { lum.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); rs += d[i]; gs += d[i + 1]; bs += d[i + 2]; }
        const n = lum.length;
        const mean = lum.reduce((a, b) => a + b, 0) / n;
        const sd = Math.sqrt(lum.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
        // كثافة الحواف: الهوية الحقيقية نصوص وخطوط كثيرة
        let edges = 0;
        const GX = 8, GY = 5;
        const blk = new Array(GX * GY).fill(0);
        for (let y = 0; y < sh - 1; y++) for (let x = 0; x < sw - 1; x++) {
          const i = y * sw + x;
          if (Math.abs(lum[i] - lum[i + 1]) + Math.abs(lum[i] - lum[i + sw]) > 40) {
            edges++;
            blk[Math.min(GY - 1, Math.floor((y / sh) * GY)) * GX + Math.min(GX - 1, Math.floor((x / sw) * GX))]++;
          }
        }
        const ed = edges / n;
        // الهوية الحقيقية: نصوص وتفاصيل موزّعة على مساحة البطاقة، لا خط أو نقاط معزولة
        const perBlock = n / (GX * GY);
        const coverage = blk.filter((c) => c / perBlock > 0.02).length / (GX * GY);
        const sat = (Math.max(rs, gs, bs) - Math.min(rs, gs, bs)) / n;
        if (sd < 18) reasons.push('الصورة شبه فارغة أو موحّدة اللون. لا تبدو هوية.');
        else if (ed < 0.035 || coverage < 0.4) reasons.push('لا تظهر في الصورة تفاصيل ونصوص كافية لهوية. أعد التصوير في إضاءة جيدة.');
        else if (ed > 0.4) reasons.push('الصورة مشوّشة أو غير واضحة.');
        stats = `sd=${sd.toFixed(0)} edge=${(ed * 100).toFixed(1)}% sat=${sat.toFixed(0)} cov=${(coverage * 100).toFixed(0)}%`;
      }
      const ok = reasons.length === 0;
      void stats;
      resolve({ ok, reasons, summary: `${w}×${h} بكسل · ${ok ? 'اجتازت الفحص الأولي' : 'لم تجتز الفحص'}` });
    };
    img.src = dataUrl;
  });
}
