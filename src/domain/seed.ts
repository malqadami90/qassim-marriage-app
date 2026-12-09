import { AppState, Banner, Draft, Offer, Office, User } from './types';

const DAY = 86400000;
const T0 = Date.now(); // زمن بذر البيانات التجريبية = وقت أول تشغيل

export const emptyDraft = (): Draft => ({
  gender: 'man', fullName: '', phone: '', password: '', city: 'بريدة', age: '', marital: '',
  nationality: 'سعودي', tribe: '', education: '', job: '', housing: '', bio: '',
  wanted: '', preferredCities: ['كل مدن القصيم'], country: 'السعودية', height: '', weight: '', skin: '', beauty: '', tribeName: '', acceptsPolygamy: '', hasChildren: 'لا', childrenCount: '', mediatorId: '', terms: false,
  packageId: 'regular', idNumber: '', idPhoto: '', idChecks: '', termsAcceptedAt: 0, payMethod: 'mada',
});

const offices: Office[] = [
  { id: 'o1', name: 'مكتب أم صالح للزواج', coordinatorId: 'c1', coordinatorName: 'أم صالح', city: 'بريدة', code: 'BRK-41', rating: 4.95, weddings: 182, clients: 48, initial: 'أ', visits: 1840, tickerOn: true },
  { id: 'o2', name: 'مكتب أبو فهد للزواج', coordinatorId: 'c2', coordinatorName: 'أبو فهد', city: 'عنيزة', code: 'UNZ-12', rating: 4.88, weddings: 117, clients: 30, initial: 'ع', visits: 1215, tickerOn: true },
  { id: 'o3', name: 'مكتب أم عبدالعزيز للزواج', coordinatorId: 'c3', coordinatorName: 'أم عبدالعزيز', city: 'الرس', code: 'RAS-07', rating: 4.9, weddings: 94, clients: 26, initial: 'ن', visits: 980, tickerOn: true },
  { id: 'o4', name: 'مكتب أم محمد للزواج', coordinatorId: 'c4', coordinatorName: 'أم محمد', city: 'البكيرية', code: 'BKR-22', rating: 4.82, weddings: 76, clients: 21, initial: 'م', visits: 760, tickerOn: true },
  { id: 'o5', name: 'مكتب أبو سلطان للزواج', coordinatorId: 'c5', coordinatorName: 'أبو سلطان', city: 'بريدة', code: 'BRK-58', rating: 4.79, weddings: 64, clients: 19, initial: 'س', visits: 640, tickerOn: true },
  { id: 'o6', name: 'مكتب أم خالد للزواج', coordinatorId: 'c6', coordinatorName: 'أم خالد', city: 'عنيزة', code: 'UNZ-31', rating: 4.85, weddings: 88, clients: 24, initial: 'خ', visits: 905, tickerOn: true },
  { id: 'o7', name: 'مكتب أبو ريان للزواج', coordinatorId: 'c7', coordinatorName: 'أبو ريان', city: 'الرس', code: 'RAS-19', rating: 4.76, weddings: 52, clients: 15, initial: 'ر', visits: 520, tickerOn: true },
  { id: 'o8', name: 'مكتب أم تركي للزواج', coordinatorId: 'c8', coordinatorName: 'أم تركي', city: 'بريدة', code: 'BRK-73', rating: 4.81, weddings: 58, clients: 17, initial: 'ت', visits: 588, tickerOn: true },
];

const mk = (p: Partial<User> & Pick<User, 'id' | 'role' | 'phone' | 'fullName' | 'city'>): User => ({
  password: '1234', status: 'active', payStatus: 'paid', createdAt: T0 - 60 * DAY, ...p,
});

