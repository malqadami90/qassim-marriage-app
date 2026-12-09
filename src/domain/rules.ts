import { AppState, CONFIG, Interest, InterestCard, Offer, User, Profile, PackageId } from './types';

export const DAY = 86400000;

export const PACKAGES: Record<PackageId, { label: string; short: string; price: number; days: number; browse: boolean; durationLabel: string }> = {
  basic: { label: 'باقة التوافق', short: 'إشعارات التوافق فقط', price: 200, days: 240, browse: false, durationLabel: '٨ أشهر' },
  regular: { label: 'الباقة الأعلى', short: 'تصفّح كامل + إبداء الاهتمام + التنسيق', price: 500, days: 240, browse: true, durationLabel: '٨ أشهر' },
  women: { label: 'باقة النساء', short: 'استقبال الطلبات والتنسيق', price: 100, days: 30, browse: true, durationLabel: 'شهر واحد' },
};
export const canBrowse = (u?: User | null) => !!u && u.packageId !== 'basic';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function toLatinDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}
export function toArDigits(v: string | number): string {
  return String(v).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

/** BR-20: يكشف أرقام الجوال والمعرّفات والروابط في النص الحر */
export function containsContactInfo(text: string): boolean {
  if (!text) return false;
  const t = toLatinDigits(text).toLowerCase();
  const digitsOnly = t.replace(/[\s\-\.\(\)\+_]/g, '');
  if (/\d{7,}/.test(digitsOnly)) return true;
  if (/@\s?[a-z0-9_]{2,}/.test(t)) return true;
  if (/(https?:|www\.|\.com|\.net|\.sa\b)/.test(t)) return true;
  if (/(واتس|واتساب|whatsapp|سناب|snap|تيك\s?توك|tiktok|تلقرام|تليجرام|telegram|انستقرام|انستا|instagram|اتصل|كلمني)/.test(t)) return true;
  return false;
}

export function maskSub(sub?: string): string {
  if (!sub) return 'QAS-••••••';
  const last = sub.replace(/\D/g, '').slice(-2);
  return `QAS-••••${last}`;
}

export function isActive(u?: User | null): boolean {
  return !!u && u.status === 'active' && u.payStatus === 'paid';
}

export type Check = { ok: true } | { ok: false; reason: string };
const ok: Check = { ok: true };
const no = (reason: string): Check => ({ ok: false, reason });

/** BR-01 / BR-10: Gatekeeper */
export function gatekeeper(u?: User | null): Check {
  if (!u) return no('يلزم تسجيل الدخول أولًا.');
  if (u.payStatus !== 'paid') return no('يجب إتمام سداد رسوم الاشتراك أولًا.');
  if (u.status === 'suspended') return no('حسابك مقيّد حاليًا. للاستفسار تواصل مع إدارة مكتب القصيم للزواج.');
  if (u.status === 'pending_review') return no('حسابك بانتظار مراجعة مكتب القصيم للزواج، وسيُفتح لك هذا الإجراء بعد الاعتماد.');
  if (u.status !== 'active') return no('حسابك غير مفعّل حاليًا.');
  return ok;
}

export function canSendInterest(s: AppState, man: User | undefined, offer: Offer | undefined, message: string | undefined, now: number): Check {
  if (!man || man.role !== 'man') return no('إبداء الاهتمام متاح للرجال المسجّلين فقط.');
  const g = gatekeeper(man);
  if (!g.ok) return g;
  if (man.packageId === 'basic') return no('إبداء الاهتمام يتطلب الاشتراك في الباقة الأعلى (٥٠٠ ريال).');
  if (!offer || offer.gender !== 'woman' || offer.status !== 'active') return no('هذا العرض غير متاح حاليًا.');
  if (s.blocks.some((b) => b.manId === man.id && b.womanId === offer.linkedUserId)) return no('لا يمكن إرسال الطلب لهذا العرض حاليًا.');
  const mine = s.interests.filter((i) => i.fromManId === man.id);
  if (mine.some((i) => i.toOfferId === offer.id && i.status === 'PENDING')) return no('لديك طلب معلّق لهذا العرض بالفعل.');
  const last = mine
    .filter((i) => i.toOfferId === offer.id && (i.status === 'DECLINED' || i.status === 'EXPIRED'))
    .sort((a, b) => (b.decidedAt || b.createdAt) - (a.decidedAt || a.createdAt))[0];
  if (last) {
    const until = (last.decidedAt || last.createdAt) + CONFIG.INTEREST_COOLDOWN_DAYS * DAY;
    if (now < until) {
      const days = Math.ceil((until - now) / DAY);
      return no(`يمكنك إعادة إرسال طلب لهذا العرض بعد ${toArDigits(days)} يومًا.`);
    }
  }
  const pending = mine.filter((i) => i.status === 'PENDING').length;
  if (pending >= CONFIG.MAX_PENDING_PER_MAN)
    return no(`لديك ${toArDigits(pending)} طلبات معلّقة حاليًا، وهو الحد الأقصى. انتظر الرد أو اسحب أحدها.`);
  const week = mine.filter((i) => now - i.createdAt < 7 * DAY).length;
  if (week >= CONFIG.MAX_PER_WEEK) return no('وصلت للحد الأسبوعي من طلبات الاهتمام، يمكنك المحاولة لاحقًا.');
  if (message) {
    if (message.length > CONFIG.MESSAGE_MAX_CHARS) return no('الرسالة أطول من الحد المسموح (٢٠٠ حرف).');
    if (containsContactInfo(message)) return no('لا يمكن إرفاق أرقام أو حسابات أو روابط تواصل في الرسالة. التنسيق يتم عبر المنسقة فقط.');
  }
  return ok;
}

/** إسقاط (Projection): بطاقة الاهتمام لا تحتوي أي حقل جوال أو اسم أصلًا */
export function buildInterestCard(s: AppState, i: Interest): InterestCard {
  const man = s.users.find((u) => u.id === i.fromManId);
  const p: Profile = man?.profile as Profile;
  const office = s.offices.find((o) => o.id === i.officeId);
  return {
    ref: i.ref,
    maskedSub: maskSub(man?.subscriptionNumber),
    age: p?.age ?? 0,
    city: man?.city ?? '',
    nationality: p?.nationality ?? '',
    tribe: p?.tribe ?? '',
    marital: p?.marital ?? '',
    education: p?.education ?? '',
    job: p?.job ?? '',
    housing: p?.housing ?? '',
    bio: p?.bio ?? '',
    wanted: p?.wanted ?? '',
    message: i.message,
    score: i.matchScore,
    officeName: office?.name ?? '',
    coordinatorName: office?.coordinatorName ?? '',
  };
}

export function daysLeft(i: Interest, now: number): number {
  return Math.max(0, Math.ceil((i.expiresAt - now) / DAY));
}

export const STATUS_LABEL_MAN: Record<string, string> = {
  PENDING: 'بانتظار ردّ الطرف الآخر',
  ACCEPTED: 'موافقة مبدئية',
  HANDED_OVER: 'موافقة مبدئية · أُحيل للمنسقة',
  IN_COORDINATION: 'قيد التنسيق',
  DECLINED: 'لم يُكتب التوفيق',
  EXPIRED: 'انتهت المهلة',
  WITHDRAWN: 'تم سحب الطلب',
  CLOSED: 'أُغلق الطلب',
  MARRIED: 'تم الزواج · مبارك',
};

export const STATUS_LABEL_WOMAN: Record<string, string> = {
  PENDING: 'بانتظار ردّك',
  ACCEPTED: 'وافقتِ مبدئيًا',
  HANDED_OVER: 'أُحيل لمنسقتك',
  IN_COORDINATION: 'قيد التنسيق',
  DECLINED: 'اعتذرتِ',
  EXPIRED: 'انتهت المهلة',
  WITHDRAWN: 'سحب المرسل طلبه',
  CLOSED: 'أُغلق الطلب',
  MARRIED: 'تم الزواج · مبارك',
};

/** نسبة استجابة المنسقة: الطلبات التي بدأت فيها التنسيق من إجمالي ما أُحيل إليها */
export function responseRate(st: AppState, coordinatorId: string): { total: number; responded: number; pct: number | null } {
  const ints = st.interests.filter((i) => i.coordinatorId === coordinatorId && ['HANDED_OVER', 'IN_COORDINATION', 'MARRIED', 'CLOSED'].includes(i.status));
  const cons = st.coordinations.filter((c) => c.coordinatorId === coordinatorId && c.source === 'consult');
  const total = ints.length + cons.length;
  const responded = ints.filter((i) => i.status !== 'HANDED_OVER').length + cons.filter((c) => c.status !== 'requested').length;
  return { total, responded, pct: total ? Math.round((responded / total) * 100) : null };
}
