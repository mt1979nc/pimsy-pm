import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { archivedModulesEnabled, isArchivedRequestPath } from "@/lib/archived-modules";
import {
  SERVICE_KEY_FORBIDDEN,
  SERVICE_KEY_UNAUTHORIZED,
  serviceKeyGate,
} from "@/lib/service-key";

/**
 * Archived modules return the app 404 unless PATH_ARCHIVED_MODULES is on.
 * The rewrite target calls notFound() so the status is 404 and the URL stays.
 *
 * A matching service key is limited to the allowlist in src/lib/service-key.ts.
 * Every other route returns 403 before session or cron auth runs.
 */
export async function middleware(request: NextRequest) {
  const gate = await serviceKeyGate({
    method: request.method,
    pathname: request.nextUrl.pathname,
    authorization: request.headers.get("authorization"),
    serviceKeyHeader: request.headers.get("x-path-service-key"),
    configuredHash: process.env.PATH_SERVICE_KEY_HASH ?? "",
  });
  if (gate.type === "unauthorized") {
    return NextResponse.json(
      { error: SERVICE_KEY_UNAUTHORIZED },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  if (gate.type === "forbidden") {
    return NextResponse.json(
      { error: SERVICE_KEY_FORBIDDEN },
      { status: 403, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  requestHeaders.set("x-http-method", request.method);
  if (archivedModulesEnabled() || !isArchivedRequestPath(request.nextUrl.pathname)) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/archived-unavailable";
  return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/).*)"],
};
