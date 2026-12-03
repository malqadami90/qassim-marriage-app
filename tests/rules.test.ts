import { describe, it, expect } from 'vitest';
import { containsContactInfo, maskSub, canSendInterest, buildInterestCard, DAY } from '../src/domain/rules';
import { makeSeed } from '../src/domain/seed';

describe('contact filter', () => {
  it('detects phones, handles, links', () => {
    expect(containsContactInfo('0555555555')).toBe(true);
    expect(containsContactInfo('٠٥٥٥٥٥٥٥٥٥٥')).toBe(true);
    expect(containsContactInfo('تواصل واتساب')).toBe(true);
    expect(containsContactInfo('@abc_12')).toBe(true);
    expect(containsContactInfo('أسأل الله التوفيق')).toBe(false);
  });
});
describe('mask', () => { it('masks', () => expect(maskSub('QAS-2026-017')).toBe('QAS-••••17')); });
describe('interest rules', () => {
  const s = makeSeed();
  const man = s.users.find((u) => u.id === 'u_man')!;
  const now = Date.now();
  it('cooldown after decline (223)', () => {
    const r = canSendInterest(s, man, s.offers.find((o) => o.id === 223), undefined, s.interests.find((i) => i.id === 'i_decl')!.decidedAt! + 2 * DAY);
    expect(r.ok).toBe(false);
  });
  it('allows after cooldown', () => {
    const r = canSendInterest(s, man, s.offers.find((o) => o.id === 223), undefined, s.interests.find((i) => i.id === 'i_decl')!.decidedAt! + 31 * DAY);
    expect(r.ok).toBe(true);
  });
  it('blocks contact in message', () => {
    expect(canSendInterest(s, man, s.offers.find((o) => o.id === 250), 'اتصل 0555555555', now).ok).toBe(false);
  });
  it('card has no phone/name', () => {
    const c = buildInterestCard(s, s.interests[0]);
    const j = JSON.stringify(c);
    expect(j).not.toMatch(/5000000\d\d/);
    expect(j).not.toMatch(/القحطاني|تركي/);
  });
});
