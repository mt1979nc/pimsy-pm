/**
 * Who may set a temporary staff password, and what that write is allowed to record.
 * The plaintext password is returned to the admin once. It is never part of the audit.
 */

import { randomBytes } from "node:crypto";

import { passwordIssue } from "@/lib/password";

const ALLOWED_ACTORS = new Set(["OWNER", "ADMIN"]);

/** Readable alphabet: no 0/O or 1/l, so a password can be handed over aloud. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const GENERATED_LENGTH = 20;

export function generateTemporaryPassword(): string {
  const bytes = randomBytes(GENERATED_LENGTH);
  let out = "";
  for (let i = 0; i < GENERATED_LENGTH; i++) {
    out += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return out;
}

export type TemporaryPasswordAudit = {
  action: "user.temporary_password.set";
  summary: string;
};

export type TemporaryPasswordPlan =
  | { ok: false; error: string }
  | {
      ok: true;
      password: string;
      mustChangePassword: true;
      audit: TemporaryPasswordAudit;
    };

/**
 * OWNER may set a password for any active staff member, including another owner.
 * ADMIN may set one for any active staff member except an owner.
 * Everyone else, including a signed-out caller, is rejected.
 * `password` null means generate one. A typed password uses the same rules as a self-serve change.
 */
export function planTemporaryPassword(input: {
  actor: { id: string; role: string } | null;
  target: { id: string; role: string; email: string; isActive: boolean } | null;
  password: string | null;
}): TemporaryPasswordPlan {
  if (!input.actor) return { ok: false, error: "Sign in required." };
  if (!ALLOWED_ACTORS.has(input.actor.role)) {
    return { ok: false, error: "Only an owner or admin can set a temporary password." };
  }
  if (!input.target) return { ok: false, error: "That person was not found." };
  if (!input.target.isActive) return { ok: false, error: "That person is not an active teammate." };
  if (input.target.role === "CUSTOMER") {
    return { ok: false, error: "Customer contacts cannot take a staff temporary password." };
  }
  if (input.actor.role === "ADMIN" && input.target.role === "OWNER") {
    return { ok: false, error: "An admin cannot set an owner's password." };
  }

  const password = input.password == null ? generateTemporaryPassword() : input.password;
  const issue = passwordIssue(password);
  if (issue) return { ok: false, error: issue };

  const email = input.target.email.trim().toLowerCase();
  return {
    ok: true,
    password,
    mustChangePassword: true,
    audit: {
      action: "user.temporary_password.set",
      summary: `Set temporary password for ${email}`,
    },
  };
}
