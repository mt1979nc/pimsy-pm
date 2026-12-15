import { getServiceSite } from "@/lib/service-reads";
import { applyServiceSitePatch } from "@/lib/service-writes";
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

async function siteId(params: Promise<{ id: string }>) {
  const { id } = await params;
  return isServiceId(id) ? id : null;
}

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  const id = await siteId(context.params);
  if (!id) return serviceError(400, "Unknown site id.");
  return runService(`GET /api/service/sites/${id}`, async () => {
    const site = await getServiceSite(id);
    if (!site) return serviceError(404, "Site not found.");
    return serviceOk({ site });
  });
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  const id = await siteId(context.params);
  if (!id) return serviceError(400, "Unknown site id.");
  const json = await readJsonObject(req);
  if (!json.ok) return json.response;
  return runService(`PATCH /api/service/sites/${id}`, async () => finishService(await applyServiceSitePatch(id, json.body)));
}
