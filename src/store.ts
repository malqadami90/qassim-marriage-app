import { useSyncExternalStore } from 'react';
import { makeSeed, emptyDraft } from './domain/seed';
import {
  MarriageForm,
  AppState, CONFIG, Coordination, Draft, Interest, Notification, Offer, User, Profile,
} from './domain/types';
import { DAY, canSendInterest, containsContactInfo, gatekeeper, toArDigits } from './domain/rules';
import { matchScore } from './domain/match';

const KEY = 'qmo.state.v2';
const SEED_VERSION = 1;

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      if (s.version === SEED_VERSION) return s;
    }
  } catch { /* ignore */ }
  return makeSeed();
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}
function emit() { listeners.forEach((l) => l()); }

export function getState() { return state; }
export function useStore<T>(sel: (s: AppState) => T): T {
  const st = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => state);
  return sel(st);
}

function update(mut: (s: AppState) => void) {
  const next = structuredClone(state);
  mut(next);
  state = next;
  persist();
  emit();
}

export const now = () => Date.now() + state.clockOffsetDays * DAY;
const uid = (s: AppState, p: string) => `${p}${++s.counters.id}`;

/* ---------- أدوات داخلية ---------- */
function log(s: AppState, userId: string, action: string, ref?: string) {
  const u = s.users.find((x) => x.id === userId);
  s.activity.unshift({ id: uid(s, 'a'), userId, userName: u?.fullName ?? '—', action, ref, at: now() });
}
function notify(s: AppState, userId: string | undefined, type: string, title: string, body: string, link?: string) {
  if (!userId) return;
  s.notifications.unshift({ id: uid(s, 'n'), userId, type, title, body, link, createdAt: now() });
}
function notifyOffice(s: AppState, officeId: string, type: string, title: string, body: string, link?: string) {
  const o = s.offices.find((x) => x.id === officeId);
  notify(s, o?.coordinatorId, type, title, body, link);
}

export type Result<T = unknown> = { ok: true; data?: T } | { ok: false; reason: string };
const fail = (reason: string): Result<never> => ({ ok: false, reason });

/* ---------- الجلسة ---------- */
export const session = {
  currentUser(): User | undefined { return state.users.find((u) => u.id === state.sessionUserId); },
  login(phone: string, password: string): Result<User> {
    const p = phone.replace(/\D/g, '').replace(/^966/, '').replace(/^0/, '');
    const u = state.users.find((x) => x.phone === p);
    if (!u || u.password !== password) return fail('رقم الجوال أو كلمة المرور غير صحيحة.');
    update((s) => { s.sessionUserId = u.id; log(s, u.id, 'تسجيل دخول'); });
    return { ok: true, data: u };
  },
  loginOtp(phone: string, code: string): Result<User> {
    const p = phone.replace(/\D/g, '').replace(/^966/, '').replace(/^0/, '');
    const u = state.users.find((x) => x.phone === p);
    if (!u) return fail('رقم الجوال غير مسجّل.');
    if (!/^\d{4}$/.test(code)) return fail('رمز التحقق من ٤ أرقام.');
    update((s) => { s.sessionUserId = u.id; log(s, u.id, 'تسجيل دخول برمز التحقق'); });
    return { ok: true, data: u };
  },
  switchTo(id: string) { update((s) => { s.sessionUserId = id; }); },
  logout() { update((s) => { s.sessionUserId = null; }); },
  reset() { localStorage.removeItem(KEY); state = makeSeed(); persist(); emit(); },
};

/* ---------- الوقت التجريبي ---------- */
export function advanceDays(n: number) {
  update((s) => { s.clockOffsetDays += n; });
  tick();
}

