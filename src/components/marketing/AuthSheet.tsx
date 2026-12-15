import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AlmaLogo } from "@/components/turkana/AlmaLogo";

export function AuthSheet({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="rieraa-auth-sheet grid min-h-dvh lg:grid-cols-[minmax(28rem,46%)_minmax(0,1fr)]">
      <div className="flex flex-col bg-[#efe6d4]">
        <header className="flex items-center gap-3 bg-[#17324a] px-6 py-5 text-[#f3ead8] sm:px-10">
          <Link to="/" className="shrink-0 text-inherit">
            <AlmaLogo className="h-12 w-12 rounded-sm object-cover ring-1 ring-white/25" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-poster)] text-3xl font-bold leading-none sm:text-[2.15rem]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-snug text-[#f3ead8]/85">{subtitle}</p>
          </div>
        </header>

        <div className="flex flex-1 flex-col justify-center px-6 py-8 sm:px-10 lg:px-12">
          <div className="w-full rounded-[2px] border-2 border-[#17324a]/25 bg-[#f7f1e4] p-6 shadow-[0_14px_36px_rgb(28_25_20_/_0.14)] sm:p-9">
            {children}
            <div className="mt-6 border-t border-[#c9bba3] pt-5 text-sm leading-relaxed text-[#1c1914]/80">
              {footer}
            </div>
          </div>
          <p className="mt-6 text-sm text-[#1c1914]/70">
            <Link to="/" className="font-semibold text-[#17324a] underline underline-offset-4">
              Back to Rieraa
            </Link>
          </p>
        </div>
      </div>

      <figure className="relative order-first min-h-[12rem] overflow-hidden border-b border-[#c9bba3] lg:order-none lg:min-h-dvh lg:border-b-0 lg:border-l">
        <img
          src="/rieraa-basin-map.jpg"
          alt="Illustrated Omo River flowing from the Ethiopian highlands into Lake Turkana."
          width={1280}
          height={720}
          className="h-full w-full object-cover object-[center_42%]"
        />
        <figcaption className="absolute bottom-4 left-4 right-4 bg-[#17324a]/90 px-4 py-3 text-sm leading-snug text-[#f3ead8]">
          Desk for first-line responders and agricultural organizations. Farmers use Readiness — not
          this form.
        </figcaption>
      </figure>
    </div>
  );
}

export const authFieldClass =
  "h-12 w-full border border-[#c9bba3] bg-white px-3.5 text-base text-[#1c1914] outline-none focus:border-[#17324a] focus:ring-2 focus:ring-[#17324a]";
