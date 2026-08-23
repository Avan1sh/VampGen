import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import OrderStatusTracker from '@/components/OrderStatusTracker';
import { api } from '@/lib/api';
import { formatPrice } from '@/types/product';

export default function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, isError } = useQuery({
    queryKey: ['order', id],
    queryFn: () => api.order(id as string),
    enabled: Boolean(id),
    retry: false,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (isLoading) {
    return (
      <section className="min-h-screen bg-void flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-blood/30 border-t-blood animate-spin" />
      </section>
    );
  }

  if (isError || !order) {
    return (
      <section className="min-h-screen bg-void flex flex-col items-center justify-center text-center px-6">
        <h1 className="font-cinzel text-3xl text-ghost mb-4">Order not found</h1>
        <Link to="/" className="text-ember hover:text-blood transition-colors">Back to home</Link>
      </section>
    );
  }

  const addr = order.shippingAddress;

  return (
    <section className="relative min-h-screen bg-void pt-32 pb-24 px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-10"
        >
          <div className="w-16 h-16 mx-auto rounded-full border border-blood/40 flex items-center justify-center mb-6">
            <Check className="w-7 h-7 text-ember" />
          </div>
          <h1 className="font-cinzel text-4xl text-ghost">Order Confirmed</h1>
          <p className="mt-3 font-inter text-sm text-mist">
            Thank you. A confirmation was sent to {order.email}.
          </p>
          <p className="mt-1 font-inter text-xs uppercase tracking-[0.2em] text-ember">{order.orderNumber}</p>
        </motion.div>

        <div className="bg-crypt border border-white/5 rounded-lg p-6 lg:p-8">
          {/* Fulfilment tracker */}
          <div className="mb-8 pb-8 border-b border-white/10">
            <OrderStatusTracker status={order.status} />
          </div>

          <div className="space-y-4">
            {order.items.map((i) => (
              <div key={i.id} className="flex justify-between items-start gap-4 pb-4 border-b border-white/5 last:border-0 last:pb-0">
                <div>
                  <p className="font-inter text-sm text-ghost">{i.productName}</p>
                  <p className="font-inter text-xs text-smoke">
                    {[i.size, i.color].filter(Boolean).join(' · ')} · Qty {i.quantity}
                  </p>
                </div>
                <span className="font-inter text-sm text-ghost tabular-nums">
                  {formatPrice(i.unitPrice * i.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 space-y-2 font-inter text-sm">
            <div className="flex justify-between text-mist">
              <span>Subtotal</span>
              <span className="text-ghost tabular-nums">{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-mist">
              <span>Shipping</span>
              <span className="text-ghost tabular-nums">
                {order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}
              </span>
            </div>
            <div className="flex justify-between pt-2 mt-2 border-t border-white/10">
              <span className="text-ghost">Total</span>
              <span className="text-ghost font-bold text-lg tabular-nums">{formatPrice(order.total)}</span>
            </div>
          </div>

          {addr && (
            <div className="mt-6 pt-5 border-t border-white/10">
              <h3 className="font-inter text-xs uppercase tracking-[0.15em] text-smoke mb-2">Shipping to</h3>
              <p className="font-inter text-sm text-mist leading-relaxed">
                {addr.fullName}
                <br />
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ''}
                <br />
                {addr.city}, {addr.state} {addr.postalCode}
                <br />
                {addr.country}
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 border border-blood/40 text-ember px-8 py-3 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:bg-blood hover:text-white hover:border-blood transition-all duration-400"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}