/** انتهاء مهلة الطلبات (BR-16) */
export function tick() {
  const t = now();
  const expired = state.interests.filter((i) => i.status === 'PENDING' && i.expiresAt <= t);
  if (!expired.length) return;
  update((s) => {
    for (const i of s.interests) {
      if (i.status === 'PENDING' && i.expiresAt <= t) {
        i.status = 'EXPIRED';
        i.decidedAt = i.expiresAt;
        notify(s, i.fromManId, 'interest', 'انتهت مهلة طلبك', 'مضت المهلة المحدّدة دون ردٍّ على طلبك. يمكنك استعراض عروض أخرى أو التواصل مع المنسقة.', `/interest/${i.id}`);
        notify(s, i.toWomanId, 'info', 'انتهت مهلة طلب اهتمام', `انتهت مهلة الطلب ${i.ref}.`, '/interests');
        log(s, 'system', 'انتهاء مهلة طلب اهتمام', i.ref);
      }
    }
  });
}

/* ---------- التسجيل ---------- */
export const registration = {
  setDraft(patch: Partial<Draft>) { update((s) => { s.draft = { ...s.draft, ...patch }; }); },
  resetDraft() { update((s) => { s.draft = emptyDraft(); }); },
  phoneTaken(phone: string) { return state.users.some((u) => u.phone === phone); },
  /** الدفع المحاكى ثم إنشاء الحساب بحالة «بانتظار المراجعة» */
  completePayment(existingUserId?: string): Result<User> {
    const d = state.draft;
    const price = d.packageId === 'women' ? 100 : 500;
    const days = d.packageId === 'women' ? 30 : 240;
    let created: User | undefined;
    update((s) => {
      const sub = `QAS-2026-${String(++s.counters.sub).padStart(3, '0')}`;
      const profile: Profile = {
        age: Number(d.age) || 30, marital: d.marital, nationality: d.nationality, tribe: d.tribe, education: d.education,
        job: d.job, housing: d.housing, bio: d.bio, wanted: d.wanted, preferredCities: d.preferredCities,
        country: d.country, height: d.height, weight: d.weight, skin: d.skin, beauty: d.beauty, tribeName: d.tribeName,
        acceptsPolygamy: d.acceptsPolygamy, hasChildren: d.hasChildren, childrenCount: d.childrenCount, mediatorId: d.mediatorId,
      };
      let u = existingUserId ? s.users.find((x) => x.id === existingUserId) : undefined;
      if (u) {
        u.status = 'pending_review'; u.payStatus = 'paid'; u.packageId = d.packageId; u.subscriptionNumber = sub;
        u.subscriptionExpiry = now() + days * DAY;
      } else {
        u = {
          id: uid(s, 'u_'), role: d.gender, phone: d.phone, password: d.password, fullName: d.fullName, city: d.city,
          status: 'pending_review', payStatus: 'paid', packageId: d.packageId, subscriptionNumber: sub,
          subscriptionExpiry: now() + days * DAY, createdAt: now(), profile,
        };
        s.users.push(u);
      }
      s.payments.push({ id: uid(s, 'p'), userId: u.id, packageId: d.packageId, amount: price, method: d.payMethod, at: now(), refunded: 0 });
      s.sessionUserId = u.id;
      log(s, u.id, `سداد اشتراك (${price} ريال) وإرسال طلب التسجيل`, sub);
      s.users.filter((x) => x.role === 'admin').forEach((a) => notify(s, a.id, 'admin', 'طلب تسجيل جديد', `${u!.fullName} بانتظار المراجعة.`, '/admin'));
      s.draft = emptyDraft();
      created = u;
    });
    return { ok: true, data: created };
  },
};

