import { Link } from "@tanstack/react-router";
import { useRieraa, type RieraaStage } from "@/lib/rieraa";
import { cn } from "@/lib/utils";

const ZONES: {
  id: RieraaStage;
  href: "/before" | "/during" | "/after";
  label: string;
  place: string;
  beat: string;
  pin: string;
}[] = [
  {
    id: "before",
    href: "/before",
    label: "Before",
    place: "Highlands",
    beat: "Prepare while the sky is still deciding.",
    pin: "left-[10%] top-[18%] sm:left-[14%] sm:top-[22%]",
  },
  {
    id: "during",
    href: "/during",
    label: "During",
    place: "River",
    beat: "The water is in the corridor. Act.",
    pin: "left-[8%] bottom-[22%] sm:left-[28%] sm:bottom-[18%] sm:top-auto",
  },
  {
    id: "after",
    href: "/after",
    label: "After",
    place: "Lake",
    beat: "Go home. Then prove what happened.",
    pin: "right-[6%] top-[36%] sm:right-[10%] sm:top-[40%]",
  },
];

export function BasinStageMap() {
  const { setStage } = useRieraa();

  return (
    <figure>
      <div className="relative overflow-hidden rounded-[1.75rem] bg-[#c9b48a] shadow-[0_24px_60px_oklch(0.28_0.04_50_/_0.18)] ring-1 ring-black/10">
        <img
          src="/rieraa-basin-map.jpg"
          alt="Illustrated map of the Omo River flowing from the Ethiopian highlands into Lake Turkana."
          width={1280}
          height={720}
          className="block h-[min(68vh,38rem)] w-full object-cover object-[center_42%] sm:h-[min(72vh,42rem)]"
        />

        <p className="pointer-events-none absolute left-5 top-5 max-w-[16rem] text-left sm:left-8 sm:top-8 sm:max-w-sm">
          <span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-[#3a4f46]/90">
            Omo River · Lake Turkana
          </span>
          <span className="mt-1 block text-3xl font-bold leading-[1.05] tracking-tight text-[#2a241c] sm:text-4xl">
            Tap the basin.
          </span>
        </p>

        <nav aria-label="Basin stages">
          {ZONES.map((z) => (
            <Link
              key={z.id}
              to={z.href}
              onClick={() => setStage(z.id)}
              className={cn(
                "absolute max-w-[13.5rem] rounded-2xl bg-[#f4efe4]/92 px-4 py-3 shadow-[0_10px_28px_oklch(0.28_0.04_50_/_0.22)]",
                "ring-1 ring-black/10 backdrop-blur-[2px] transition-transform hover:-translate-y-0.5",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                z.pin,
              )}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1a6b7a]">{z.place}</p>
              <p className="mt-0.5 text-lg font-bold leading-none tracking-tight text-[#2a241c]">{z.label}</p>
              <p className="mt-1.5 text-xs leading-snug text-[#4a4338]">{z.beat}</p>
            </Link>
          ))}
        </nav>
      </div>
    </figure>
  );
}
