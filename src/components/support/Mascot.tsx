import artwork from '@/assets/mascot.webp';

/** Stitch, the scowling vampire who runs the support desk. Decorative: label the button around it. */
export default function Mascot({ className }: { className?: string }) {
  return <img src={artwork} alt="" width={300} height={491} draggable={false} className={className} />;
}
