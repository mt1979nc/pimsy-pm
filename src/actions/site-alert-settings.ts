"use server";

import { and, eq, inArray, ne } from "drizzle-orm";

import { db } from "@/db";
import { orgSettings, users } from "@/db/schema";
import { requireAdmin } from "@/lib/guard";
import { getOrgSettings } from "@/lib/notification-prefs";

export async function saveSiteAlertRecipients(formData: FormData): Promise<void> {
  await requireAdmin();
  const requested = formData.getAll("recipient").map((value) => String(value)).filter(Boolean);
  const picked =
    requested.length === 0
      ? []
      : await db.query.users.findMany({
          where: and(inArray(users.id, requested), eq(users.isActive, true), ne(users.role, "CUSTOMER")),
          columns: { id: true },
        });
  await getOrgSettings();
  await db
    .update(orgSettings)
    .set({
      siteAlertRecipientIds: picked.length > 0 ? picked.map((row) => row.id) : null,
      updatedAt: new Date(),
    })
    .where(eq(orgSettings.id, "singleton"));
}
