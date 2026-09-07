import { Mail, Clock, Package, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Single source of truth for the address shown here and in the FAQ. */
export const SUPPORT_EMAIL = 'coven@vampgen.example';

const CHANNELS = [
  {
    icon: Package,
    title: 'Order enquiries',
    body: 'Questions about a delivery, return or refund. Quote your order number (it looks like VG-1A2B3C4D) and we can pull it up straight away.',
    subject: 'Order enquiry',
  },
  {
    icon: Sparkles,
    title: 'Press & collaborations',
    body: 'Stockists, press requests, and creator partnerships. Tell us who you are and what you have in mind.',
    subject: 'Press / collaboration',
  },
];

export default function ContactDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-crypt border-white/10 text-ghost max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-cinzel text-2xl text-ghost">Contact</DialogTitle>
          <DialogDescription className="font-inter text-sm text-mist">
            Reach a real person — no ticket queues, no chatbots.
          </DialogDescription>
        </DialogHeader>

        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="mt-2 flex items-center gap-3 rounded-lg border border-blood/40 bg-blood/5 px-4 py-3.5 transition-colors hover:bg-blood/10"
        >
          <Mail className="w-4 h-4 text-ember shrink-0" />
          <span className="font-inter text-sm text-ghost break-all">{SUPPORT_EMAIL}</span>
        </a>

        <p className="mt-3 flex items-center gap-2 font-inter text-xs text-smoke">
          <Clock className="w-3.5 h-3.5 text-ember shrink-0" />
          We reply within one business day, Monday to Friday.
        </p>

        <div className="mt-6 space-y-5">
          {CHANNELS.map((c) => (
            <section key={c.title}>
              <h3 className="flex items-center gap-2 font-cinzel text-lg text-ghost mb-1.5">
                <c.icon className="w-4 h-4 text-ember" />
                {c.title}
              </h3>
              <p className="font-inter text-sm text-white/60 leading-relaxed">{c.body}</p>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(c.subject)}`}
                className="mt-1.5 inline-block font-inter text-xs uppercase tracking-[0.15em] text-ember hover:text-blood transition-colors"
              >
                Email us &rarr;
              </a>
            </section>
          ))}
        </div>

        <p className="mt-6 border-t border-white/10 pt-4 font-inter text-xs text-smoke leading-relaxed">
          VAMPGEN is a portfolio demonstration, so this address is illustrative and no mailbox is monitored.
          On a live store this is where support routing would live.
        </p>
      </DialogContent>
    </Dialog>
  );
}