/* ---------- الإدارة ---------- */
export const admin = {
  approve(userId: string) {
    update((s) => {
      const u = s.users.find((x) => x.id === userId);
      if (!u) return;
      u.status = 'active';
      notify(s, u.id, 'info', 'تم اعتماد حسابك', 'راجع مكتب القصيم للزواج بياناتك واعتمد حسابك. يمكنك الآن استعراض المكاتب وإبداء الاهتمام.', '/home');
      log(s, state.sessionUserId || 'u_admin', 'اعتماد حساب', u.subscriptionNumber);
    });
  },
  reject(userId: string, reason: string): Result {
    if (!reason.trim()) return fail('سبب الرفض إلزامي.');
    update((s) => {
      const u = s.users.find((x) => x.id === userId);
      if (!u) return;
      u.status = 'rejected'; u.rejectReason = reason;
      notify(s, u.id, 'info', 'تعذّر اعتماد الحساب', reason);
      log(s, state.sessionUserId || 'u_admin', `رفض حساب: ${reason}`, u.subscriptionNumber);
    });
    return { ok: true };
  },
  /** BR-04: سبب الاسترداد إلزامي */
  refund(paymentId: string, amount: number, reason: string): Result {
    if (!reason.trim()) return fail('سبب الاسترداد إلزامي.');
    const p = state.payments.find((x) => x.id === paymentId);
    if (!p) return fail('العملية غير موجودة.');
    if (!(amount > 0)) return fail('أدخل مبلغًا صحيحًا.');
    if (p.refunded + amount > p.amount) return fail('المبلغ المسترد يتجاوز المبلغ المدفوع.');
    update((s) => {
      const pay = s.payments.find((x) => x.id === paymentId)!;
      pay.refunded += amount;
      s.refunds.unshift({ id: uid(s, 'r'), paymentId, amount, reason, by: state.sessionUserId || 'u_admin', at: now() });
      log(s, state.sessionUserId || 'u_admin', `استرداد ${amount} ريال: ${reason}`, paymentId);
    });
    return { ok: true };
  },
  closeReport(id: string) { update((s) => { const r = s.reports.find((x) => x.id === id); if (r) r.status = 'closed'; }); },
};

/* ---------- الإشعارات ---------- */
export const notifications = {
  markAllRead(userId: string) {
    update((s) => { s.notifications.filter((n) => n.userId === userId && !n.readAt).forEach((n) => (n.readAt = now())); });
  },
  markRead(id: string) { update((s) => { const n = s.notifications.find((x) => x.id === id); if (n) n.readAt = now(); }); },
};

