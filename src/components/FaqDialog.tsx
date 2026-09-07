import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { SUPPORT_EMAIL } from '@/components/ContactDialog';

const FAQS = [
  {
    q: 'How long does delivery take?',
    a: 'Standard delivery arrives in 3–5 business days, express in 1–2. Orders placed after 2pm are dispatched the next working day. You will get a tracking link by email as soon as your parcel leaves us.',
  },
  {
    q: 'Do you ship internationally?',
    a: 'Yes — we ship worldwide. International delivery takes 7–14 business days depending on the destination. Any customs duties or import taxes are set by your country and are payable by you on arrival.',
  },
  {
    q: 'What is your return policy?',
    a: 'You have 30 days from delivery to return anything unworn, unwashed and with its tags attached. Returns are free within the country of delivery. Refunds land back on your original payment method within 5–10 business days of us receiving the parcel.',
  },
  {
    q: 'Can I exchange for a different size?',
    a: 'Yes. The quickest route is to return the original for a refund and place a new order, so your size is not held up in transit. If the piece you want has sold out, contact us and we will hold one from the next run where we can.',
  },
  {
    q: 'How do I know which size to order?',
    a: 'Check the Size Guide — it lists body measurements rather than garment measurements. As a rule, size up for outerwear and structured pieces, and note that corsetry runs one size small by design.',
  },
  {
    q: 'How should I care for my pieces?',
    a: 'Velvet and silk should be dry cleaned only — never tumble dry. Leather should be wiped with a damp cloth and conditioned twice a year. Everything else can be washed cold on a gentle cycle and hung to dry away from direct sun.',
  },
  {
    q: 'Can I change or cancel my order?',
    a: 'Get in touch as soon as you can. We can amend or cancel any order that has not yet been dispatched. Once it is with the courier it has to run its course, but you can return it free once it arrives.',
  },
  {
    q: 'Is it safe to pay on this site?',
    a: 'This is a portfolio demonstration, so checkout is simulated — no card is ever charged and no payment details are stored. On a live store this flow would run through a PCI-compliant payment provider.',
  },
  {
    q: 'Do you restock sold-out pieces?',
    a: 'Core pieces like the Midnight Velvet Coat are restocked regularly. Seasonal and limited drops are made once and not repeated — when they are gone, they are gone.',
  },
  {
    q: 'How do I track my order?',
    a: 'Every order has a tracking page showing its progress from placed through paid, shipped and delivered. Sign in and open the order from your account, or use the link in your confirmation email.',
  },
];

export default function FaqDialog({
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
          <DialogTitle className="font-cinzel text-2xl text-ghost">Frequently Asked Questions</DialogTitle>
          <DialogDescription className="font-inter text-sm text-mist">
            Everything people usually ask before ordering.
          </DialogDescription>
        </DialogHeader>

        <Accordion type="single" collapsible className="mt-2 border-t border-white/10">
          {FAQS.map((item, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border-white/10">
              <AccordionTrigger className="font-inter text-sm text-ghost hover:no-underline text-left">
                {item.q}
              </AccordionTrigger>
              <AccordionContent>
                <p className="font-inter text-sm text-white/60 leading-relaxed">{item.a}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <p className="mt-5 font-inter text-xs text-smoke leading-relaxed">
          Still stuck? Reach us at{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-ember hover:text-blood transition-colors">{SUPPORT_EMAIL}</a> — we answer within one business day.
        </p>
      </DialogContent>
    </Dialog>
  );
}
