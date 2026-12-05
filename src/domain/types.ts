export type Role = 'admin' | 'coordinator' | 'man' | 'woman';
export type Gender = 'man' | 'woman';
export type AccountStatus = 'draft' | 'pending_review' | 'active' | 'rejected' | 'suspended' | 'married';
export type PayStatus = 'unpaid' | 'paid';
export type Marital = 'أعزب' | 'مطلق' | 'أرمل' | 'متزوج' | 'مطلقة' | 'أرملة';

export interface User {
  id: string;
  role: Role;
  phone: string; // لا يُعرض لأي عضو أبدًا
  password: string;
  fullName: string;
  city: string;
  status: AccountStatus;
  payStatus: PayStatus;
  packageId?: 'regular' | 'women';
  subscriptionNumber?: string;
  subscriptionExpiry?: number;
  createdAt: number;
  officeId?: string; // للمنسقة
  demo?: boolean;
  rejectReason?: string;
  profile?: Profile;
}

export interface Profile {
  age: number;
  marital: string;
  nationality: string;
  tribe: string;
  education: string;
  job: string;
  housing: string;
  bio: string;
  wanted: string;
  preferredCities: string[];
  country?: string; workNature?: string; height?: string; weight?: string; skin?: string; beauty?: string;
  tribeName?: string; acceptsPolygamy?: string; hasChildren?: string; childrenCount?: string; mediatorId?: string;
}

export interface Office {
  id: string;
  name: string;
  coordinatorId: string;
  coordinatorName: string;
  city: string;
  code: string;
  rating: number;
  weddings: number;
  clients: number;
  initial: string;
}

export interface Offer {
  id: number;
  officeId: string;
  gender: Gender; // جنس صاحب العرض
  headline: string;
  age: number;
  marital: string;
  job: string;
  city: string;
  nationality: string;
  tribe: string;
  education: string;
  housing: string;
  bio: string;
  wanted: string;
  tags: string[];
  isNew?: boolean;
  linkedUserId?: string;
  displayName?: string;
  country?: string; height?: string; weight?: string; skin?: string; beauty?: string; tribeName?: string;
  acceptsPolygamy?: string; hasChildren?: string; childrenCount?: string;
  score?: number;
  status: 'active' | 'hidden' | 'married';
  createdAt: number;
}

export type InterestStatus =
  | 'PENDING' | 'ACCEPTED' | 'HANDED_OVER' | 'IN_COORDINATION'
  | 'DECLINED' | 'EXPIRED' | 'WITHDRAWN' | 'CLOSED' | 'MARRIED';

export interface Interest {
  id: string;
  ref: string;
  fromManId: string;
  toOfferId: number;
  toWomanId?: string;
  coordinatorId: string;
  officeId: string;
  message?: string;
  status: InterestStatus;
  createdAt: number;
  expiresAt: number;
  decidedAt?: number;
  handedOverAt?: number;
  matchScore: number;
  closeNote?: string;
  readByWoman?: boolean;
  declineVia?: 'decline' | 'block';
}

export interface Coordination {
  id: string;
  source: 'consult' | 'interest';
  initiatorId: string; // العضو الذي بدأ
  offerId: number;
  otherUserId?: string; // صاحب العرض إن كان له حساب
  coordinatorId: string;
  officeId: string;
  stage: 0 | 1 | 2 | 3; // 0 طلب، 1 جلسة وساطة، 2 موافقة الطرفين، 3 عقد القران
  status: 'requested' | 'active' | 'married' | 'closed';
  attempts: number;
  interestId?: string;
  createdAt: number;
  updatedAt: number;
  note?: string;
  womanConfirmedAt?: number;   // موافقة الفتاة النهائية (تؤكدها المنسقة بعد التواصل معها)
  termsAcceptedAt?: number;    // إقرار الرجل بالشروط
  formSubmittedAt?: number;    // تعبئة نموذج بيانات الزواج
  dataSharedAt?: number;       // مشاركة البيانات مع الفتاة
  form?: MarriageForm;
}

export interface MarriageForm {
  fullName: string; birthYear: string; address: string; job: string; tribe: string; clan: string;
  age: string; height: string; weight: string; skin: string; smoking: string; marital: string; children: string;
  education: string; income: string; health: string; healthNote: string;
  wAgeFrom: string; wAgeTo: string; wSkin: string; wHeight: string; wWeight: string; wDivorcedWithKids: string;
  wNationality: string; wWorks: string; wCity: string; wTribal: string; wLegalView: string; wWantsKids: string;
  housing: string; wEducation: string; signature: string; idPhoto?: string;
}

export interface CoordLog {
  offerId: number;
  coordinatorId: string;
  coordinatorName: string;
  attempts: number;
  lastAt: number;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  createdAt: number;
  readAt?: number;
}

export interface ActivityEntry {
  id: string;
  userId: string;
  userName: string;
  action: string;
  ref?: string;
  at: number;
}

export interface Payment {
  id: string;
  userId: string;
  packageId: string;
  amount: number;
  method: string;
  at: number;
  refunded: number;
}

export interface Refund {
  id: string;
  paymentId: string;
  amount: number;
  reason: string;
  by: string;
  at: number;
}

export interface Block { womanId: string; manId: string; at: number }
export interface Report { id: string; interestId: string; reporterId: string; reason: string; at: number; status: 'open' | 'closed' }
export interface ChatMsg { id: string; roomId: string; fromId: string; fromName: string; text: string; at: number }

export interface Draft {
  gender: Gender;
  fullName: string;
  phone: string;
  password: string;
  city: string;
  age: string;
  marital: string;
  nationality: string;
  tribe: string;
  education: string;
  job: string;
  housing: string;
  bio: string;
  wanted: string;
  preferredCities: string[];
  country: string; height: string; weight: string; skin: string; beauty: string; tribeName: string;
  acceptsPolygamy: string; hasChildren: string; childrenCount: string; mediatorId: string;
  terms: boolean;
  packageId: 'regular' | 'women';
  payMethod: 'mada' | 'applepay' | 'card';
}

export interface AppState {
  version: number;
  users: User[];
  offices: Office[];
  offers: Offer[];
  interests: Interest[];
  coordinations: Coordination[];
  coordLogs: CoordLog[];
  notifications: Notification[];
  activity: ActivityEntry[];
  payments: Payment[];
  refunds: Refund[];
  blocks: Block[];
  reports: Report[];
  chat: ChatMsg[];
  sessionUserId: string | null;
  clockOffsetDays: number;
  counters: { interest: number; sub: number; coord: number; id: number };
  draft: Draft;
}

export const CONFIG = {
  INTEREST_EXPIRY_DAYS: 7,
  INTEREST_COOLDOWN_DAYS: 30,
  MAX_PENDING_PER_MAN: 3,
  MAX_PER_WEEK: 5,
  MESSAGE_MAX_CHARS: 200,
  SHOW_FIRST_NAME: false,
};

export interface InterestCard {
  ref: string;
  maskedSub: string;
  age: number;
  city: string;
  nationality: string;
  tribe: string;
  marital: string;
  education: string;
  job: string;
  housing: string;
  bio: string;
  wanted: string;
  message?: string;
  score: number;
  officeName: string;
  coordinatorName: string;
}