/* ---------- المشاورة / التنسيق ---------- */
export const coordination = {
  /** طلب مشاورة المنسقة (FR-13: Gatekeeper) */
  requestConsult(offerId: number): Result<Coordination> {
    const u = session.currentUser();
    const g = gatekeeper(u);
    if (!g.ok) return g;
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer || offer.status !== 'active') return fail('هذا العرض غير متاح حاليًا.');
    if (u!.role === offer.gender) return fail('يمكنك طلب مشاورة عروض الطرف الآخر فقط.');
    const exist = state.coordinations.find((c) => c.initiatorId === u!.id && c.offerId === offerId && (c.status === 'requested' || c.status === 'active'));
    if (exist) return { ok: true, data: exist };
    const office = state.offices.find((o) => o.id === offer.officeId)!;
    let created!: Coordination;
    update((s) => {
      const prior = s.coordinations.filter((c) => c.offerId === offerId && c.status !== 'requested').length;
      created = {
        id: uid(s, 'co_'), source: 'consult', initiatorId: u!.id, offerId, otherUserId: offer.linkedUserId, coordinatorId: office.coordinatorId,
        officeId: office.id, stage: 0, status: 'requested', attempts: prior + 1, createdAt: now(), updatedAt: now(),
      };
      s.coordinations.push(created);
      notify(s, office.coordinatorId, 'consult', 'طلب مشاورة جديد', `طلب جديد بخصوص العرض رقم ${toArDigits(offerId)}.`, '/coordinator');
      log(s, u!.id, 'طلب مشاورة منسقة', `العرض ${offerId}`);
    });
    return { ok: true, data: created };
  },
  /** بدء التنسيق من المنسقة (تحسب في CoordinationLog) */
  start(coordId: string): Result {
    update((s) => {
      const c = s.coordinations.find((x) => x.id === coordId);
      if (!c) return;
      c.status = 'active'; c.stage = 1; c.updatedAt = now();
      bumpLog(s, c);
      notify(s, c.initiatorId, 'coord', 'بدأت المنسقة التنسيق', 'بدأت المنسقة التنسيق لطلبك، وستتواصل معك قريبًا.', '/coordination');
      notify(s, c.otherUserId, 'coord', 'بدأت المنسقة التنسيق', 'بدأت منسقتك التنسيق بخصوص عرضك.', '/coordination');
      log(s, state.sessionUserId || c.coordinatorId, 'بدء تنسيق', `العرض ${c.offerId}`);
    });
    return { ok: true };
  },
  advance(coordId: string): Result {
    update((s) => {
      const c = s.coordinations.find((x) => x.id === coordId);
      if (!c || c.status !== 'active') return;
      if (c.stage < 3) c.stage = (c.stage + 1) as 1 | 2 | 3;
      c.updatedAt = now();
      if (c.stage === 3) {
        c.status = 'married';
        const offer = s.offers.find((o) => o.id === c.offerId);
        if (offer) offer.status = 'married'; // FR-17: إخفاء فوري
        const u1 = s.users.find((u) => u.id === c.initiatorId);
        if (u1) { u1.status = 'married'; }
        const u2 = s.users.find((u) => u.id === c.otherUserId);
        if (u2) { u2.status = 'married'; }
        s.offers.filter((o) => o.linkedUserId && (o.linkedUserId === c.initiatorId || o.linkedUserId === c.otherUserId)).forEach((o) => (o.status = 'married'));
        const il = c.interestId ? s.interests.find((x) => x.id === c.interestId) : undefined;
        if (il) il.status = 'MARRIED';
        // FR-19 رسائل المباركة
        s.users.filter((u) => u.role === 'man' || u.role === 'woman').forEach((u) =>
          notify(s, u.id, 'blessing', 'مبارك', `بارك الله لهما وبارك عليهما: تم عقد القران للعرض رقم ${toArDigits(c.offerId)}.`));
        log(s, state.sessionUserId || c.coordinatorId, 'تسجيل عقد قران وأرشفة الملفات', `العرض ${c.offerId}`);
      } else {
        notify(s, c.initiatorId, 'coord', 'تقدّم في التنسيق', c.stage === 2 ? 'تمّت موافقة الطرفين على الرؤية الشرعية.' : 'تمت جلسة الوساطة.', '/coordination');
        notify(s, c.otherUserId, 'coord', 'تقدّم في التنسيق', c.stage === 2 ? 'تمّت موافقة الطرفين على الرؤية الشرعية.' : 'تمت جلسة الوساطة.', '/coordination');
      }
    });
    return { ok: true };
  },
  /** المنسقة تؤكد أن الفتاة وافقت موافقة نهائية → إشعار الرجل بقراءة الشروط وتعبئة النموذج */
  confirmWoman(coordId: string): Result {
    update((s) => {
      const c = s.coordinations.find((x) => x.id === coordId);
      if (!c || c.status !== 'active' || c.womanConfirmedAt) return;
      c.womanConfirmedAt = now(); c.updatedAt = now();
      notify(s, c.initiatorId, 'agreement', 'وافقت الفتاة موافقة نهائية',
        'تواصلت المنسقة مع الفتاة وأكدت موافقتها. اقرأ الشروط ووافق عليها، ثم عبّئ نموذج بيانات الزواج لتشاركه المنسقة معها.', `/agreement/${c.id}`);
      log(s, state.sessionUserId || c.coordinatorId, 'تأكيد موافقة الفتاة النهائية', `العرض ${c.offerId}`);
    });
    return { ok: true };
  },
  acceptTerms(coordId: string): Result {
    const u = session.currentUser();
    const c = state.coordinations.find((x) => x.id === coordId);
    if (!u || !c || c.initiatorId !== u.id) return fail('غير مصرّح.');
    if (!c.womanConfirmedAt) return fail('لم تتم الموافقة النهائية بعد.');
    update((s) => {
      const x = s.coordinations.find((y) => y.id === coordId)!;
      x.termsAcceptedAt = now(); x.updatedAt = now();
      log(s, u.id, 'الإقرار بالشروط والأحكام', `العرض ${x.offerId}`);
    });
    return { ok: true };
  },
  submitForm(coordId: string, form: MarriageForm): Result {
    const u = session.currentUser();
    const c = state.coordinations.find((x) => x.id === coordId);
    if (!u || !c || c.initiatorId !== u.id) return fail('غير مصرّح.');
    if (!c.termsAcceptedAt) return fail('يلزم الإقرار بالشروط أولًا.');
    const req: (keyof MarriageForm)[] = ['fullName', 'birthYear', 'address', 'job', 'age', 'marital', 'signature'];
    for (const k of req) if (!String(form[k] || '').trim()) return fail('أكمل الحقول المطلوبة (المؤشّرة بنجمة).');
    if (!form.idPhoto) return fail('أرفق صورة البطاقة.');
    update((s) => {
      const x = s.coordinations.find((y) => y.id === coordId)!;
      x.form = form; x.formSubmittedAt = now(); x.updatedAt = now();
      notify(s, x.coordinatorId, 'agreement', 'نموذج بيانات الزواج جاهز', `أكمل مقدّم الاهتمام الإقرار والنموذج للعرض ${toArDigits(x.offerId)}. شارك بياناته مع الفتاة.`, '/coordinator');
      log(s, u.id, 'تعبئة نموذج بيانات الزواج', `العرض ${x.offerId}`);
    });
    return { ok: true };
  },
  markShared(coordId: string): Result {
    update((s) => {
      const c = s.coordinations.find((x) => x.id === coordId);
      if (!c || !c.formSubmittedAt || c.dataSharedAt) return;
      c.dataSharedAt = now(); c.updatedAt = now();
      notify(s, c.initiatorId, 'agreement', 'شاركت المنسقة بياناتك مع الفتاة', 'تمت مشاركة بياناتك مع الفتاة. ستوافيك المنسقة بالخطوة التالية.', '/coordination');
      notify(s, c.otherUserId, 'agreement', 'وصلتك بيانات الراغب', 'شاركت منسقتك بيانات الراغب كاملة معك.', '/coordination');
      log(s, state.sessionUserId || c.coordinatorId, 'مشاركة بيانات الزواج مع الفتاة', `العرض ${c.offerId}`);
    });
    return { ok: true };
  },
  close(coordId: string, note: string) {
    update((s) => {
      const c = s.coordinations.find((x) => x.id === coordId);
      if (!c) return;
      c.status = 'closed'; c.note = note; c.updatedAt = now();
      if (c.interestId) { const i = s.interests.find((x) => x.id === c.interestId); if (i) { i.status = 'CLOSED'; i.closeNote = note; } }
      notify(s, c.initiatorId, 'coord', 'أُغلق الطلب', 'لم يتم النصيب في هذا الطلب. نسأل الله لك التوفيق.', '/coordination');
      notify(s, c.otherUserId, 'coord', 'أُغلق الطلب', 'أُغلق الطلب. بارك الله لك.', '/coordination');
      log(s, state.sessionUserId || c.coordinatorId, 'إغلاق تنسيق', `العرض ${c.offerId}`);
    });
  },
  /** BR-03 / BR-17 */
  duplicateWarning(offerId: number, coordinatorId: string) {
    const logs = state.coordLogs.filter((l) => l.offerId === offerId && l.coordinatorId !== coordinatorId);
    if (!logs.length) return null;
    const l = logs.sort((a, b) => b.lastAt - a.lastAt)[0];
    return { coordinatorName: l.coordinatorName, attempts: l.attempts };
  },
};

