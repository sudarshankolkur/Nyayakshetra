import { ReactNode } from 'react';
import courtBg from '@/assets/supreme-court-bg.jpg';

/** Decorative court-image + gold/maroon glow backdrop shared by app pages. */
export default function PageBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-screen overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <img src={courtBg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[0.12] dark:opacity-[0.18]" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--accent)/0.22),transparent_60%)]" />
        <div className="absolute -left-32 top-1/4 h-[28rem] w-[28rem] rounded-full bg-primary/25 blur-3xl animate-pulse" />
        <div className="absolute -right-32 bottom-10 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }} />
        <div className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(hsl(var(--accent))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--accent))_1px,transparent_1px)] bg-[size:48px_48px]" />
      </div>
      {children}
    </div>
  );
}
