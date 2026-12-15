import { farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { cn } from "@/lib/utils";

export type FarmerElmaProject = {
  id: string;
  title: string;
  ward?: string;
  paperLabel?: string;
  fieldLabel?: string;
  plotHelp?: string;
  description?: string;
  mismatch?: boolean;
  unknown?: boolean;
};

export type FarmerElmaPayload = {
  honesty?: string;
  not_ifmis?: boolean;
  projects?: FarmerElmaProject[];
};

export function FarmerElmaCards({
  lang,
  elma,
}: {
  lang: FarmerLang;
  elma?: FarmerElmaPayload | null;
}) {
  const copy = farmerCopy(lang);
  const projects = elma?.projects || [];

  return (
    <section aria-labelledby="farmer-elma" className="space-y-3">
      <div>
        <h2 id="farmer-elma" className="text-base font-bold leading-snug">
          {copy.elmaTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {elma?.honesty || copy.elmaHonesty}
        </p>
      </div>

      {projects.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-4 text-sm leading-relaxed">
          {copy.elmaUnknown}. {copy.elmaHonesty}
        </p>
      ) : (
        <ul className="space-y-3">
          {projects.map((project) => (
            <li key={project.id} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground">{project.ward || "Juja"}</p>
              <h3 className="mt-1 text-base font-bold leading-snug">{project.title}</h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <StatusBox label={copy.elmaPaper} value={project.paperLabel} />
                <StatusBox
                  label={copy.elmaField}
                  value={project.unknown ? copy.elmaUnknown : project.fieldLabel}
                  unknown={project.unknown}
                  mismatch={project.mismatch}
                />
              </div>
              <p className="mt-3 text-xs font-bold">{copy.elmaPlotHelp}</p>
              <p className="mt-1 text-sm leading-relaxed">{project.plotHelp}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StatusBox({
  label,
  value,
  unknown = false,
  mismatch = false,
}: {
  label: string;
  value?: string;
  unknown?: boolean;
  mismatch?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl px-3 py-2.5",
        unknown ? "bg-secondary" : mismatch ? "bg-foreground text-background" : "bg-dust",
      )}
    >
      <p className="text-[11px] font-bold opacity-80">{label}</p>
      <p className="mt-1 text-sm font-bold leading-snug">{value}</p>
    </div>
  );
}
