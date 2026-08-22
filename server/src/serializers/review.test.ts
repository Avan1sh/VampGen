import { describe, it, expect } from 'vitest';
import { serializeReview, summarizeRatings, type ReviewWithAuthor } from './review';

const review = (overrides: Partial<ReviewWithAuthor> = {}): ReviewWithAuthor => ({
  id: 'r1',
  rating: 5,
  body: 'The velvet is unreal.',
  verified: true,
  createdAt: new Date('2026-08-01T12:00:00.000Z'),
  userId: 'u1',
  user: { name: 'Ada', avatarUrl: null },
  ...overrides,
});

describe('serializeReview', () => {
  it('exposes the author name but never their id or email', () => {
    const out = serializeReview(review());
    expect(out.author).toEqual({ name: 'Ada', avatarUrl: null });
    expect(out).not.toHaveProperty('userId');
    expect(JSON.stringify(out)).not.toContain('u1');
  });

  it('serializes the date as an ISO string', () => {
    expect(serializeReview(review()).createdAt).toBe('2026-08-01T12:00:00.000Z');
  });

  it('keeps the verified-purchase flag', () => {
    expect(serializeReview(review({ verified: false })).verified).toBe(false);
  });

  it('marks a review as the viewer’s own only for its author', () => {
    expect(serializeReview(review(), 'u1').isMine).toBe(true);
    expect(serializeReview(review(), 'someone-else').isMine).toBe(false);
  });

  it('never marks reviews as editable for signed-out visitors', () => {
    expect(serializeReview(review()).isMine).toBe(false);
    expect(serializeReview(review(), null).isMine).toBe(false);
    expect(serializeReview(review(), '').isMine).toBe(false);
  });
});

describe('summarizeRatings', () => {
  it('returns an empty summary with no reviews', () => {
    const s = summarizeRatings([]);
    expect(s.average).toBe(0);
    expect(s.count).toBe(0);
    expect(s.breakdown).toEqual({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  });

  it('averages ratings to one decimal place', () => {
    // (5+4+4) / 3 = 4.333… → 4.3
    expect(summarizeRatings([5, 4, 4]).average).toBe(4.3);
  });

  it('does not produce floating point noise', () => {
    const { average } = summarizeRatings([5, 4]);
    expect(average).toBe(4.5);
    expect(Number.isFinite(average)).toBe(true);
  });

  it('counts every review', () => {
    expect(summarizeRatings([1, 2, 3, 4, 5]).count).toBe(5);
  });

  it('builds a per-star breakdown', () => {
    expect(summarizeRatings([5, 5, 3, 1]).breakdown).toEqual({ 1: 1, 2: 0, 3: 1, 4: 0, 5: 2 });
  });

  it('ignores out-of-range values in the breakdown', () => {
    const s = summarizeRatings([5, 0, 6]);
    expect(s.breakdown[5]).toBe(1);
    expect(Object.values(s.breakdown).reduce((a, b) => a + b, 0)).toBe(1);
  });
});
