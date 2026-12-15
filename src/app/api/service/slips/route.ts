import { listServiceSlips } from "@/lib/service-reads";
import { createServiceSlip } from "@/lib/service-writes";
import {
  finishService,
  isServiceId,
  readJsonObject,
  requireServiceKey,
  runService,
  serviceError,
  serviceOk,
} from "@/lib/service-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  const projectId = new URL(req.url).searchParams.get("projectId");
  if (projectId && !isServiceId(projectId)) return serviceError(400, "Unknown project id.");
  return runService("GET /api/service/slips", async () => {
    const slips = await listServiceSlips(projectId ?? undefined);
    if (slips === null) return serviceError(404, "Site not found.");
    return serviceOk({ slips });
  });
}

export async function POST(req: Request) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  const json = await readJsonObject(req);
  if (!json.ok) return json.response;
  return runService("POST /api/service/slips", async () => finishService(await createServiceSlip(json.body)));
}
