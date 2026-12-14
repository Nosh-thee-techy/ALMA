import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function SosFab({ className }: { className?: string }) {
  return (
    <Link
      to="/sos"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-risk-severe px-5 py-2.5",
        "text-sm font-bold tracking-wide text-risk-severe-foreground shadow-sm",
        "transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-risk-severe focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
      </span>
      SOS
    </Link>
  );
}
