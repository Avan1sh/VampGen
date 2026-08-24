import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Body measurements in inches, following standard women's apparel sizing. */
const SIZES = [
  { size: 'XS', uk: '4–6', eu: '32–34', bust: '31–32', waist: '24–25', hips: '34–35' },
  { size: 'S', uk: '8', eu: '36', bust: '33–34', waist: '26–27', hips: '36–37' },
  { size: 'M', uk: '10–12', eu: '38–40', bust: '35–36', waist: '28–29', hips: '38–39' },
  { size: 'L', uk: '14', eu: '42', bust: '37–39', waist: '30–32', hips: '40–42' },
  { size: 'XL', uk: '16–18', eu: '44–46', bust: '40–42', waist: '33–35', hips: '43–45' },
];

const HOW_TO_MEASURE = [
  { label: 'Bust', text: 'Measure around the fullest part of your chest, keeping the tape level under your arms.' },
  { label: 'Waist', text: 'Measure around the narrowest part of your torso, usually just above the navel.' },
  { label: 'Hips', text: 'Stand with your feet together and measure around the fullest part of your hips.' },
  { label: 'Length', text: 'For coats and dresses, measure from the highest point of the shoulder straight down.' },
];

export default function SizeGuideDialog({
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
          <DialogTitle className="font-cinzel text-2xl text-ghost">Size Guide</DialogTitle>
          <DialogDescription className="font-inter text-sm text-mist">
            All measurements are body measurements in inches, not garment measurements.
          </DialogDescription>
        </DialogHeader>

        {/* Wide table scrolls inside its own container on small screens. */}
        <div className="mt-2 -mx-1 overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse font-inter text-sm">
            <thead>
              <tr className="border-b border-white/15 text-left">
                <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-ember font-normal">Size</th>
                <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-smoke font-normal">UK</th>
                <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-smoke font-normal">EU</th>
                <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-smoke font-normal">Bust</th>
                <th scope="col" className="py-2.5 pr-3 text-xs uppercase tracking-[0.15em] text-smoke font-normal">Waist</th>
                <th scope="col" className="py-2.5 text-xs uppercase tracking-[0.15em] text-smoke font-normal">Hips</th>
              </tr>
            </thead>
            <tbody>
              {SIZES.map((row) => (
                <tr key={row.size} className="border-b border-white/5 last:border-0">
                  <th scope="row" className="py-3 pr-3 text-left font-semibold text-ghost">{row.size}</th>
                  <td className="py-3 pr-3 text-white/60 tabular-nums">{row.uk}</td>
                  <td className="py-3 pr-3 text-white/60 tabular-nums">{row.eu}</td>
                  <td className="py-3 pr-3 text-white/60 tabular-nums">{row.bust}</td>
                  <td className="py-3 pr-3 text-white/60 tabular-nums">{row.waist}</td>
                  <td className="py-3 text-white/60 tabular-nums">{row.hips}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6">
          <h3 className="font-cinzel text-lg text-ghost mb-3">How to measure</h3>
          <dl className="space-y-2.5">
            {HOW_TO_MEASURE.map((m) => (
              <div key={m.label} className="flex gap-3">
                <dt className="font-inter text-xs uppercase tracking-[0.15em] text-ember w-16 shrink-0 pt-0.5">
                  {m.label}
                </dt>
                <dd className="font-inter text-sm text-white/60 leading-relaxed">{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-5 border-t border-white/10 pt-4 space-y-2 font-inter text-xs text-smoke leading-relaxed">
          <p>
            <span className="text-mist">Between sizes?</span> Size up for outerwear and structured pieces —
            our coats are cut close through the shoulder.
          </p>
          <p>
            <span className="text-mist">Corsetry</span> runs one size small by design. Order your usual size
            for a firm fit, or one size up for comfort.
          </p>
          <p>
            Still unsure? Anything that does not fit can be returned free within 30 days.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