const users: User[] = [
  mk({
    id: 'u_man', role: 'man', phone: '500000001', fullName: 'عبدالله الراشد', city: 'بريدة', packageId: 'regular',
    subscriptionNumber: 'QAS-2026-017', subscriptionExpiry: T0 + 200 * DAY, demo: true,
    profile: { age: 32, marital: 'غير متزوج', nationality: 'سعودي', tribe: 'قبيلي', education: 'دبلوم تقني', job: 'موظف قطاع خاص', housing: 'مسكن مستقل',
      bio: 'موظف بشركة ببريدة، محافظ على الصلاة وغير مدخن.', wanted: 'فتاة خلوقة من أسر القصيم الكريمة، عزباء أو مطلقة بدون أطفال، تقدر الحياة الأسرية.',
      preferredCities: ['كل مدن القصيم'] },
  }),
  mk({
    id: 'u_woman', role: 'woman', phone: '500000002', fullName: 'نورة العتيبي', city: 'بريدة', packageId: 'women',
    subscriptionNumber: 'QAS-2026-033', subscriptionExpiry: T0 + 180 * DAY, demo: true,
    profile: { age: 30, marital: 'مطلقة', nationality: 'سعودية', tribe: 'قبيلية', education: 'بكالوريوس', job: 'أخصائية بمستشفى', housing: 'مع الأسرة',
      bio: 'أخصائية بمستشفى حكومي بالقصيم، مطلقة بدون أطفال، تقيم مع أسرتها الكريمة.',
      wanted: 'قبيلي نهاية اسمه عائلة، مطلق أو غير متزوج ويفضل بدون أطفال، عمره بين 30-36، سليم ومحافظ على الصلاة ومستقر.',
      preferredCities: ['بريدة', 'عنيزة'] },
  }),
  mk({ id: 'c1', role: 'coordinator', phone: '500000003', fullName: 'أم صالح', city: 'بريدة', officeId: 'o1', demo: true, coordRating: { stars: 5, note: 'استجابة ممتازة وتعامل راقٍ مع العملاء. بارك الله فيك.', at: T0 - 10 * DAY } }),
  mk({ id: 'c2', role: 'coordinator', phone: '500000004', fullName: 'أبو فهد', city: 'عنيزة', officeId: 'o2', demo: true }),
  mk({ id: 'c3', role: 'coordinator', phone: '500000010', fullName: 'أم عبدالعزيز', city: 'الرس', officeId: 'o3' }),
  mk({ id: 'c4', role: 'coordinator', phone: '500000011', fullName: 'أم محمد', city: 'البكيرية', officeId: 'o4' }),
  mk({ id: 'c5', role: 'coordinator', phone: '500000012', fullName: 'أبو سلطان', city: 'بريدة', officeId: 'o5' }),
  mk({ id: 'c6', role: 'coordinator', phone: '500000013', fullName: 'أم خالد', city: 'عنيزة', officeId: 'o6' }),
  mk({ id: 'c7', role: 'coordinator', phone: '500000014', fullName: 'أبو ريان', city: 'الرس', officeId: 'o7' }),
  mk({ id: 'c8', role: 'coordinator', phone: '500000015', fullName: 'أم تركي', city: 'بريدة', officeId: 'o8' }),
  mk({
    id: 'u_basic', role: 'man', phone: '500000009', fullName: 'فيصل المطيري', city: 'بريدة', packageId: 'basic',
    subscriptionNumber: 'QAS-2026-044', subscriptionExpiry: T0 + 120 * DAY, demo: true,
    profile: { age: 31, marital: 'غير متزوج', nationality: 'سعودي', tribe: 'قبيلي', education: 'بكالوريوس', job: 'موظف حكومي', housing: 'شقة ملك',
      bio: 'موظف حكومي، محافظ على الصلاة، يبحث عن الاستقرار.', wanted: 'فتاة متدينة وهادئة من أسرة كريمة بمدينة بريدة.', preferredCities: ['بريدة'] },
  }),
  mk({ id: 'u_admin', role: 'admin', phone: '500000005', fullName: 'مكتب القصيم للزواج', city: 'بريدة', demo: true }),
  mk({
    id: 'u_man2', role: 'man', phone: '500000008', fullName: 'تركي القحطاني', city: 'عنيزة', packageId: 'regular',
    subscriptionNumber: 'QAS-2026-029', subscriptionExpiry: T0 + 150 * DAY,
    profile: { age: 34, marital: 'مطلق', nationality: 'سعودي', tribe: 'قبيلي', education: 'بكالوريوس', job: 'ضابط', housing: 'شقة ملك',
      bio: 'ضابط، مطلق بدون أطفال، محافظ على الصلاة، لديه شقة ملك.', wanted: 'امرأة متدينة وهادئة، مطلقة أو عزباء، من أسرة كريمة.', preferredCities: ['بريدة', 'عنيزة'] },
  }),
  mk({
    id: 'u_new', role: 'man', phone: '500000006', fullName: 'سلمان الحربي', city: 'عنيزة', status: 'draft', payStatus: 'unpaid', demo: true,
    profile: { age: 29, marital: 'غير متزوج', nationality: 'سعودي', tribe: 'قبيلي', education: 'بكالوريوس', job: 'مهندس', housing: 'مع الأسرة',
      bio: 'مهندس مدني، هادئ الطباع، يبحث عن الاستقرار.', wanted: 'فتاة متدينة من أسرة كريمة.', preferredCities: ['كل مدن القصيم'] },
  }),
  mk({
    id: 'u_pending', role: 'man', phone: '500000007', fullName: 'ماجد الدوسري', city: 'الرس', status: 'pending_review', payStatus: 'paid', packageId: 'regular',
    subscriptionNumber: 'QAS-2026-051', createdAt: T0 - 1 * DAY,
    profile: { age: 36, marital: 'مطلق', nationality: 'سعودي', tribe: 'قبيلي', education: 'ثانوي', job: 'موظف حكومي', housing: 'إيجار',
      bio: 'موظف حكومي، مطلق بدون أطفال.', wanted: 'امرأة متدينة وهادئة.', preferredCities: ['الرس', 'بريدة'] },
  }),
];

