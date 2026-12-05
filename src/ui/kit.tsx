import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { getState, session, useStore, now } from '../store';
import { toArDigits, daysLeft } from '../domain/rules';
import { Offer, User } from '../domain/types';

/* ---------- الأيقونات ---------- */
const P: Record<string, React.ReactNode> = {
  back: <path d="M5 12h14M13 6l6 6-6 6" />,
  home: (<><path d="M4 11l8-7 8 7v9H4z" /><path d="M10 20v-6h4v6" /></>),
  heart: <path d="M12 20.5s-8-4.7-8-10.6A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.5c0 5.9-8 10.6-8 10.6z" />,
  headset: (<><path d="M5 14v-2a7 7 0 0 1 14 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></>),
  card: (<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  bell: (<><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2H4.5z" /><path d="M10 21h4" /></>),
  search: (<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  lock: (<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  send: <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />,
  sparkle: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
  eye: (<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  eyeoff: (<><path d="M3 3l18 18" /><path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 7.6A17 17 0 0 0 2 12s4 6 10 6c1.4 0 2.7-.3 3.9-.8" /></>),
  play: <path d="M8 5l11 7-11 7z" fill="currentColor" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  shield: (<><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5L16 9.5" /></>),
  flag: (<><path d="M5 21V4" /><path d="M5 4h12l-2 4 2 4H5" /></>),
  ban: (<><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" />,
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
  chevron: <path d="M15 6l-6 6 6 6" />,
  chevdown: <path d="M6 9l6 6 6-6" />,
  warn: (<><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18h.01" /></>),
  logout: (<><path d="M14 4h5v16h-5" /><path d="M10 8l-4 4 4 4M6 12h10" /></>),
  list: (<><path d="M8 6h12M8 12h12M8 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>),
  wallet: (<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M16 12h3" /></>),
  tools: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>),
  archive: (<><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v10h14V9M10 13h4" /></>),
};
export function Icon({ n, s = 20, fill }: { n: string; s?: number; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {P[n]}
    </svg>
  );
}
export function Rings({ s = 40, color = '#e5c776' }: { s?: number; color?: string }) {
  return (
    <svg viewBox="0 0 48 32" width={s * 1.5} height={s} aria-hidden="true" fill="none" stroke={color} strokeWidth="3">
      <circle cx="18" cy="16" r="11" /><circle cx="30" cy="16" r="11" />
    </svg>
  );
}

/* ---------- Toast + Confirm ---------- */
type ConfirmOpts = { title: string; body?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean };
type UiCtx = { show: (m: string, err?: boolean) => void; confirm: (o: ConfirmOpts) => Promise<boolean> };
const TC = createContext<UiCtx>({ show: () => {}, confirm: async () => false });
export const useToast = () => useContext(TC);
export const useConfirm = () => useContext(TC).confirm;
const host = () => (document.querySelector('.app') as HTMLElement) || document.body;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<{ m: string; err?: boolean; k: number } | null>(null);
  const [dlg, setDlg] = useState<(ConfirmOpts & { done: (v: boolean) => void }) | null>(null);
  const timer = useRef<any>();
  const show = useCallback((m: string, err?: boolean) => {
    clearTimeout(timer.current);
    setT({ m, err, k: Date.now() });
    timer.current = setTimeout(() => setT(null), err ? 5200 : 3600);
  }, []);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((res) => setDlg({ ...o, done: res })), []);
  const close = (v: boolean) => { dlg?.done(v); setDlg(null); };
  return (
    <TC.Provider value={{ show, confirm }}>
      {children}
      {t && createPortal(
        <div key={t.k} className={`toast ${t.err ? 'err' : 'ok'}`} role={t.err ? 'alert' : 'status'} onClick={() => setT(null)}>
          <span className="ticon"><Icon n={t.err ? 'warn' : 'check'} s={18} /></span>
          <span className="ttext">{t.m}</span>
        </div>, host())}
      {dlg && createPortal(
        <div className="modal" onClick={() => close(false)}>
          <div className="dialog" role="alertdialog" aria-label={dlg.title} onClick={(e) => e.stopPropagation()}>
            <span className={`dicon ${dlg.danger ? 'danger' : ''}`}><Icon n={dlg.danger ? 'warn' : 'info'} s={26} /></span>
            <h3>{dlg.title}</h3>
            {dlg.body && <p>{dlg.body}</p>}
            <div className="dbtns">
              <button className="btn" onClick={() => close(true)}>{dlg.confirmLabel || 'تأكيد'}</button>
              <button className="btn3" onClick={() => close(false)}>{dlg.cancelLabel || 'إلغاء'}</button>
            </div>
          </div>
        </div>, host())}
    </TC.Provider>
  );
}

/* ---------- أعمدة ---------- */
export function TopBar({ title, sub, back, right }: { title: string; sub?: string; back?: string | boolean; right?: React.ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="topbar">
      {back && (
        <button className="iconbtn" aria-label="رجوع" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}>
          <Icon n="back" s={22} />
        </button>
      )}
      <div className="grow">
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function BottomNav() {
  const u = useStore((s) => s.users.find((x) => x.id === s.sessionUserId));
  const interests = useStore((s) => s.interests);
  const notifs = useStore((s) => s.notifications);
  if (!u) return null;
  let pending = 0;
  if (u.role === 'woman') pending = interests.filter((i) => i.toWomanId === u.id && i.status === 'PENDING').length;
  if (u.role === 'man') pending = interests.filter((i) => i.fromManId === u.id && ['ACCEPTED', 'HANDED_OVER', 'DECLINED', 'EXPIRED'].includes(i.status) && !i.readByWoman && now() - (i.decidedAt || 0) < 3 * 86400000).length;
  const items = [
    { to: '/home', label: 'المكاتب', icon: 'home' },
    { to: '/matches', label: 'التوافق', icon: 'heart' },
    { to: '/interests', label: 'الاهتمامات', icon: 'sparkle', cnt: pending },
    { to: '/coordination', label: 'الوساطة', icon: 'headset' },
    { to: '/account', label: 'حسابي', icon: 'user' },
  ];
  return (
    <nav className="bnav" aria-label="التنقل">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} className={({ isActive }) => (isActive ? 'on' : '')}>
          <Icon n={it.icon} s={20} />
          {it.label}
          {!!it.cnt && <span className="cnt">{toArDigits(it.cnt)}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

export function Screen({ children, nav = true }: { children: React.ReactNode; nav?: boolean }) {
  return (
    <>
      {children}
      {nav && <BottomNav />}
    </>
  );
}

export function Sheet({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title?: string }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {children}
      </div>
    </div>
  );
}

const LabelCtx = createContext('');
export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label className="label">{label}</label>
      <LabelCtx.Provider value={label}>{children}</LabelCtx.Provider>
      {error && <span className="errtext">{error}</span>}
    </div>
  );
}

export function Chips({ options, value, onChange, multi }: { options: string[]; value: string | string[]; onChange: (v: any) => void; multi?: boolean }) {
  const is = (o: string) => (multi ? (value as string[]).includes(o) : value === o);
  return (
    <div className="chips">
      {options.map((o) => (
        <button type="button" key={o} className={`chip ${is(o) ? 'on' : ''}`} aria-pressed={is(o)}
          onClick={() => {
            if (!multi) return onChange(o);
            const cur = value as string[];
            onChange(cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]);
          }}>
          {is(o) && <Icon n="check" s={14} />}{o}
        </button>
      ))}
    </div>
  );
}

export function Select({ value, onChange, options, placeholder = 'اختر', error, disabled }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string; error?: boolean; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const label = useContext(LabelCtx);
  return (
    <>
      <button type="button" className={`select ${value ? '' : 'empty'} ${error ? 'err' : ''}`} disabled={disabled} aria-haspopup="listbox" onClick={() => setOpen(true)}>
        <span className="sv">{value || placeholder}</span>
        <Icon n="chevdown" s={18} />
      </button>
      {open && createPortal(
        <div className="overlay" onClick={() => setOpen(false)}>
          <div className="sheet" role="listbox" aria-label={label || placeholder} onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <h2 className="h3" style={{ fontSize: 17, margin: '2px 0 4px' }}>{label || placeholder}</h2>
            <div className="optlist">
              {options.map((o) => (
                <button type="button" key={o} role="option" aria-selected={o === value} className={`opt ${o === value ? 'on' : ''}`} onClick={() => { onChange(o); setOpen(false); }}>
                  <span>{o}</span>{o === value && <Icon n="check" s={20} />}
                </button>
              ))}
            </div>
          </div>
        </div>, host())}
    </>
  );
}

export function PhoneInput({ value, onChange, placeholder = '5X XXX XXXX' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="phone">
      <span className="pre">+966</span>
      <input className="input" inputMode="numeric" autoComplete="tel" value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 9))} />
    </div>
  );
}

export function PasswordInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input className="input" type={show ? 'text' : 'password'} value={value} placeholder={placeholder} autoComplete="current-password" onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="eye" aria-label={show ? 'إخفاء' : 'إظهار'} onClick={() => setShow(!show)}><Icon n={show ? 'eyeoff' : 'eye'} /></button>
    </div>
  );
}

export function VideoButton({ label, time, dark = true }: { label: string; time: string; dark?: boolean }) {
  return (
    <Link to="/video" className="videobtn" style={dark ? undefined : { background: 'var(--cream)', color: 'var(--warn)' }}>
      <span className="play"><Icon n="play" s={14} /></span>
      <b>{label}</b>
      <span className="time">{time}</span>
    </Link>
  );
}

/* ---------- بطاقة عرض ---------- */
export function OfferCard({ o, onAsk, askLabel = 'اطلب العرض' }: { o: Offer; onAsk?: () => void; askLabel?: string }) {
  const women = o.gender === 'woman';
  return (
    <div className="card">
      <div className="row">
        <span className={`pill ${women ? 'women' : 'men'}`}>العرض {toArDigits(o.id)}</span>
        <b style={{ flex: 1, textAlign: 'start', fontSize: 14 }}>{o.displayName ? `${o.displayName} · ` : ''}{o.headline}</b>
        {o.isNew && <span className="pill gold">جديد</span>}
      </div>
      <div className="chips" style={{ gap: 6 }}>{o.tags.map((t, i) => <span className="tag" key={i}>{toArDigits(t)}</span>)}</div>
      <div className="hstack">
        {onAsk && <button className="btn-sm" style={{ flex: 1 }} onClick={onAsk}>{askLabel}</button>}
        <Link className="btn-sm sec" style={{ flex: 1 }} to={`/offer/${o.id}`}>التفاصيل</Link>
      </div>
    </div>
  );
}

/* ---------- حراسة الجلسة ---------- */
export function useUser(): User | undefined {
  return useStore((s) => s.users.find((x) => x.id === s.sessionUserId));
}
export function RequireAuth({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const u = useUser();
  const nav = useNavigate();
  useEffect(() => { if (!u) nav('/login', { replace: true }); }, [u]);
  if (!u) return null;
  if (roles && !roles.includes(u.role)) {
    return (
      <div className="pad"><div className="empty"><span className="ic"><Icon n="lock" s={28} /></span><b>هذه الصفحة غير متاحة لحسابك</b>
        <Link to="/home" className="btn" style={{ marginTop: 8 }}>العودة للرئيسية</Link></div></div>
    );
  }
  return <>{children}</>;
}

export function homeFor(u?: User): string {
  if (!u) return '/login';
  if (u.role === 'admin') return '/admin';
  if (u.role === 'coordinator') return '/coordinator';
  if (u.payStatus === 'unpaid') return '/register/4';
  if (u.status === 'pending_review') return '/pending';
  return '/home';
}

export function fmtDate(t: number) {
  return new Date(t).toLocaleDateString('ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
}
export function relDays(t: number) {
  const d = Math.floor((now() - t) / 86400000);
  if (d <= 0) return 'اليوم';
  if (d === 1) return 'أمس';
  return `قبل ${toArDigits(d)} يومًا`;
}
export { daysLeft, getState, session };
