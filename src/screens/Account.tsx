import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore, session, notifications, chat, now } from '../store';
import { toArDigits } from '../domain/rules';
import { Icon, Screen, TopBar, useToast, useUser, relDays, fmtDate, homeFor } from '../ui/kit';

export function Notifications() {
  const u = useUser()!;
  const nav = useNavigate();
  const list = useStore((s) => s.notifications.filter((n) => n.userId === u.id).sort((a, b) => b.createdAt - a.createdAt));
  const back = u.role === 'coordinator' ? '/coordinator' : u.role === 'admin' ? '/admin' : '/home';
  return (
    <>
      <TopBar title="الإشعارات" back={back} right={<button className="btn-sm sec" onClick={() => notifications.markAllRead(u.id)}>قراءة الكل</button>} />
      <div className="scroll"><div className="pad">
        {list.map((n) => (
          <button key={n.id} className={`card ${n.readAt ? '' : 'unread'}`} style={{ textAlign: 'start', cursor: 'pointer' }}
            onClick={() => { notifications.markRead(n.id); if (n.link) nav(n.link); }}>
            <div className="row"><b>{n.title}</b><span className="muted">{relDays(n.createdAt)}</span></div>
            <p className="p">{n.body}</p>
          </button>
        ))}
        {!list.length && <div className="empty"><span className="ic"><Icon n="bell" s={28} /></span><b>لا توجد إشعارات</b></div>}
      </div></div>
    </>
  );
}

export function Account() {
  const u = useUser()!;
  const nav = useNavigate();
  const p = u.profile!;
  const women = u.role === 'woman';
  return (
    <Screen>
      <TopBar title="حسابي" sub={u.subscriptionNumber} />
      <div className="scroll"><div className="pad">
        <div className="card gold">
          <div className="hstack"><span className={`pill ${women ? 'women' : 'men'}`}>{women ? 'امرأة' : 'رجل'}</span><b>{u.fullName}</b></div>
          <div className="row"><span>الجوال</span><b dir="ltr">+966 ••• ••• {u.phone.slice(-2)}</b></div>
          <div className="row"><span>المدينة</span><b>{u.city}</b></div>
          <div className="row"><span>الباقة</span><b>{u.packageId === 'women' ? 'باقة النساء' : 'الباقة العادية'}</b></div>
          {u.subscriptionExpiry && <div className="row"><span>ينتهي الاشتراك</span><b>{fmtDate(u.subscriptionExpiry)}</b></div>}
          <div className="row"><span>الحالة</span><b>{u.status === 'active' ? 'نشط' : u.status === 'married' ? 'تم الزواج — مبارك' : u.status}</b></div>
        </div>
        <div className="card"><p className="h3">بياناتي</p>
          <div className="row"><span>العمر</span><b>{toArDigits(p.age)}</b></div>
          <div className="row"><span>الحالة</span><b>{p.marital}</b></div>
          <div className="row"><span>المهنة</span><b>{p.job}</b></div>
          <p className="p">{p.bio}</p></div>
        <div className="banner info"><Icon n="shield" s={18} />رقمك ورقم وليّ أمرك لا يظهران لأي عضو، ولا يراهما إلا المكتب.</div>
        <Link to="/notifications" className="btn2"><Icon n="bell" s={18} /> الإشعارات</Link>
        <button className="btn3" onClick={() => { session.logout(); nav('/login', { replace: true }); }}><Icon n="logout" s={16} />&nbsp;تسجيل الخروج</button>
      </div></div>
    </Screen>
  );
}

export function ChatScreen() {
  const { room } = useParams();
  const u = useUser()!;
  const { show } = useToast();
  const [t, setT] = useState('');
  const msgs = useStore((s) => s.chat.filter((m) => m.roomId === room).sort((a, b) => a.at - b.at));
  const back = u.role === 'coordinator' ? '/coordinator' : '/coordination';
  const send = () => {
    const r = chat.send(room!, t);
    if (!r.ok) return show(r.reason, true);
    setT('');
  };
  return (
    <>
      <TopBar title="مراسلة المنسقة" sub="لا تشارك أرقامًا أو حسابات" back={back} />
      <div className="scroll"><div className="pad" style={{ minHeight: '100%' }}>
        {msgs.map((m) => <div key={m.id} className={`msg ${m.fromId === u.id ? 'me' : 'them'}`}>{m.text}<div className="muted" style={{ color: 'inherit', opacity: .7 }}>{m.fromId === u.id ? 'أنت' : m.fromName}</div></div>)}
        {!msgs.length && <div className="empty"><b>ابدأ المحادثة</b><p className="p">الرسائل داخل التطبيق فقط، ولا تُعرض الأرقام.</p></div>}
      </div></div>
      <div className="fixedbar"><div className="hstack">
        <input className="input" value={t} onChange={(e) => setT(e.target.value)} placeholder="اكتب رسالة" onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="btn-sm" style={{ minHeight: 52 }} aria-label="إرسال" onClick={send}><Icon n="send" /></button>
      </div></div>
    </>
  );
}
