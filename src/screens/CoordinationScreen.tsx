import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { toArDigits } from '../domain/rules';
import { Icon, Screen, TopBar, useUser, relDays } from '../ui/kit';

const STAGES = ['استلام الطلب', 'جلسة الوساطة', 'موافقة الطرفين على الرؤية الشرعية', 'عقد القران'];

export function Coordination() {
  const u = useUser()!;
  const list = useStore((s) => s.coordinations.filter((c) => c.initiatorId === u.id || c.otherUserId === u.id).sort((a, b) => b.updatedAt - a.updatedAt));
  const offers = useStore((s) => s.offers);
  const offices = useStore((s) => s.offices);
  return (
    <Screen>
      <TopBar title="الوساطة والتنسيق" sub="تابع مراحل طلبك" />
      <div className="scroll"><div className="pad">
        {list.map((c) => {
          const offer = offers.find((o) => o.id === c.offerId);
          const office = offices.find((o) => o.id === c.officeId);
          const married = c.status === 'married';
          return (
            <div key={c.id} className={`card ${married ? 'gold' : ''}`}>
              <div className="row"><b>العرض {toArDigits(c.offerId)} · {office?.coordinatorName}</b>
                <span className={`pill ${married ? 'gold' : c.status === 'closed' ? 'soft' : 'green'}`}>{married ? 'مبارك' : c.status === 'closed' ? 'مغلق' : c.status === 'requested' ? 'بانتظار المنسقة' : 'قيد التنسيق'}</span></div>
              <div className="muted">{offer?.headline} · {relDays(c.createdAt)}{c.source === 'interest' ? ' · من طلب اهتمام' : ''}</div>
              {married && <p className="p" style={{ fontSize: 15 }}>مبارك! بارك الله لكما وبارك عليكما وجمع بينكما في خير.</p>}
              {c.status !== 'closed' && STAGES.map((t, i) => {
                const done = married || c.stage > i || (c.stage === i && c.status !== 'requested' && i === 0);
                const cur = !married && c.stage === i && c.status !== 'requested' && i > 0;
                const first = c.status === 'requested' && i === 0;
                return (
                  <div className="tl" key={i}>
                    <span className={`dot ${done ? '' : cur || first ? 'wait' : 'off'}`}>{done ? <Icon n="check" s={14} /> : toArDigits(i + 1)}</span>
                    <span className="p" style={{ fontWeight: cur || first ? 700 : 400 }}>{t}</span>
                  </div>);
              })}
              {c.status === 'active' && c.stage >= 1 && (<>
                <div className="divider" />
                {([
                  ['موافقة الفتاة النهائية', c.womanConfirmedAt],
                  ['إقرارك بالشروط والأحكام', c.termsAcceptedAt],
                  ['تعبئة نموذج بيانات الزواج', c.formSubmittedAt],
                  ['مشاركة بياناتك مع الفتاة', c.dataSharedAt],
                ] as [string, number | undefined][]).map(([t, v], i) => (
                  <div className="tl" key={i}><span className={`dot ${v ? '' : 'off'}`}>{v ? <Icon n="check" s={14} /> : toArDigits(i + 1)}</span><span className="p">{t}</span></div>))}
                {c.womanConfirmedAt && !c.formSubmittedAt && c.initiatorId === u.id && (
                  <Link to={`/agreement/${c.id}`} className="btn"><Icon n="shield" /> {c.termsAcceptedAt ? 'أكمل نموذج بيانات الزواج' : 'اقرأ الشروط وأقرّ بها'}</Link>)}
              </>)}
              {c.status === 'closed' && <p className="p">أُغلق الطلب. نسأل الله لك التوفيق فيما هو خير.</p>}
              {c.status !== 'closed' && !married && <Link to={`/chat/${c.id}`} className="btn3"><Icon n="chat" s={16} />&nbsp;مراسلة المنسقة</Link>}
            </div>
          );
        })}
        {!list.length && (
          <div className="empty"><span className="ic"><Icon n="headset" s={28} /></span><b>لا توجد طلبات تنسيق بعد</b>
            <p className="p">أبدِ اهتمامك بعرض يناسبك، وبعد الموافقة المبدئية من الطرف الآخر ينتقل طلبك إلى المنسقة تلقائيًا ويصلك إشعار.</p>
            <Link to="/home" className="btn" style={{ width: 'auto', padding: '0 24px' }}>تصفّح العروض</Link></div>
        )}
      </div></div>
    </Screen>
  );
}
