import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { BadgeCheck, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { StarRating, StarInput } from '@/components/StarRating';
import { useAuth } from '@/context/AuthContext';
import { api, type Review } from '@/lib/api';

const inputClass =
  'w-full bg-void border border-white/15 rounded-md px-4 py-3 font-inter text-sm text-ghost placeholder:text-smoke focus:outline-none focus:border-blood/60 transition-colors';

export default function ProductReviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', slug],
    queryFn: () => api.reviews(slug),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['reviews', slug] });
    qc.invalidateQueries({ queryKey: ['product', slug] });
    qc.invalidateQueries({ queryKey: ['products'] });
  };

  const remove = useMutation({
    mutationFn: (reviewId: string) => api.deleteReview(slug, reviewId),
    onSuccess: () => {
      toast.success('Your review was removed');
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <ReviewsSkeleton />;

  const summary = data?.summary;
  const reviews = data?.reviews ?? [];

  return (
    <section className="mt-24" id="reviews">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <h2 className="font-cinzel text-3xl text-ghost">Reviews</h2>
        {summary && summary.count > 0 && (
          <div className="flex items-center gap-3">
            <StarRating value={summary.average} size="lg" />
            <span className="font-inter text-ghost text-lg tabular-nums">
              {summary.average.toFixed(1)}
            </span>
            <span className="font-inter text-sm text-smoke">
              ({summary.count} {summary.count === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
        {/* List */}
        <div>
          {reviews.length === 0 ? (
            <p className="font-inter text-mist border border-white/10 rounded-lg p-8 text-center">
              No reviews yet — be the first to speak.
            </p>
          ) : (
            <ul className="space-y-5">
              {reviews.map((r, i) =>
                editingId === r.id ? (
                  <li key={r.id}>
                    <ReviewForm
                      slug={slug}
                      existing={r}
                      heading="Edit your review"
                      onDone={() => {
                        setEditingId(null);
                        invalidate();
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  </li>
                ) : (
                  <ReviewCard
                    key={r.id}
                    review={r}
                    index={i}
                    onEdit={() => setEditingId(r.id)}
                    onDelete={() => remove.mutate(r.id)}
                    deleting={remove.isPending && remove.variables === r.id}
                  />
                )
              )}
            </ul>
          )}
        </div>

        {/* Always "write a new review" — editing happens on the review itself. */}
        <aside className="lg:sticky lg:top-28 h-fit">
          {user ? (
            <ReviewForm key="new" slug={slug} heading="Write a review" onDone={invalidate} resetOnSave />
          ) : (
            <div className="border border-white/10 rounded-lg p-6 bg-crypt text-center">
              <p className="font-inter text-sm text-mist">Sign in to share your thoughts.</p>
              <Link
                to="/login"
                className="mt-4 inline-flex border border-blood/40 text-ember px-6 py-2.5 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:bg-blood hover:text-white hover:border-blood transition-all duration-400"
              >
                Sign in to review
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

function ReviewCard({
  review: r,
  index,
  onEdit,
  onDelete,
  deleting,
}: {
  review: Review;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 4) * 0.05 }}
      className="group/review relative border border-white/10 rounded-lg p-5 bg-crypt"
    >
      <div className="flex items-center gap-2 flex-wrap pr-20">
        <span className="font-inter text-ghost text-sm">{r.author.name}</span>
        {r.verified && (
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.15em] text-ember border border-blood/40 rounded-full px-2 py-0.5">
            <BadgeCheck className="w-3 h-3" /> Verified purchase
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <StarRating value={r.rating} size="sm" />
        <time className="font-inter text-xs text-smoke" dateTime={r.createdAt}>
          {new Date(r.createdAt).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </time>
      </div>

      <p className="mt-3 font-inter text-sm text-white/60 leading-relaxed whitespace-pre-line">
        {r.body}
      </p>

      {/* Author-only controls: revealed on hover, and on keyboard focus. */}
      {r.isMine && (
        <div className="absolute top-4 right-4 flex items-center gap-1 can-hover:opacity-0 group-hover/review:opacity-100 focus-within:opacity-100 transition-opacity duration-300">
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit your review"
            title="Edit"
            className="p-2 rounded-full text-mist hover:text-ghost hover:bg-white/5 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            aria-label="Delete your review"
            title="Delete"
            className="p-2 rounded-full text-mist hover:text-blood hover:bg-white/5 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </motion.li>
  );
}

function ReviewForm({
  slug,
  existing,
  heading,
  onDone,
  onCancel,
  resetOnSave = false,
}: {
  slug: string;
  existing?: Review;
  heading: string;
  onDone: () => void;
  onCancel?: () => void;
  resetOnSave?: boolean;
}) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [body, setBody] = useState(existing?.body ?? '');

  const save = useMutation({
    mutationFn: () =>
      existing
        ? api.updateReview(slug, existing.id, { rating, body })
        : api.submitReview(slug, { rating, body }),
    onSuccess: () => {
      toast.success(existing ? 'Review updated' : 'Thank you for your review');
      if (resetOnSave) {
        setRating(0);
        setBody('');
      }
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      toast.error('Please choose a star rating');
      return;
    }
    save.mutate();
  };

  return (
    <form onSubmit={submit} className="border border-white/10 rounded-lg p-6 bg-crypt space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-cinzel text-xl text-ghost">{heading}</h3>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel editing"
            className="p-1.5 rounded-full text-mist hover:text-ghost hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <StarInput value={rating} onChange={setRating} disabled={save.isPending} />

      <textarea
        className={`${inputClass} min-h-[120px] resize-y`}
        placeholder="What did you think?"
        value={body}
        maxLength={2000}
        onChange={(e) => setBody(e.target.value)}
        required
      />

      <button
        type="submit"
        disabled={save.isPending}
        className="w-full bg-blood text-white rounded-full py-3 font-inter text-sm uppercase tracking-[0.15em] hover:bg-dark-blood hover:shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all duration-300 disabled:opacity-50"
      >
        {save.isPending ? 'Saving…' : existing ? 'Save changes' : 'Submit review'}
      </button>
    </form>
  );
}

function ReviewsSkeleton() {
  return (
    <section className="mt-24">
      <div className="h-8 w-40 bg-white/10 rounded animate-pulse mb-8" />
      <div className="space-y-4">
        {[0, 1].map((i) => (
          <div key={i} className="h-32 bg-white/[0.06] border border-white/10 rounded-lg animate-pulse" />
        ))}
      </div>
    </section>
  );
}
