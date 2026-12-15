/**
 * Who receives site alerts. An org list wins. Otherwise directors, then
 * owners and admins. Specialists are not included unless someone lists them.
 */

import { and, eq, inArray, ne } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getOrgSettings } from "@/lib/notification-prefs";

const LEADERSHIP = ["OWNER", "ADMIN"] as const;

export async function resolveSiteAlertRecipientIds(): Promise<string[]> {
  const org = await getOrgSettings();
  const configured = (org.siteAlertRecipientIds ?? []).map((id) => id.trim()).filter(Boolean);
  if (configured.length > 0) {
    const picked = await db.query.users.findMany({
      where: and(inArray(users.id, configured), eq(users.isActive, true), ne(users.role, "CUSTOMER")),
      columns: { id: true },
    });
    if (picked.length > 0) return picked.map((row) => row.id);
  }

  const directors = await db.query.users.findMany({
    where: and(eq(users.isActive, true), eq(users.isDirector, true), ne(users.role, "CUSTOMER")),
    columns: { id: true },
  });
  if (directors.length > 0) return directors.map((row) => row.id);

  const admins = await db.query.users.findMany({
    where: and(eq(users.isActive, true), inArray(users.role, [...LEADERSHIP])),
    columns: { id: true },
  });
  return admins.map((row) => row.id);
}
