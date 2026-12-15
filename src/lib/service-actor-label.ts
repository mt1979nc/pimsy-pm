/**
 * Display label for a service-key actor. Safe to import from client components:
 * no database, no key material.
 */

/** Audit tag for the Grok Bot service key. Not a user id. */
export const SERVICE_ACTOR = "service:grok-bot";

export function serviceActorLabel(tag: string | null | undefined): string {
  const raw = (tag ?? "").trim();
  const name = raw.startsWith("service:") ? raw.slice("service:".length) : raw;
  const words = name.split(/[-_\s]+/).filter(Boolean);
  if (words.length === 0) return "Service";
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}
