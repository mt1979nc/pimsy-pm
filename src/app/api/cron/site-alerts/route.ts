import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { runDailySiteAlerts } from "@/lib/run-site-alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function cronSecret(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  const bearer = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (bearer?.[1]) return bearer[1].trim();
  return req.headers.get("x-cron-secret")?.trim() || null;
}

/** Daily site alerts. Run after the morning Dock ingest. Bearer CRON_SECRET. */
async function handle(req: Request) {
  const configured = env.CRON_SECRET.trim();
  const offered = cronSecret(req);
  if (!configured || !offered || offered !== configured) {
    return new NextResponse("Not found", { status: 404 });
  }
  const result = await runDailySiteAlerts();
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}