function bumpLog(s: AppState, c: Coordination) {
  const coord = s.users.find((u) => u.id === c.coordinatorId);
  let l = s.coordLogs.find((x) => x.offerId === c.offerId && x.coordinatorId === c.coordinatorId);
  if (!l) { l = { offerId: c.offerId, coordinatorId: c.coordinatorId, coordinatorName: coord?.fullName ?? '', attempts: 0, lastAt: now() }; s.coordLogs.push(l); }
  l.attempts += 1; l.lastAt = now();
}

/* ---------- إبداء الاهتمام ---------- */
export const interests = {
  send(offerId: number, message?: string): Result<Interest> {
    const man = session.currentUser();
    const offer = state.offers.find((o) => o.id === offerId);
    const msg = message?.trim() || undefined;
    const c = canSendInterest(state, man, offer, msg, now());
    if (!c.ok) return c;
    const office = state.offices.find((o) => o.id === offer!.officeId)!;
    let created!: Interest;
    update((s) => {
      created = {
        id: uid(s, 'i_'), ref: `INT-2026-0${++s.counters.interest}`, fromManId: man!.id, toOfferId: offerId, toWomanId: offer!.linkedUserId,
        coordinatorId: office.coordinatorId, officeId: office.id, message: msg, status: 'PENDING', createdAt: now(),
        expiresAt: now() + CONFIG.INTEREST_EXPIRY_DAYS * DAY, matchScore: matchScore(man, offer!),
      };
      s.interests.push(created);
      notify(s, offer!.linkedUserId, 'interest', 'وصلك طلب اهتمام جديد', 'وصلك طلب اهتمام جديد من أحد الإخوة المسجّلين لدينا. اطّلعي على بياناته، ولك الحرية الكاملة في الموافقة المبدئية أو الاعتذار.', `/interest/${created.id}`);
      log(s, man!.id, 'إرسال طلب اهتمام', created.ref);
    });
    return { ok: true, data: created };
  },
  withdraw(id: string): Result {
    const i = state.interests.find((x) => x.id === id);
    if (!i || i.status !== 'PENDING') return fail('لا يمكن سحب هذا الطلب.');
    update((s) => {
      const x = s.interests.find((y) => y.id === id)!;
      x.status = 'WITHDRAWN'; x.decidedAt = now();
      log(s, x.fromManId, 'سحب طلب اهتمام', x.ref);
    });
    return { ok: true };
  },
  /** BR-11 / BR-12: موافقة مبدئية وإحالة آلية للمنسقة */
  accept(id: string): Result {
    const i = state.interests.find((x) => x.id === id);
    if (!i || i.status !== 'PENDING') return fail('تم البتّ في هذا الطلب سابقًا.');
    update((s) => {
      const x = s.interests.find((y) => y.id === id)!;
      x.status = 'ACCEPTED'; x.decidedAt = now();
      x.status = 'HANDED_OVER'; x.handedOverAt = now();
      notify(s, x.fromManId, 'interest', 'بشراك! وافق الطرف الآخر مبدئيًا', `وافق الطرف الآخر مبدئيًا على طلبك، وأُحيل الطلب إلى المنسقة ${s.offices.find((o) => o.id === x.officeId)?.coordinatorName} لإكمال التنسيق. ستتواصل معك المنسقة قريبًا.`, `/interest/${x.id}`);
      notifyOffice(s, x.officeId, 'handover', 'طلب جديد بموافقة مبدئية', `الطلب ${x.ref} للعرض ${x.toOfferId} جاهز لإكمال التنسيق.`, '/coordinator');
      log(s, state.sessionUserId || 'system', 'موافقة مبدئية وإحالة للمنسقة', x.ref);
    });
    return { ok: true };
  },
  /** BR-11 / BR-13: اعتذار لطيف يعود للمرسل */
  decline(id: string, via: 'decline' | 'block' = 'decline'): Result {
    const i = state.interests.find((x) => x.id === id);
    if (!i || i.status !== 'PENDING') return fail('تم البتّ في هذا الطلب سابقًا.');
    update((s) => {
      const x = s.interests.find((y) => y.id === id)!;
      x.status = 'DECLINED'; x.decidedAt = now(); x.declineVia = via;
      if (via === 'block' && x.toWomanId) s.blocks.push({ womanId: x.toWomanId, manId: x.fromManId, at: now() });
      notify(s, x.fromManId, 'interest', 'ردّ على طلب اهتمامك', 'جزاك الله خيرًا على اهتمامك وحسن ظنّك. لم يُكتب التوفيق في هذا العرض، نسأل الله أن ييسّر لك من هو خير لك.', `/interest/${x.id}`);
      log(s, state.sessionUserId || 'system', via === 'block' ? 'اعتذار وحظر المرسل' : 'اعتذار عن طلب اهتمام', x.ref);
    });
    return { ok: true };
  },
  report(id: string, reason: string): Result {
    if (!reason.trim()) return fail('اكتب سبب البلاغ.');
    update((s) => {
      const x = s.interests.find((y) => y.id === id);
      if (!x) return;
      s.reports.unshift({ id: uid(s, 'rp'), interestId: id, reporterId: state.sessionUserId || '', reason, at: now(), status: 'open' });
      s.users.filter((u) => u.role === 'admin').forEach((a) => notify(s, a.id, 'admin', 'بلاغ جديد', `بلاغ عن الطلب ${x.ref}.`, '/admin'));
      log(s, state.sessionUserId || '', 'إبلاغ عن طلب اهتمام', x.ref);
    });
    return interests.decline(id, 'block');
  },
  /** بدء التنسيق من صندوق إحالات المنسقة */
  startHandover(id: string): Result {
    const i = state.interests.find((x) => x.id === id);
    if (!i || i.status !== 'HANDED_OVER') return fail('لا يمكن بدء التنسيق لهذا الطلب.');
    update((s) => {
      const x = s.interests.find((y) => y.id === id)!;
      x.status = 'IN_COORDINATION';
      const offer = s.offers.find((o) => o.id === x.toOfferId);
      const c: Coordination = {
        id: uid(s, 'co_'), source: 'interest', initiatorId: x.fromManId, offerId: x.toOfferId, otherUserId: offer?.linkedUserId, coordinatorId: x.coordinatorId,
        officeId: x.officeId, stage: 1, status: 'active', attempts: 1, interestId: x.id, createdAt: now(), updatedAt: now(),
      };
      s.coordinations.push(c);
      bumpLog(s, c);
      notify(s, x.fromManId, 'coord', 'بدأت المنسقة التنسيق', 'بدأت المنسقة التنسيق لطلبك، والتواصل كله عبرها.', '/coordination');
      notify(s, offer?.linkedUserId, 'coord', 'بدأت منسقتك التنسيق', 'بدأت منسقتك التنسيق بعد موافقتك المبدئية.', '/coordination');
      log(s, state.sessionUserId || x.coordinatorId, 'بدء تنسيق من طلب اهتمام', x.ref);
    });
    return { ok: true };
  },
  markRead(id: string) { update((s) => { const x = s.interests.find((y) => y.id === id); if (x) x.readByWoman = true; }); },
  /** وضع التجربة: محاكاة ردّ امرأة لا تملك حسابًا في النسخة التجريبية */
  simulateReply(id: string, accept: boolean) { return accept ? interests.accept(id) : interests.decline(id); },
};