const banners = (): Banner[] => [
  { id: 'b1', title: 'ثقة منذ أكثر من ١٨ سنة', subtitle: 'وساطة موثوقة بروح الأسرة القصيمية وسرّية تامة', theme: 'green', active: true, createdAt: T0 - 30 * DAY },
  { id: 'b2', title: 'باقة التوافق الجديدة ٢٠٠ ريال', subtitle: 'تصلك الاقتراحات المناسبة أولًا بأول، وترقّى متى شئت', theme: 'gold', active: true, createdAt: T0 - 5 * DAY },
  { id: 'b3', title: 'خصوصيتك أولًا', subtitle: 'رقمك لا يظهر لأي عضو، والتنسيق كله عبر المنسقة', theme: 'rose', active: true, createdAt: T0 - 2 * DAY },
];

/* ---------- العروض ---------- */
type Raw = Omit<Offer, 'officeId' | 'status' | 'createdAt' | 'tags'> & { tags: string[] };
let seedN = 7;
const rnd = (n: number) => { seedN = (seedN * 9301 + 49297) % 233280; return seedN % n; };
const pick = <T,>(a: T[]): T => a[rnd(a.length)];

const wJobs = ['معلمة', 'طبيبة أسنان', 'موظفة حكومية', 'ممرضة', 'محاسبة', 'أخصائية اجتماعية', 'ربة منزل', 'معلمة قرآن'];
const mJobs = ['موظف حكومي', 'معلم', 'مهندس', 'ضابط', 'موظف قطاع خاص', 'طبيب', 'محاسب', 'أعمال حرة'];
const cities = ['بريدة', 'عنيزة', 'الرس', 'البكيرية', 'القصيم'];
const wMar = ['عزباء', 'مطلقة', 'أرملة'];
const mMar = ['غير متزوج', 'مطلق', 'متزوج', 'أرمل'];
const edu = ['بكالوريوس', 'دبلوم تقني', 'ثانوي', 'ماجستير'];
const housingW = ['مع أسرتها', 'مسكن مستقل'];
const housingM = ['مسكن مستقل', 'شقة ملك', 'مع الأسرة', 'إيجار'];

