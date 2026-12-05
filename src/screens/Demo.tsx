import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, session, advanceDays, now } from '../store';
import { Icon, Sheet, useConfirm, useToast, homeFor } from '../ui/kit';

export function DemoPanel() {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const { show } = useToast();
  const confirm = useConfirm();
  const users = useStore((s) => s.users.filter((u) => u.demo));
  const offset = useStore((s) => s.clockOffsetDays);
  const cur = useStore((s) => s.sessionUserId);
  const roleName = { man: 'رجل', woman: 'امرأة', coordinator: 'منسقة', admin: 'إدارة' } as any;
  return (
    <>
      <button className="fab-demo" aria-label="لوحة التجربة" onClick={() => setOpen(true)}
        style={{ position: 'absolute', bottom: 84, insetInlineEnd: 10, width: 38, height: 38, borderRadius: '50%', border: '1.5px solid var(--gold)', background: 'var(--cream)', color: 'var(--warn)', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,.2)' }}>
        <Icon n="tools" s={20} />
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} title="لوحة التجربة">
          <h2 className="h3" style={{ fontSize: 17 }}>لوحة التجربة</h2>
          <p className="muted">للتجريب فقط: بدّل المستخدم، قدّم الوقت، أو أعد البيانات الأصلية.</p>
          <p className="h3">تبديل المستخدم</p>
          <div className="chips">
            {users.map((u) => (
              <button key={u.id} className={`chip ${cur === u.id ? 'on' : ''}`}
                onClick={() => { session.switchTo(u.id); setOpen(false); nav(homeFor(u), { replace: true }); }}>
                {u.fullName} · {roleName[u.role]}
              </button>
            ))}
          </div>
          <p className="h3">الوقت التجريبي (+{offset} يوم)</p>
          <div className="hstack">
            <button className="btn3" onClick={() => { advanceDays(1); show('تقدّم الوقت يومًا'); }}>+١ يوم</button>
            <button className="btn3" onClick={() => { advanceDays(7); show('تقدّم الوقت ٧ أيام: الطلبات المعلّقة تنتهي مهلتها'); }}>+٧ أيام</button>
            <button className="btn3" onClick={() => { advanceDays(30); show('تقدّم الوقت ٣٠ يومًا'); }}>+٣٠ يوم</button>
          </div>
          <button className="btn2 gold" onClick={async () => { if (await confirm({ title: 'إعادة تعيين البيانات', body: 'ستعود جميع البيانات إلى الوضع الأصلي وتُحذف أي تغييرات أجريتها.', confirmLabel: 'إعادة التعيين', danger: true })) { session.reset(); setOpen(false); nav('/login', { replace: true }); } }}>إعادة تعيين البيانات</button>
          <button className="btn3" onClick={() => { session.logout(); setOpen(false); nav('/login', { replace: true }); }}>تسجيل الخروج</button>
        </Sheet>
      )}
    </>
  );
}
