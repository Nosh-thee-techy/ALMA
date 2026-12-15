import { type ReactNode } from "react";
import { AppShell } from "@/components/turkana/AppShell";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { useAuth } from "@/lib/auth";

/** Signed-in operators see the desk chrome; public deep links keep RieraaShell. */
export function StageGate({
  children,
  engines,
}: {
  children: ReactNode;
  engines?: string[];
}) {
  const { session } = useAuth();

  if (session) return <AppShell>{children}</AppShell>;
  return <RieraaShell engines={engines}>{children}</RieraaShell>;
}
