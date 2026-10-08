import { Scale } from "lucide-react";

export const PageLoader = () => {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,hsl(var(--primary)/0.25),transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,hsl(var(--gold)/0.15),transparent_70%)]" />

      {/* Subtle pattern */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, hsl(var(--gold)) 0 1px, transparent 1px 20px)",
        }}
      />

      <div className="relative flex flex-col items-center gap-6">
        {/* Rotating outer ring */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[hsl(var(--gold))] border-r-[hsl(var(--gold)/0.5)] animate-spin" style={{ animationDuration: "1.2s" }} />
          <div className="absolute inset-2 rounded-full border border-[hsl(var(--primary)/0.4)] animate-spin" style={{ animationDuration: "2s", animationDirection: "reverse" }} />

          {/* Inner pulse */}
          <div className="absolute inset-6 rounded-full bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--primary)/0.5)] shadow-[0_0_40px_hsl(var(--gold)/0.5)] flex items-center justify-center animate-pulse">
            <Scale className="w-10 h-10 text-[hsl(var(--gold))] drop-shadow-[0_0_8px_hsl(var(--gold)/0.8)]" />
          </div>
        </div>

        {/* Brand */}
        <div className="text-center animate-fade-in">
          <h2
            className="text-3xl font-bold bg-gradient-to-r from-[hsl(var(--gold-light))] via-[hsl(var(--gold))] to-[hsl(var(--gold-light))] bg-clip-text text-transparent tracking-wide"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Nyaya Kshetra
          </h2>
          <p className="mt-1 text-xs uppercase tracking-[0.4em] text-[hsl(var(--gold)/0.7)]">
            Justice • Wisdom • Truth
          </p>
        </div>

        {/* Progress bar */}
        <div className="w-56 h-[3px] bg-[hsl(var(--muted))] rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-transparent via-[hsl(var(--gold))] to-transparent animate-loader-bar" />
        </div>

        <p className="text-xs text-muted-foreground tracking-widest uppercase">
          Upholding the Law…
        </p>
      </div>
    </div>
  );
};
