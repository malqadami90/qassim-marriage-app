import { Offer, Profile, User } from './types';

/** محرك مطابقة مبسّط (نسبة تقديرية) — الأوزان من وثيقة المشروع */
export function matchScore(viewer: User | undefined, offer: Offer): number {
  if (offer.score) return offer.score;
  const p: Profile | undefined = viewer?.profile;
  if (!p) return 78 + (offer.id % 12);
  const sim = (a: boolean) => (a ? 1 : 0.35);
  const cityScore = sim(viewer!.city === offer.city || p.preferredCities?.includes(offer.city) || p.preferredCities?.includes('كل مدن القصيم'));
  const ageScore = Math.max(0.2, 1 - Math.abs(p.age - offer.age) / 14);
  const maritalScore = sim(p.marital === offer.marital || (p.marital === 'غير متزوج' && offer.marital !== 'متزوج'));
  const tribeScore = sim(p.tribe === offer.tribe);
  const eduScore = sim(p.education === offer.education);
  const housingScore = sim(p.housing === offer.housing);
  const kw = (p.wanted || '').split(/[\s،,.]+/).filter((w) => w.length > 3);
  const text = `${offer.headline} ${offer.bio} ${offer.job} ${offer.tags.join(' ')}`;
  const kwScore = kw.length ? Math.min(1, kw.filter((w) => text.includes(w)).length / 3) : 0.5;
  const total =
    0.25 * cityScore + 0.2 * ageScore + 0.15 * maritalScore + 0.15 * tribeScore + 0.1 * eduScore + 0.05 * housingScore + 0.1 * kwScore;
  return Math.max(60, Math.min(98, Math.round(total * 100)));
}
