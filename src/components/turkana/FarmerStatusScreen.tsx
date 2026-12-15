import { farmerCopy, type FarmerLang } from "@/lib/farmer-locale";

export function FarmerStatusScreen({
  kind,
  lang,
  message,
  onRetry,
}: {
  kind: "loading" | "error";
  lang: FarmerLang;
  message?: string;
  onRetry?: () => void;
}) {
  const copy = farmerCopy(lang);
  if (kind === "loading") {
    return (
      <div className="flex min-h-[22rem] flex-col justify-center gap-3" role="status" aria-live="polite">
        <p className="text-2xl font-bold tracking-tight">{copy.loadingTitle}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{copy.loadingBody}</p>
      </div>
    );
  }
  return (
    <div className="flex min-h-[22rem] flex-col justify-center gap-4" role="alert">
      <p className="text-2xl font-bold tracking-tight">{copy.errorTitle}</p>
      <p className="text-sm leading-relaxed">{message || copy.errorBody}</p>
      {onRetry ? (
        <button
          type="button"
          className="h-12 w-full rounded-lg bg-primary text-base font-bold text-primary-foreground"
          onClick={onRetry}
        >
          {copy.retry}
        </button>
      ) : null}
    </div>
  );
}
