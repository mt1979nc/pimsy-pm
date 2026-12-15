import { audit } from "@/lib/audit";
import { serviceAuditMetadata } from "@/lib/service-key";

/** Append-only audit row for a service-key write. actor is service:grok-bot, not a user id. */
export async function auditServiceWrite(input: {
  action: string;
  entityType: string;
  entityId: string;
  route: string;
  changedFields: readonly string[];
  summary?: string;
  metadata?: Record<string, unknown>;
}) {
  await audit({
    actor: null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary,
    metadata: serviceAuditMetadata(input.route, input.changedFields, input.metadata),
  });
}
