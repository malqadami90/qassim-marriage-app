import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { Icon } from './kit';
import { toArDigits } from '../domain/rules';
import { Banner } from '../domain/types';

export function Stars({ value, onChange, size = 20 }: { value: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} من ٥`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" disabled={!onChange} className={i <= value ? 'on' : ''} aria-label={`${i}`} onClick={() => onChange?.(i)}><Icon n="star" s={size} /></button>
      ))}
    </span>
  );
}

const ago = (t: number, nowT: number) => { const d = Math.floor((nowT - t) / 86400000); return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : `قبل ${toArDigits(d)} أيام`; };

/** شريط متحرك لحالات الزواج المكتملة */
export function MarriageTicker({ officeId, all }: { officeId?: string; all?: boolean }) {
  const items = useStore((s) => s.marriages.filter((m) => (all ? !s.users.some((u) => u.role === 'coordinator' && u.officeId === m.officeId && u.status === 'suspended') : m.officeId === officeId)).slice(0, 6).map((m) => ({ m, office: s.offices.find((o) => o.id === m.officeId) })));
  const base = useStore((s) => s.marriages[0]?.at ?? 0);
  if (!items.length) return null;
  const nowT = Math.max(Date.now(), base);
  const line = items.map(({ m, office }) => `🎉 تمّ بحمد الله عقد قران جديد عبر ${office?.name ?? 'المكتب'} — ${ago(m.at, nowT)} · بارك الله لهما وبارك عليهما`).join('   ✦   ');
  return (
    <div className="ticker" role="marquee" aria-label="حالات زواج مكتملة">
      <div className="ticker-track"><span>{line}</span><span aria-hidden>{line}</span></div>
    </div>
  );
}

/** بنرات إعلانية متحركة تضيفها الإدارة */
export function BannerCarousel() {
  const banners = useStore((s) => s.banners.filter((b) => b.active));
  const [i, setI] = useState(0);
  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);
  if (!banners.length) return null;
  const cur = banners[i % banners.length];
  return (
    <div className="bncar" aria-roledescription="carousel" aria-label="إعلانات">
      <BannerCard b={cur} />
      {banners.length > 1 && <div className="dots">{banners.map((b, k) => <button key={b.id} aria-label={`إعلان ${k + 1}`} className={k === i % banners.length ? 'on' : ''} onClick={() => setI(k)} />)}</div>}
    </div>
  );
}
export function BannerCard({ b }: { b: Pick<Banner, 'title' | 'subtitle' | 'theme' | 'link'> }) {
  return (
    <div className={`bn ${b.theme}`} data-testid="banner">
      <i className="r1" /><i className="r2" />
      <b>{b.title}</b>
      <span>{b.subtitle}</span>
    </div>
  );
}
