"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";

import { getActor } from "@/auth";
import { db } from "@/db";
import { passwordResetTokens, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/password";
import { planTemporaryPassword } from "@/lib/temporary-password";

export type TemporaryPasswordResult = { ok: true; password: string } | { ok: false; error: string };

/**
 * Sets a one-time password for an active teammate.
 * The plaintext is returned to the caller and is not stored, logged, or audited.
 */
export async function setTemporaryPassword(
  userId: string,
  password: string | null,
): Promise<TemporaryPasswordResult> {
  const actor = await getActor();
  const target = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { id: true, role: true, email: true, isActive: true },
  });
  const plan = planTemporaryPassword({
    actor: actor ? { id: actor.id, role: actor.role } : null,
    target: target
      ? { id: target.id, role: target.role, email: target.email, isActive: target.isActive }
      : null,
    password,
  });
  if (!plan.ok) return plan;
  if (!actor || !target) return { ok: false, error: "That person was not found." };

  const passwordHash = await hashPassword(plan.password);
  await db
    .update(users)
    .set({
      passwordHash,
      mustChangePassword: plan.mustChangePassword,
      updatedAt: new Date(),
    })
    .where(eq(users.id, target.id));

  await db
    .delete(passwordResetTokens)
    .where(and(eq(passwordResetTokens.userId, target.id), isNull(passwordResetTokens.usedAt)));

  await audit({
    actor,
    action: plan.audit.action,
    entityType: "user",
    entityId: target.id,
    summary: plan.audit.summary,
  });

  revalidatePath("/settings");
  return { ok: true, password: plan.password };
}
