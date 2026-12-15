import { patchServiceComment } from "@/lib/service-writes";
import {
  finishService,
  isServiceId,
  readJsonObject,
  requireServiceKey,
  runService,
  serviceError,
} from "@/lib/service-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isServiceId(id)) return serviceError(400, "Unknown comment id.");
  const json = await readJsonObject(req);
  if (!json.ok) return json.response;
  return runService(`PATCH /api/service/comments/${id}`, async () =>
    finishService(await patchServiceComment(id, json.body)),
  );
}
