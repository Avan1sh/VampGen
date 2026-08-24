import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatPrice } from '@/types/product';
import { calcShipping } from '@/lib/shipping';

const inputClass =
  'w-full bg-void border border-white/15 rounded-md px-4 py-3 font-inter text-sm text-ghost placeholder:text-smoke focus:outline-none focus:border-blood/60 transition-colors';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [placing, setPlacing] = useState(false);

  const [f, setF] = useState({
    email: user?.email ?? '',
    fullName: user?.name ?? '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
    card: '',
    expiry: '',
    cvc: '',
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const shipping = calcShipping(subtotal);
  const total = subtotal + shipping;

  if (items.length === 0) {
    return (
      <section className="min-h-screen bg-void flex flex-col items-center justify-center text-center px-6">
        <h1 className="font-cinzel text-3xl text-ghost mb-4">Your bag is empty</h1>
        <Link
          to="/shop"
          className="border border-blood/40 text-ember px-8 py-3 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:bg-blood hover:text-white hover:border-blood transition-all duration-400"
        >
          Shop the collection
        </Link>
      </section>
    );
  }

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacing(true);
    try {
      const order = await api.createOrder({
        email: f.email,
        shippingAddress: {
          fullName: f.fullName,
          line1: f.line1,
          line2: f.line2 || undefined,
          city: f.city,
          state: f.state,
          postalCode: f.postalCode,
          country: f.country,
        },
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size ?? '',
          color: i.color ?? '',
          quantity: i.quantity,
        })),
      });
      clearCart();
      qc.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/order/${order.id}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <section className="relative min-h-screen bg-void pt-32 pb-24 px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="font-cinzel text-ghost mb-10"
          style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)', letterSpacing: '0.05em' }}
        >
          CHECKOUT
        </motion.h1>

        <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
          {/* Details */}
          <div className="space-y-8">
            <Section title="Contact">
              <input className={inputClass} type="email" placeholder="Email" value={f.email} onChange={set('email')} required autoComplete="email" />
            </Section>

            <Section title="Shipping address">
              <input className={inputClass} placeholder="Full name" value={f.fullName} onChange={set('fullName')} required autoComplete="name" />
              <input className={inputClass} placeholder="Address" value={f.line1} onChange={set('line1')} required autoComplete="address-line1" />
              <input className={inputClass} placeholder="Apartment, suite (optional)" value={f.line2} onChange={set('line2')} autoComplete="address-line2" />
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} placeholder="City" value={f.city} onChange={set('city')} required />
                <input className={inputClass} placeholder="State / Province" value={f.state} onChange={set('state')} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} placeholder="Postal code" value={f.postalCode} onChange={set('postalCode')} required />
                <input className={inputClass} placeholder="Country" value={f.country} onChange={set('country')} required />
              </div>
            </Section>

            <Section title="Payment">
              <div className="flex items-center gap-2 mb-1 font-inter text-xs text-smoke">
                <Lock className="w-3.5 h-3.5 text-ember" /> Demo checkout — no real payment is processed. Use any card details.
              </div>
              <input className={inputClass} placeholder="Card number" value={f.card} onChange={set('card')} inputMode="numeric" required />
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} placeholder="MM / YY" value={f.expiry} onChange={set('expiry')} required />
                <input className={inputClass} placeholder="CVC" value={f.cvc} onChange={set('cvc')} inputMode="numeric" required />
              </div>
            </Section>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-28 h-fit bg-crypt border border-white/5 rounded-lg p-6">
            <h2 className="font-cinzel text-xl text-ghost mb-5">Order Summary</h2>
            <div data-lenis-prevent className="space-y-4 max-h-[40vh] overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="flex gap-3">
                  <img src={item.image} alt={item.name} className="w-14 h-[4.5rem] object-cover rounded shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-inter text-sm text-ghost truncate">{item.name}</p>
                    <p className="font-inter text-xs text-smoke">
                      {[item.size, item.color].filter(Boolean).join(' · ')} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-inter text-sm text-ghost tabular-nums">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-5 border-t border-white/10 space-y-3 font-inter text-sm">
              <div className="flex justify-between text-mist">
                <span>Subtotal</span>
                <span className="text-ghost tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-mist">
                <span>Shipping</span>
                <span className="text-ghost tabular-nums">{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-white/10">
                <span className="text-ghost">Total</span>
                <span className="text-ghost font-bold text-lg tabular-nums">{formatPrice(total)}</span>
              </div>
            </div>
            <button
              type="submit"
              disabled={placing}
              className="mt-6 w-full bg-blood text-white rounded-full py-3.5 font-inter text-sm uppercase tracking-[0.15em] hover:bg-dark-blood hover:shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all duration-300 disabled:opacity-50"
            >
              {placing ? 'Placing order…' : `Pay ${formatPrice(total)}`}
            </button>
            <Link to="/cart" className="mt-4 block text-center font-inter text-xs text-smoke hover:text-mist transition-colors">
              ← Back to bag
            </Link>
          </aside>
        </form>
      </div>
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-cinzel text-lg text-ghost mb-4">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}
