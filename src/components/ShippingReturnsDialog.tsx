import { Truck, RotateCcw, Globe, PackageCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING } from '@/lib/shipping';
import { formatPrice } from '@/types/product';

const DELIVERY = [
  { method: 'Standard', time: '3–5 business days', cost: `${formatPrice(FLAT_SHIPPING)} — free over ${formatPrice(FREE_SHIPPING_THRESHOLD)}` },
  { method: 'Express', time: '1–2 business days', cost: '$14.99' },
  { method: 'International', time: '7–14 business days', cost: 'Calculated at checkout' },
];

const RETURN_STEPS = [
  'Sign in and open the order you want to return from your account.',
  'Tell us which pieces are going back and why — it takes a minute.',
  'Print the prepaid label and drop the parcel at any carrier point.',
  'We refund your original payment method within 5–10 business days of receiving it.',
];

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Truck;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 first:mt-2">
      <h3 className="flex items-center gap-2 font-cinzel text-lg text-ghost mb-3">
        <Icon className="w-4 h-4 text-ember" />
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function ShippingReturnsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-crypt border-white/10 text-ghost max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-cinzel text-2xl text-ghost">Shipping &amp; Returns</DialogTitle>
          <DialogDescription className="font-inter text-sm text-mist">
            How your order reaches you, and how to send it back if it is not right.
          </DialogDescription>
        </DialogHeader>

        <Section icon={Truck} title="Delivery options">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] border-collapse font-inter text-sm">
              <thead>
                <tr className="border-b border-white/15 text-left">
                  <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-smoke font-normal">Method</th>
                  <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-smoke font-normal">Estimate</th>
                  <th scope="col" className="py-2.5 text-xs uppercase tracking-[0.15em] text-smoke font-normal">Cost</th>
                </tr>
              </thead>
              <tbody>
                {DELIVERY.map((d) => (
                  <tr key={d.method} className="border-b border-white/5 last:border-0">
                    <th scope="row" className="py-3 pr-3 text-left font-semibold text-ghost">{d.method}</th>
                    <td className="py-3 pr-3 text-white/60">{d.time}</td>
                    <td className="py-3 text-white/60">{d.cost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-inter text-xs text-smoke leading-relaxed">
            Orders placed before 2pm on a working day are dispatched the same day. You will receive a tracking
            link the moment your parcel leaves us, and you can follow its progress from your account.
          </p>
        </Section>

        <Section icon={Globe} title="International orders">
          <p className="font-inter text-sm text-white/60 leading-relaxed">
            We ship worldwide. Customs duties and import taxes are set by the destination country and are not
            included at checkout — they are payable by you on arrival. Delivery estimates exclude time held in
            customs, which is outside our control.
          </p>
        </Section>

        <Section icon={RotateCcw} title="Returns">
          <p className="font-inter text-sm text-white/60 leading-relaxed mb-3">
            You have <span className="text-ghost">30 days</span> from delivery to return anything that is not
            right. Pieces must be unworn, unwashed, and have their original tags attached. Returns are free
            within the country of delivery.
          </p>
          <ol className="space-y-2">
            {RETURN_STEPS.map((step, i) => (
              <li key={i} className="flex gap-3 font-inter text-sm text-white/60 leading-relaxed">
                <span className="font-inter text-xs text-ember shrink-0 pt-0.5 tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Section>

        <Section icon={PackageCheck} title="Exchanges &amp; exceptions">
          <p className="font-inter text-sm text-white/60 leading-relaxed">
            For a different size, return the original for a refund and place a new order — it is faster than a
            direct exchange and stops your size being held in transit. For hygiene reasons, pierced jewellery
            and intimates cannot be returned unless they arrive faulty. Anything faulty or wrongly sent is
            refunded in full, shipping included.
          </p>
        </Section>

        <p className="mt-6 border-t border-white/10 pt-4 font-inter text-xs text-smoke leading-relaxed">
          This is a portfolio demonstration — checkout is simulated, so no parcels are actually dispatched and
          no card is ever charged. The policy above is written as a real store would present it.
        </p>
      </DialogContent>
    </Dialog>
  );
}
