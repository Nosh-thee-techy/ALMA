import { useEffect, useRef, useState, type ReactNode } from "react";
import { ClipboardCheck, MessageSquare, Phone, Signal, Waves } from "lucide-react";
import { FARMER_LANGS, farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { cn } from "@/lib/utils";

export type FarmerTab = "after" | "do" | "alma" | "dial";

export function FarmerLangChips({
  lang,
  onLang,
}: {
  lang: FarmerLang;
  onLang: (lang: FarmerLang) => void;
}) {
  const copy = farmerCopy(lang);
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={copy.speakingIn}>
      {FARMER_LANGS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onLang(item.id)}
          className={cn(
            "min-h-8 rounded-full px-3 text-xs font-semibold transition",
            lang === item.id
              ? "bg-white text-[#111] shadow-sm"
              : "bg-white/8 text-white/70 ring-1 ring-white/15 hover:bg-white/12",
          )}
          aria-pressed={lang === item.id}
          aria-label={item.name}
        >
          {item.name}
        </button>
      ))}
    </div>
  );
}

export function FarmerPhoneShell({
  children,
  tab,
  onTab,
  title,
  subtitle,
  showNav = true,
  lang = "en",
  onLang,
  showLangChips = true,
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
  showLangChips?: boolean;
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
    <div className="min-h-dvh bg-[#0b0b0c] md:flex md:items-center md:justify-center md:bg-[#121214] md:py-6">
      <div
        className={cn(
          "farmer-kali relative mx-auto flex h-dvh w-full flex-col bg-background text-foreground",
          "md:h-[min(58rem,calc(100dvh-1rem))] md:w-[min(32rem,94vw)] md:overflow-hidden",
          "md:rounded-[2.25rem] md:border-[8px] md:border-zinc-800",
          "md:shadow-[0_28px_70px_rgba(0,0,0,0.55)]",
        )}
      >
        <header className="shrink-0 px-4 pb-3 pt-[max(0.65rem,env(safe-area-inset-top))]">
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-white/55">
            <span className="tabular-nums text-white/80">{now}</span>
            <span className="tracking-wide text-white/80">{copy.readiness}</span>
            <span className="flex items-center gap-1 text-white/80" aria-hidden>
              <Signal className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold leading-none text-white">
                {title}
                {subtitle ? (
                  <span className="font-medium text-white/55"> · {subtitle}</span>
                ) : null}
              </h1>
            </div>
            {onSign ? (
              <button
                type="button"
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold",
                  signOn ? "bg-white text-[#111]" : "bg-white/8 text-white/70 ring-1 ring-white/15",
                )}
                aria-pressed={signOn}
                onClick={() => onSign(!signOn)}
              >
                {signOn ? copy.signOff : copy.signOn}
              </button>
            ) : null}
          </div>
          {onLang && showLangChips ? (
            <div className="mt-3">
              <FarmerLangChips lang={lang} onLang={onLang} />
            </div>
          ) : null}
        </header>

        {signOn && signRail ? (
          <div className="min-h-0 flex-1 overflow-hidden">{signRail}</div>
        ) : (
          <>
            <main
              ref={mainRef}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-6"
            >
              {children}
            </main>
            {action ? (
              <div className="shrink-0 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pb-3 pt-6">
                {action}
              </div>
            ) : null}
          </>
        )}

        {showNav ? (
          <nav
            className="shrink-0 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-1"
            aria-label="Readiness"
          >
            <div className="grid grid-cols-4 rounded-full bg-black/80 px-1 py-1 ring-1 ring-white/12">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTab(item.id)}
                    className={cn(
                      "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-bold",
                      active ? "text-white" : "text-white/40",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full",
                        active && "bg-white text-[#111]",
                        item.id === "alma" && speaking && !active && "text-[#ff7a3d]",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </div>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
