import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { SUPPORT_EMAIL } from '@/components/ContactDialog';
import { FAQS } from '@/data/faqs';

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