function genWoman(id: number, officeId: string): Offer {
  const marital = pick(wMar);
  const age = 22 + rnd(16);
  const city = pick(cities);
  const job = pick(wJobs);
  const kids = marital === 'عزباء' ? 'لم يسبق لها الزواج' : rnd(2) ? 'بدون أطفال' : 'لديها طفل';
  return {
    id, officeId, gender: 'woman', headline: `${pick(['قبيلية', 'غير قبيلية', 'قبيلية'])} ${pick(['تقبل تعدد', 'لا تقبل تعدد', 'محافظة'])} - ${city}`,
    age, marital, job, city, nationality: 'سعودية', tribe: 'قبيلية', education: pick(edu), housing: pick(housingW),
    bio: `${job}، ${marital}، ${kids}، خلوقة ومحافظة على الصلاة.`, wanted: 'رجل صاحب دين وخلق، مستقر وجاد في الزواج، من أسرة كريمة.',
    tags: [`${age} سنة`, marital, job, kids === 'بدون أطفال' ? 'بدون أطفال' : pick(housingW)], status: 'active', createdAt: T0 - rnd(40) * DAY, isNew: false,
  };
}
function genMan(id: number, officeId: string): Offer {
  const marital = pick(mMar);
  const age = 26 + rnd(20);
  const city = pick(cities);
  const job = pick(mJobs);
  const housing = pick(housingM);
  return {
    id, officeId, gender: 'man', headline: `${pick(['قبيلي', 'غير قبيلي', 'قبيلي'])} ${marital} - ${city}`,
    age, marital, job, city, nationality: 'سعودي', tribe: 'قبيلي', education: pick(edu), housing,
    bio: `${job}، ${marital}، محافظ على الصلاة، ${housing === 'شقة ملك' ? 'لديه شقة ملك' : 'سكنه ' + housing}.`,
    wanted: 'فتاة خلوقة من أسر كريمة، تقدّر الحياة الأسرية.', tags: [`${age} سنة`, marital, job, housing], status: 'active', createdAt: T0 - rnd(40) * DAY, isNew: false,
  };
}

const named: Offer[] = [
  { id: 223, officeId: 'o1', gender: 'woman', headline: 'قبيلية تقبل تعدد - بريدة', age: 32, marital: 'مطلقة', job: 'معلمة', city: 'بريدة', nationality: 'سعودية', tribe: 'قبيلية', education: 'بكالوريوس', housing: 'مع أسرتها',
    bio: 'معلمة، مطلقة، تقيم مع أسرتها الكريمة، ملتزمة وهادئة الطباع.', wanted: 'رجل صاحب دين وخلق، يقبل بمن لديها ظروف، مستقر وجاد.', tags: ['٣٢ سنة', 'مطلقة', 'معلمة', 'مع أسرتها'], isNew: true, status: 'active', createdAt: T0 - 1 * DAY, score: 91 },
  { id: 250, officeId: 'o1', gender: 'woman', headline: 'مطلقة قبيلية لا تقبل تعدد - القصيم', age: 30, marital: 'مطلقة', job: 'أخصائية بمستشفى', city: 'القصيم', nationality: 'سعودية', tribe: 'قبيلية', education: 'بكالوريوس', housing: 'مع الأسرة',
    bio: 'أخصائية بمستشفى حكومي بالقصيم، مطلقة بدون أطفال، تقيم مع أسرتها الكريمة.',
    wanted: 'قبيلي نهاية اسمه عائلة، مطلق أو غير متزوج ويفضل بدون أطفال، عمره بين 30-36، سليم ومحافظ على الصلاة ومستقر.',
    tags: ['٣٠ سنة', 'مطلقة', 'أخصائية بمستشفى', 'بدون أطفال'], status: 'active', createdAt: T0 - 3 * DAY, linkedUserId: 'u_woman', score: 96 },
  { id: 150, officeId: 'o1', gender: 'man', headline: 'قبيلي متزوج - الرس', age: 38, marital: 'متزوج', job: 'معلم', city: 'الرس', nationality: 'سعودي', tribe: 'قبيلي', education: 'بكالوريوس', housing: 'مسكن مستقل',
    bio: 'معلم، متزوج، لديه مسكن مستقل، يبحث عن زوجة ثانية تقدّر الحياة الأسرية.', wanted: 'امرأة صاحبة دين وخلق، تقبل التعدد.', tags: ['٣٨ سنة', 'متزوج', 'معلم', 'مسكن مستقل'], isNew: true, status: 'active', createdAt: T0 - 1 * DAY, score: 84 },
  { id: 151, officeId: 'o1', gender: 'man', headline: 'غير متزوج قبيلي - القصيم', age: 33, marital: 'غير متزوج', job: 'موظف', city: 'القصيم', nationality: 'سعودي', tribe: 'قبيلي', education: 'بكالوريوس', housing: 'شقة ملك',
    bio: 'موظف، غير متزوج، قبيلي، محافظ على الصلاة وغير مدخن، لديه شقة ملك مستقلة.', wanted: 'فتاة خلوقة من أسر القصيم الكريمة، عزباء أو مطلقة بدون أطفال، تقدر الحياة الأسرية.',
    tags: ['٣٣ سنة', 'غير متزوج', 'موظف', 'شقة ملك'], status: 'active', createdAt: T0 - 4 * DAY, score: 89 },
];