/* ---------- العروض (المنسقة) ---------- */
export const offers = {
  add(o: Omit<Offer, 'id' | 'status' | 'createdAt'>): Result<Offer> {
    let created!: Offer;
    update((s) => {
      const max = Math.max(...s.offers.map((x) => x.id), 500);
      created = { ...o, id: max + 1, status: 'active', createdAt: now(), isNew: true };
      s.offers.push(created);
      log(s, state.sessionUserId || '', 'إضافة عرض', String(created.id));
    });
    return { ok: true, data: created };
  },
  update(id: number, patch: Partial<Offer>): Result {
    update((s) => {
      const o = s.offers.find((x) => x.id === id);
      if (!o) return;
      Object.assign(o, patch, { id: o.id, officeId: o.officeId, status: o.status });
      log(s, state.sessionUserId || '', 'تعديل بيانات عرض', String(id));
    });
    return { ok: true };
  },
  hide(id: number) { update((s) => { const o = s.offers.find((x) => x.id === id); if (o) o.status = 'hidden'; }); },
  show(id: number) { update((s) => { const o = s.offers.find((x) => x.id === id); if (o) o.status = 'active'; }); },
};

/* ---------- المحادثة الداخلية ---------- */
export const chat = {
  send(roomId: string, text: string): Result {
    const u = session.currentUser();
    if (!u || !text.trim()) return fail('اكتب رسالة.');
    if (containsContactInfo(text)) return fail('لا يمكن مشاركة أرقام أو حسابات تواصل داخل الدردشة.');
    update((s) => { s.chat.push({ id: uid(s, 'm'), roomId, fromId: u.id, fromName: u.role === 'coordinator' ? `${u.fullName} (منسقة)` : 'العضو', text: text.trim(), at: now() }); });
    return { ok: true };
  },
};

export type { Notification };
tick();
