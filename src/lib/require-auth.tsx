import { useAuth } from "@/lib/auth";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

/** Wrap operator pages — guests sign in, then see the desk. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready || session) return;
    try {
      if (sessionStorage.getItem("alma.leave-desk") === "1") {
        sessionStorage.removeItem("alma.leave-desk");
        void navigate({ to: "/" });
        return;
      }
    } catch {
      // ignore storage errors
    }
    void navigate({ to: "/login" });
  }, [ready, session, navigate]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!session) return null;
  return <>{children}</>;
}
