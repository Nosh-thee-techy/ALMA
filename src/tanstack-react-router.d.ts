declare module "@tanstack/react-router" {
  import type { ComponentType, ReactNode } from "react";

  export const Link: ComponentType<any>;
  export const Outlet: ComponentType<{ children?: ReactNode }>;
  export const HeadContent: ComponentType;
  export const Scripts: ComponentType;

  export function useRouterState<T>(opts: { select: (state: any) => T }): T;
  export function useNavigate(): (opts: { to: string } & Record<string, unknown>) => unknown;
  export function useRouter(): { invalidate: () => unknown } & Record<string, unknown>;

  export function createRootRouteWithContext<TCtx = unknown>(): (opts: any) => any;
  export function createFileRoute(path: string): (opts?: any) => any;
  export function createRouter(opts: any): any;
  export function redirect(opts: any): any;
}
