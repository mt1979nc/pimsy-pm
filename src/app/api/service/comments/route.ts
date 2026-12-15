import { listServiceComments } from "@/lib/service-reads";
import { createServiceComment } from "@/lib/service-writes";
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
  const taskId = new URL(req.url).searchParams.get("taskId") ?? "";
  if (!isServiceId(taskId)) return serviceError(400, "taskId is required.");
  return runService("GET /api/service/comments", async () => {
    const result = await listServiceComments(taskId);
    if (!result) return serviceError(404, "Task not found.");
    return serviceOk(result);
  });
}

export async function POST(req: Request) {
  const denied = await requireServiceKey(req);
  if (denied) return denied;
  const json = await readJsonObject(req);
  if (!json.ok) return json.response;
  return runService("POST /api/service/comments", async () => finishService(await createServiceComment(json.body)));
}
