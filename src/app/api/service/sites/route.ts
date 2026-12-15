import { listServiceRoster } from "@/lib/service-reads";
import { requireServiceKey, runService, serviceOk } from "@/lib/service-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  return runService("GET /api/service/sites", async () => serviceOk({ sites: await listServiceRoster() }));
}
