/**
 * Service-key gate. The raw key is never stored. App Service holds
 * PATH_SERVICE_KEY_HASH (sha256 hex). Comparison is constant time.
 *
 * This module does not import the database so middleware can use it.
 */

import { SERVICE_ACTOR } from "@/lib/service-actor-label";

export { SERVICE_ACTOR };

export const SERVICE_KEY_HEADER = "x-path-service-key";
export const SERVICE_KEY_ENV = "PATH_SERVICE_KEY_HASH";
export const SERVICE_KEY_UNAUTHORIZED = "Invalid service key.";
export const SERVICE_KEY_FORBIDDEN = "Service key is not allowed on this route.";

const DUMMY_HASH = "0".repeat(64);

/** Documented allowlist. Dynamic ids are a single path segment. */
export const SERVICE_ROUTES: ReadonlyArray<{ method: string; path: string; purpose: string }> = [
  { method: "GET", path: "/api/service/analytics", purpose: "Read analysis totals" },
  { method: "GET", path: "/api/service/sites", purpose: "Read the engagement roster" },
  { method: "GET", path: "/api/service/roster", purpose: "Read the engagement roster" },
  { method: "GET", path: "/api/service/engagements", purpose: "Read the engagement roster" },
  { method: "GET", path: "/api/service/sites/:id", purpose: "Read one site" },
  { method: "PATCH", path: "/api/service/sites/:id", purpose: "Update site fields" },
  { method: "GET", path: "/api/service/slips", purpose: "Read slips" },
  { method: "POST", path: "/api/service/slips", purpose: "Record a slip" },
  { method: "PATCH", path: "/api/service/slips/:id", purpose: "Update a slip cause or note" },
  { method: "GET", path: "/api/service/comments", purpose: "Read task comments" },
  { method: "POST", path: "/api/service/comments", purpose: "Add a task comment" },
  { method: "PATCH", path: "/api/service/comments/:id", purpose: "Edit a service-key comment" },
];

export function normalizeServicePath(pathname: string): string {
  const path = (pathname.split("?")[0] ?? "/").replace(/\/+$/, "") || "/";
  return path.startsWith("/") ? path : `/${path}`;
}

function pathMatches(pattern: string, pathname: string): boolean {
  const actual = pathname.split("/").filter(Boolean);
  const expected = pattern.split("/").filter(Boolean);
  if (actual.length !== expected.length) return false;
  return expected.every((part, i) => part.startsWith(":") || part === actual[i]);
}

export function isServiceRouteAllowed(method: string, pathname: string): boolean {
  const verb = method.toUpperCase();
  const path = normalizeServicePath(pathname);
  return SERVICE_ROUTES.some((route) => route.method === verb && pathMatches(route.path, path));
}

export function bearerToken(authorization: string | null | undefined): string | null {
  if (!authorization) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(authorization.trim());
  return match?.[1] ?? null;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Constant-time compare of the presented key's sha256 against the configured hex hash. */
export function timingSafeEqualHex(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  const length = Math.max(left.length, right.length, 1);
  let diff = left.length ^ right.length;
  for (let i = 0; i < length; i++) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}

export async function serviceKeyMatches(presented: string, configuredHash: string): Promise<boolean> {
  const digest = await sha256Hex(presented);
  const normalized = configuredHash.trim().toLowerCase();
  const valid = /^[0-9a-f]{64}$/.test(normalized);
  const equal = timingSafeEqualHex(digest, valid ? normalized : DUMMY_HASH);
  return valid && equal;
}

export type ServiceGate = { type: "pass" } | { type: "unauthorized" } | { type: "forbidden" };

/**
 * A matching service key is allowed only on the allowlist.
 * Any other route returns forbidden.
 * A presented X-Path-Service-Key that does not match is unauthorized.
 * A Bearer token that does not match is left for that route's own auth
 * (cron and snapshot secrets stay on their own checks).
 */
export async function serviceKeyGate(input: {
  method: string;
  pathname: string;
  authorization: string | null;
  serviceKeyHeader: string | null;
  configuredHash: string;
}): Promise<ServiceGate> {
  const header = input.serviceKeyHeader?.trim() ?? "";
  const bearer = bearerToken(input.authorization);
  if (header) {
    const ok = await serviceKeyMatches(header, input.configuredHash);
    if (!ok) return { type: "unauthorized" };
    return isServiceRouteAllowed(input.method, input.pathname)
      ? { type: "pass" }
      : { type: "forbidden" };
  }
  if (bearer) {
    const ok = await serviceKeyMatches(bearer, input.configuredHash);
    if (!ok) return { type: "pass" };
    return isServiceRouteAllowed(input.method, input.pathname)
      ? { type: "pass" }
      : { type: "forbidden" };
  }
  return { type: "pass" };
}

export function serviceAuditMetadata(
  route: string,
  changedFields: readonly string[],
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...(extra ?? {}),
    actor: SERVICE_ACTOR,
    route,
    changedFields: [...changedFields],
  };
}
