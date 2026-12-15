import { NextResponse } from "next/server";

import {
  SERVICE_KEY_UNAUTHORIZED,
  bearerToken,
  serviceKeyMatches,
} from "@/lib/service-key";

const JSON_HEADERS = { "Cache-Control": "private, no-store" };

export function serviceError(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: JSON_HEADERS });
}

export function serviceOk(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: JSON_HEADERS });
}

/** Null when the presented key matches PATH_SERVICE_KEY_HASH. Otherwise a 401 response. */
export async function requireServiceKey(req: Request): Promise<NextResponse | null> {
  const header = req.headers.get("x-path-service-key")?.trim() ?? "";
  const presented = header || bearerToken(req.headers.get("authorization")) || "";
  const ok = presented
    ? await serviceKeyMatches(presented, process.env.PATH_SERVICE_KEY_HASH ?? "")
    : false;
  if (!ok) return serviceError(401, SERVICE_KEY_UNAUTHORIZED);
  return null;
}

export async function readJsonObject(
  req: Request,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  const length = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 100_000) {
    return { ok: false, response: serviceError(413, "Body is too large.") };
  }
  let parsed: unknown;
  try {
    parsed = await req.json();
  } catch {
    return { ok: false, response: serviceError(400, "Body must be JSON.") };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, response: serviceError(400, "Body must be a JSON object.") };
  }
  return { ok: true, body: parsed as Record<string, unknown> };
}

/** PATH ids are time-prefix base36 plus random base36. */
export function isServiceId(id: string): boolean {
  return /^[a-z0-9]+$/.test(id);
}

export function finishService<T>(
  result: { ok: true; status: number; body: T } | { ok: false; status: number; error: string },
) {
  if (!result.ok) return serviceError(result.status, result.error);
  return serviceOk(result.body, result.status);
}

export async function runService(route: string, work: () => Promise<NextResponse>) {
  try {
    return await work();
  } catch (err) {
    console.error("service api failed", {
      route,
      message: err instanceof Error ? err.message : "unknown",
    });
    return serviceError(500, "Request failed.");
  }
}
