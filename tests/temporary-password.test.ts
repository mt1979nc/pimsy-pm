import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  afterTemporaryPasswordSignIn,
  CAPACITY_VIEWER_ROLE,
  staffGateAfterSignIn,
} from "@/lib/capacity-viewer";
import { afterForcedPasswordChange } from "@/lib/day-to-day";
import { passwordIssue } from "@/lib/password";
import { generateTemporaryPassword, planTemporaryPassword } from "@/lib/temporary-password";

const anna = {
  id: "anna",
  role: "CAPACITY_VIEWER",
  email: "Anna@PimsyEHR.com",
  isActive: true,
};

function plan(actorRole: string | null, targetRole = "CAPACITY_VIEWER", password: string | null = "temporary-pass") {
  return planTemporaryPassword({
    actor: actorRole ? { id: "actor", role: actorRole } : null,
    target: { ...anna, role: targetRole },
    password,
  });
}

describe("temporary password authorization", () => {
  it("allows an owner or admin and rejects everyone else", () => {
    expect(plan("OWNER").ok).toBe(true);
    expect(plan("ADMIN").ok).toBe(true);
    for (const role of ["MEMBER", "SPECIALIST", "CAPACITY_VIEWER", "CUSTOMER", "MANAGER"]) {
      const result = plan(role);
      expect(result.ok, role).toBe(false);
      if (result.ok) continue;
      expect(result.error).toMatch(/owner or admin/i);
    }
    const signedOut = plan(null);
    expect(signedOut.ok).toBe(false);
    if (!signedOut.ok) expect(signedOut.error).toMatch(/sign in/i);
  });

  it("stops an admin from setting an owner's password and lets an owner do it", () => {
    const admin = plan("ADMIN", "OWNER");
    expect(admin.ok).toBe(false);
    if (!admin.ok) expect(admin.error).toMatch(/owner/i);

    const owner = plan("OWNER", "OWNER", "owner-choice-1");
    expect(owner.ok).toBe(true);
  });

  it("rejects a customer target and an inactive teammate", () => {
    const customer = plan("OWNER", "CUSTOMER");
    expect(customer.ok).toBe(false);
    const inactive = planTemporaryPassword({
      actor: { id: "actor", role: "ADMIN" },
      target: { ...anna, isActive: false },
      password: "temporary-pass",
    });
    expect(inactive.ok).toBe(false);
  });
});

describe("temporary password validation and the forced change", () => {
  it("uses the same password rules and can generate a strong one", () => {
    const short = plan("OWNER", "MEMBER", "short");
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error).toBe(passwordIssue("short"));

    const generated = generateTemporaryPassword();
    expect(passwordIssue(generated)).toBeNull();
    expect(generated.length).toBeGreaterThanOrEqual(16);
    const planned = plan("ADMIN", "CAPACITY_VIEWER", null);
    expect(planned.ok).toBe(true);
    if (!planned.ok) return;
    expect(passwordIssue(planned.password)).toBeNull();
    expect(planned.mustChangePassword).toBe(true);
  });

  it("sets mustChangePassword and keeps the password out of the audit", () => {
    const result = plan("OWNER", "CAPACITY_VIEWER", "handed-over-pass");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.mustChangePassword).toBe(true);
    expect(result.audit.action).toBe("user.temporary_password.set");
    expect(result.audit.summary).toBe("Set temporary password for anna@pimsyehr.com");
    expect(result.audit.summary).not.toContain(result.password);
    expect(JSON.stringify(result.audit)).not.toContain(result.password);
  });

  it("writes the hash, the forced-change flag, and clears unused reset tokens", () => {
    const action = readFileSync(resolve(process.cwd(), "src/actions/temporary-password.ts"), "utf8");
    expect(action).toMatch(/hashPassword\(plan\.password\)/);
    expect(action).toMatch(/mustChangePassword:\s*plan\.mustChangePassword/);
    expect(action).toMatch(/passwordResetTokens/);
    expect(action).toMatch(/isNull\(passwordResetTokens\.usedAt\)/);
    expect(action).toMatch(/summary:\s*plan\.audit\.summary/);
    expect(action).not.toMatch(/metadata:\s*\{[^}]*password/);
    expect(action).not.toMatch(/console\.(log|info|debug)/);
  });
});

describe("capacity viewer temporary password sign-in", () => {
  it("sends them through change-password and then only to Team capacity", () => {
    expect(afterTemporaryPasswordSignIn()).toBe("/change-password");
    expect(afterForcedPasswordChange(CAPACITY_VIEWER_ROLE)).toBe("/management/capacity");

    expect(
      staffGateAfterSignIn({
        role: CAPACITY_VIEWER_ROLE,
        mustChangePassword: true,
        pathname: "/management/capacity",
      }),
    ).toBe("/change-password");
    expect(
      staffGateAfterSignIn({
        role: CAPACITY_VIEWER_ROLE,
        mustChangePassword: true,
        pathname: "/settings",
      }),
    ).toBe("/change-password");
    expect(
      staffGateAfterSignIn({
        role: CAPACITY_VIEWER_ROLE,
        mustChangePassword: true,
        pathname: "/change-password",
      }),
    ).toBeNull();

    expect(
      staffGateAfterSignIn({
        role: CAPACITY_VIEWER_ROLE,
        mustChangePassword: false,
        pathname: "/management/capacity",
      }),
    ).toBeNull();
    expect(
      staffGateAfterSignIn({
        role: CAPACITY_VIEWER_ROLE,
        mustChangePassword: false,
        pathname: "/settings",
      }),
    ).toBe("/management/capacity");
    expect(
      staffGateAfterSignIn({
        role: CAPACITY_VIEWER_ROLE,
        mustChangePassword: false,
        pathname: "/management/forecast",
      }),
    ).toBe("/management/capacity");
  });

  it("keeps the viewer's own password change on the allowed action", () => {
    const auth = readFileSync(resolve(process.cwd(), "src/actions/auth.ts"), "utf8");
    expect(auth).toMatch(/export async function changeOwnPassword/);
    expect(auth).toMatch(/const actor = await requireUser\(\)/);
    expect(auth).toMatch(/afterForcedPasswordChange\(user\.role\)/);
    expect(auth).toMatch(/afterTemporaryPasswordSignIn\(\)/);
    const layout = readFileSync(resolve(process.cwd(), "src/app/(app)/layout.tsx"), "utf8");
    expect(layout).toMatch(/staffGateAfterSignIn/);
  });
});
