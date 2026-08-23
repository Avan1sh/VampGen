import { Check, Package, CreditCard, Truck, Home, XCircle } from 'lucide-react';

/** Mirrors the server's fulfilment path in `server/src/lib/orderStatus.ts`. */
const STEPS = [
  { status: 'PENDING', label: 'Placed', Icon: Package },
  { status: 'PAID', label: 'Paid', Icon: CreditCard },
  { status: 'SHIPPED', label: 'Shipped', Icon: Truck },
  { status: 'DELIVERED', label: 'Delivered', Icon: Home },
] as const;

/** Horizontal progress tracker for an order's fulfilment. */
export default function OrderStatusTracker({ status }: { status: string }) {
  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-3 border border-blood/40 rounded-lg p-4 bg-blood/5">
        <XCircle className="w-5 h-5 text-blood shrink-0" />
        <div>
          <p className="font-inter text-sm text-ghost">This order was cancelled</p>
          <p className="font-inter text-xs text-smoke mt-0.5">
            Any payment taken is refunded to the original method.
          </p>
        </div>
      </div>
    );
  }

  const current = Math.max(0, STEPS.findIndex((s) => s.status === status));

  return (
    <div>
      <ol className="flex items-start">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const reached = done || active;
          return (
            <li key={step.status} className="flex-1 flex flex-col items-center relative">
              {/* Connector to the previous step */}
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-4 right-1/2 w-full h-px ${
                    reached ? 'bg-blood' : 'bg-white/15'
                  }`}
                />
              )}

              <span
                className={`relative z-10 w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                  active
                    ? 'border-blood bg-blood text-white'
                    : done
                      ? 'border-blood bg-void text-blood'
                      : 'border-white/20 bg-void text-white/30'
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : <step.Icon className="w-4 h-4" />}
              </span>

              <span
                className={`mt-2 font-inter text-[10px] sm:text-xs uppercase tracking-[0.15em] text-center ${
                  reached ? 'text-ghost' : 'text-smoke'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="sr-only">Order status: {status}</p>
    </div>
  );
}
