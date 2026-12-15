import { useEffect, useRef, useState, type ReactNode } from "react";
import { ClipboardCheck, MessageSquare, Phone, Signal, Waves } from "lucide-react";
import { FARMER_LANGS, farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { cn } from "@/lib/utils";

export type FarmerTab = "after" | "do" | "alma" | "dial";

export function FarmerPhoneShell({
  children,
  tab,
  onTab,
  title,
  subtitle,
  showNav = true,
  lang = "en",
  onLang,
  speaking = false,
  action,
  signOn = false,
  onSign,
  signRail,
}: {
  children: ReactNode;
  tab: FarmerTab;
  onTab: (t: FarmerTab) => void;
  title: string;
  subtitle?: string;
  showNav?: boolean;
  lang?: FarmerLang;
  onLang?: (lang: FarmerLang) => void;
  speaking?: boolean;
  action?: ReactNode;
  signOn?: boolean;
  onSign?: (on: boolean) => void;
  signRail?: ReactNode;
}) {
  const [now, setNow] = useState("");
  const mainRef = useRef<HTMLElement>(null);
  const copy = farmerCopy(lang);
  const tabs: { id: FarmerTab; label: string; icon: typeof Waves }[] = [
    { id: "after", label: copy.after, icon: Waves },
    { id: "do", label: copy.todo, icon: ClipboardCheck },
    { id: "alma", label: copy.alma, icon: MessageSquare },
    { id: "dial", label: copy.dial, icon: Phone },
  ];

  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [tab]);

  return (
    <div className="min-h-dvh bg-background md:flex md:items-center md:justify-center md:bg-[#1f1810] md:py-6">
      <div
        className={cn(
          "relative mx-auto flex h-dvh w-full flex-col bg-background text-foreground",
          "md:h-[min(58rem,calc(100dvh-1rem))] md:w-[min(32rem,94vw)] md:overflow-hidden",
          "md:rounded-[2.25rem] md:border-[8px] md:border-zinc-800",
          "md:shadow-[0_28px_70px_rgba(20,12,6,0.55)]",
        )}
      >
        <header className="shrink-0 border-b border-border bg-card px-4 pb-3 pt-[max(0.65rem,env(safe-area-inset-top))] text-card-foreground">
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span className="tabular-nums text-card-foreground">{now}</span>
            <span className="tracking-wide text-card-foreground">Readiness</span>
            <span className="flex items-center gap-1 text-card-foreground" aria-hidden>
              <Signal className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className={cn("relative shrink-0", speaking && "alma-speak-ring rounded-full")}>
              <img
                src="/alma-agent-portrait.png"
                alt=""
                className="h-10 w-10 rounded-full object-cover object-top"
              />
              {speaking ? (
                <span className="alma-vibe-overlay pointer-events-none absolute inset-0 rounded-full" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-bold leading-none text-card-foreground">
                {title}
                {subtitle ? (
                  <span className="font-medium text-muted-foreground"> · {subtitle}</span>
                ) : null}
              </h1>
            </div>
            {onSign ? (
              <button
                type="button"
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold",
                  signOn ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground",
                )}
                aria-pressed={signOn}
                onClick={() => onSign(!signOn)}
              >
                {signOn ? "Sign off" : "Sign on"}
              </button>
            ) : null}
            {onLang && !signOn ? (
              <div className="flex shrink-0 gap-0.5" role="group" aria-label="Language">
                {FARMER_LANGS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onLang(item.id)}
                    className={cn(
                      "min-h-8 rounded-md px-1.5 text-[11px] font-bold",
                      lang === item.id
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-secondary text-secondary-foreground",
                    )}
                    aria-pressed={lang === item.id}
                    title={item.name}
                  >
                    {item.short}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </header>

        {signOn && signRail ? (
          <div className="min-h-0 flex-1 overflow-hidden">{signRail}</div>
        ) : (
          <>
            <main
              ref={mainRef}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"
            >
              {children}
            </main>
            {action ? (
              <div className="shrink-0 border-t border-border bg-background px-4 py-3">{action}</div>
            ) : null}
          </>
        )}

        {showNav ? (
          <nav
            className="grid shrink-0 grid-cols-4 border-t border-border bg-card pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1"
            aria-label="Readiness"
          >
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTab(item.id)}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-bold",
                    active ? "text-act" : "text-muted-foreground",
                    item.id === "alma" && active && "text-act",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className={cn("h-5 w-5", item.id === "alma" && speaking && "text-act")} aria-hidden />
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
