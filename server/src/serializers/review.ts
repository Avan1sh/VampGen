export interface ReviewWithAuthor {
  id: string;
  rating: number;
  body: string;
  verified: boolean;
  createdAt: Date;
  userId: string;
  user: { name: string; avatarUrl: string | null };
}

/**
 * Public shape of a review — never exposes the author's email or id.
 * `isMine` tells the UI which reviews the current viewer may edit or delete;
 * the server re-checks ownership on every write regardless.
 */
export function serializeReview(r: ReviewWithAuthor, viewerId?: string | null) {
  return {
    id: r.id,
    rating: r.rating,
    body: r.body,
    verified: r.verified,
    createdAt: r.createdAt.toISOString(),
    isMine: Boolean(viewerId) && r.userId === viewerId,
    author: {
      name: r.user.name,
      avatarUrl: r.user.avatarUrl,
    },
  };
}

export interface RatingSummary {
  average: number;
  count: number;
  /** Number of reviews per star value, 1–5. */
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

/** Aggregate a product's ratings, rounded to one decimal place. */
export function summarizeRatings(ratings: number[]): RatingSummary {
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as RatingSummary['breakdown'];
  for (const r of ratings) {
    if (r >= 1 && r <= 5) breakdown[Math.round(r) as 1 | 2 | 3 | 4 | 5] += 1;
  }
  if (ratings.length === 0) return { average: 0, count: 0, breakdown };

  const sum = ratings.reduce((a, b) => a + b, 0);
  return {
    average: Math.round((sum / ratings.length) * 10) / 10,
    count: ratings.length,
    breakdown,
  };
}