function buildOffers(): Offer[] {
  const all: Offer[] = [...named];
  const plan: Record<string, [number, number]> = { o1: [9, 12], o2: [6, 8], o3: [5, 6], o4: [4, 5], o5: [4, 5], o6: [5, 6], o7: [3, 4], o8: [4, 4] };
  let wid = 300;
  let mid = 400;
  for (const o of offices) {
    const [w, m] = plan[o.id];
    let haveW = all.filter((x) => x.officeId === o.id && x.gender === 'woman').length;
    let haveM = all.filter((x) => x.officeId === o.id && x.gender === 'man').length;
    while (haveW < w) { all.push(genWoman(wid++, o.id)); haveW++; }
    while (haveM < m) { all.push(genMan(mid++, o.id)); haveM++; }
  }
  return all;
}

export function makeSeed(): AppState {
  const offers = buildOffers();
  const extra: Record<number, Partial<Offer>> = {
    250: { displayName: 'نورة', height: '163', weight: '60', skin: 'بيضاء', beauty: '٨٠٪', country: 'السعودية', tribeName: 'العتيبي', acceptsPolygamy: 'لا', hasChildren: 'لا' },
    223: { displayName: 'ريم', height: '160', weight: '58', skin: 'حنطية', beauty: '٧٠٪', country: 'السعودية', tribeName: 'الدوسري', acceptsPolygamy: 'نعم', hasChildren: 'لا' },
    150: { displayName: 'سلطان', height: '175', weight: '80', skin: 'قمحية', country: 'السعودية', hasChildren: 'لا' },
    151: { displayName: 'فهد', height: '178', weight: '75', skin: 'بيضاء', country: 'السعودية', hasChildren: 'لا' },
  };
  offers.forEach((o) => { if (extra[o.id]) Object.assign(o, extra[o.id]); });
  const now = T0;
  const at = (d: number) => now - d * DAY;
  return {
    version: 2,
    users,
    offices,
    offers,
    interests: [
      // ١) طلب معلّق في وارد نورة (العرض ٢٥٠)
      { id: 'i_pend', ref: 'INT-2026-0409', fromManId: 'u_man2', toOfferId: 250, toWomanId: 'u_woman', coordinatorId: 'c1', officeId: 'o1', status: 'PENDING', createdAt: at(1), expiresAt: now + 6 * DAY, matchScore: 93, message: 'السلام عليكم، أرغب بالتعرف على حضرتك بالطريقة الشرعية عبر المنسقة.' },
      // ٢) موافقة مبدئية أُحيلت إلى المنسقة أم صالح
      { id: 'i_hand', ref: 'INT-2026-0402', fromManId: 'u_man2', toOfferId: 223, coordinatorId: 'c1', officeId: 'o1', status: 'HANDED_OVER', createdAt: at(4), expiresAt: at(-3), decidedAt: at(2), handedOverAt: at(2), matchScore: 88 },
      // ٣) مُعتذَر عنه — لعرض الرسالة اللطيفة
      { id: 'i_decl', ref: 'INT-2026-0398', fromManId: 'u_man', toOfferId: 223, coordinatorId: 'c1', officeId: 'o1', status: 'DECLINED', createdAt: at(12), expiresAt: at(5), decidedAt: at(10), matchScore: 91, message: 'جزاكم الله خيرًا، أرجو النظر في طلبي.' },
      // سجل سابق للمنسقة أم صالح (لحساب نسبة الاستجابة)
      { id: 'i_old1', ref: 'INT-2026-0301', fromManId: 'u_man2', toOfferId: 223, coordinatorId: 'c1', officeId: 'o1', status: 'CLOSED', createdAt: at(80), expiresAt: at(73), decidedAt: at(78), handedOverAt: at(78), matchScore: 84, closeNote: 'لم يتم النصيب' },
      { id: 'i_old2', ref: 'INT-2026-0302', fromManId: 'u_man2', toOfferId: 250, coordinatorId: 'c1', officeId: 'o1', status: 'CLOSED', createdAt: at(70), expiresAt: at(63), decidedAt: at(68), handedOverAt: at(68), matchScore: 88, closeNote: 'لم يتم النصيب' },
      { id: 'i_old3', ref: 'INT-2026-0303', fromManId: 'u_man', toOfferId: 301, coordinatorId: 'c1', officeId: 'o1', status: 'MARRIED', createdAt: at(120), expiresAt: at(113), decidedAt: at(118), handedOverAt: at(118), matchScore: 90 },
      // ٤) منتهي المهلة
      { id: 'i_exp', ref: 'INT-2026-0381', fromManId: 'u_man', toOfferId: 301, coordinatorId: 'c1', officeId: 'o1', status: 'EXPIRED', createdAt: at(45), expiresAt: at(38), decidedAt: at(38), matchScore: 80 },
    ],
    coordinations: [
      // رجل قيد التنسيق لدى منسق آخر (قفل ١٠ أيام) — يظهر للمنسقين الآخرين
      { id: 'co_seed1', source: 'interest', initiatorId: 'u_man2', offerId: offers.find((o) => o.officeId === 'o2' && o.gender === 'woman')!.id, coordinatorId: 'c2', officeId: 'o2',
        stage: 1, status: 'active', attempts: 1, createdAt: at(3), updatedAt: at(3), lockUntil: now + 7 * DAY },
    ],
    coordLogs: [{ offerId: 250, coordinatorId: 'c2', coordinatorName: 'أبو فهد', attempts: 2, lastAt: at(40) }],
    notifications: [
      { id: 'n1', userId: 'u_man', type: 'info', title: 'مرحبًا بك في مكتب القصيم للزواج', body: 'تم اعتماد حسابك. يمكنك الآن استعراض المكاتب وإبداء الاهتمام.', createdAt: at(30) },
      { id: 'n_sg1', userId: 'u_man', type: 'suggest', title: 'اقتراح مناسب لك', body: 'عرض رقم ٢٥٠ يتوافق مع مواصفاتك بنسبة ٩٦٪. اطّلع على التفاصيل وأبدِ اهتمامك إن رغبت.', link: '/offer/250', createdAt: at(2) },
      { id: 'n_sg2', userId: 'u_basic', type: 'suggest', title: 'اقتراح مناسب لك', body: 'يوجد عرض يتوافق مع مواصفاتك بنسبة ٩١٪. للاطلاع على التفاصيل وإبداء الاهتمام اشترك في الباقة الأعلى.', link: '/suggest/223', createdAt: at(1) },
      { id: 'n2', userId: 'u_woman', type: 'info', title: 'مرحبًا بك', body: 'تم اعتماد حسابك. ستصلك هنا طلبات الاهتمام ويمكنك الرد عليها براحتك.', createdAt: at(30) },
    ],
    activity: [],
    payments: [
      { id: 'p1', userId: 'u_man', packageId: 'regular', amount: 500, method: 'mada', at: at(60), refunded: 0 },
      { id: 'p2', userId: 'u_woman', packageId: 'women', amount: 100, method: 'mada', at: at(60), refunded: 0 },
      { id: 'p3', userId: 'u_pending', packageId: 'regular', amount: 500, method: 'mada', at: at(1), refunded: 0 },
      { id: 'p4', userId: 'u_man', packageId: 'regular', amount: 2500, method: 'card', at: at(200), refunded: 1250 },
    ],
    refunds: [{ id: 'r1', paymentId: 'p4', amount: 1250, reason: 'تعذّر إيجاد مواصفات مناسبة خلال المدة', by: 'u_admin', at: at(150) }],
    blocks: [],
    reports: [],
    chat: [],
    banners: banners(),
    restrictions: [],
    marriages: [
      { id: 'mr1', officeId: 'o1', at: at(1) }, { id: 'mr2', officeId: 'o2', at: at(3) }, { id: 'mr3', officeId: 'o1', at: at(6) },
      { id: 'mr4', officeId: 'o3', at: at(9) }, { id: 'mr5', officeId: 'o6', at: at(12) },
    ],
    visitLog: {},
    sessionUserId: null,
    clockOffsetDays: 0,
    counters: { interest: 412, sub: 52, coord: 1, id: 100 },
    draft: emptyDraft(),
  };
}

export const SEED_NOW = T0;
