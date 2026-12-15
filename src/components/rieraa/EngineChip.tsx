import type { ReactNode } from "react";
import { ENGINE_ATTRIBUTIONS } from "@/lib/rieraa-copy";
import { cn } from "@/lib/utils";

export function EngineStrip({ active }: { active?: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {ENGINE_ATTRIBUTIONS.map((e) => {
        const on = !active || active.includes(e.id);
        return (
          <li
            key={e.id}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider",
              on
                ? "border-primary/35 bg-primary/10 text-primary"
                : "border-border/70 text-muted-foreground/70",
            )}
            title={e.job}
          >
            {e.name}
          </li>
        );
      })}
    </ul>
  );
}

export function HonestyNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex max-w-prose rounded-full border border-border/70 bg-card/80 px-3 py-1 text-[11px] font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}
