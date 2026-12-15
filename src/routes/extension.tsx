import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/turkana/AppShell";
import { ExtensionDesk } from "@/components/turkana/ExtensionDesk";
import { RequireAuth } from "@/lib/require-auth";

export const Route = createFileRoute("/extension")({
  head: () => ({
    meta: [
      { title: "Extension — Juja farms" },
      {
        name: "description",
        content: "Agricultural extension: crops and the farmer action log for Juja farms.",
      },
    ],
  }),
  component: () => (
    <RequireAuth>
      <AppShell showRegion={false}>
        <ExtensionDesk />
      </AppShell>
    </RequireAuth>
  ),
});
