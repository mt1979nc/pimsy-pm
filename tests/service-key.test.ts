import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { NextRequest } from "next/server";

import { GET as getAnalytics } from "@/app/api/service/analytics/route";
import { isArchivedRequestPath } from "@/lib/archived-modules";
import { middleware } from "@/middleware";
import {
  SERVICE_ACTOR,
  SERVICE_KEY_ENV,
  SERVICE_ROUTES,
  isServiceRouteAllowed,
  serviceAuditMetadata,
  serviceKeyGate,
  serviceKeyMatches,
  sha256Hex,
} from "@/lib/service-key";
import { parseSitePatch } from "@/lib/service-site-patch";

const KEY = "test-service-key-not-a-secret";

describe("service key allowlist", () => {
  it("allows the documented reads and routine updates", () => {
    expect(isServiceRouteAllowed("GET", "/api/service/analytics")).toBe(true);
    expect(isServiceRouteAllowed("GET", "/api/service/sites")).toBe(true);
    expect(isServiceRouteAllowed("GET", "/api/service/roster")).toBe(true);
    expect(isServiceRouteAllowed("GET", "/api/service/engagements")).toBe(true);
    expect(isServiceRouteAllowed("GET", "/api/service/sites/abc123")).toBe(true);
    expect(isServiceRouteAllowed("PATCH", "/api/service/sites/abc123")).toBe(true);
    expect(isServiceRouteAllowed("GET", "/api/service/slips")).toBe(true);
    expect(isServiceRouteAllowed("POST", "/api/service/slips")).toBe(true);
    expect(isServiceRouteAllowed("PATCH", "/api/service/slips/abc123")).toBe(true);
    expect(isServiceRouteAllowed("GET", "/api/service/comments")).toBe(true);
    expect(isServiceRouteAllowed("POST", "/api/service/comments")).toBe(true);
    expect(isServiceRouteAllowed("PATCH", "/api/service/comments/abc123")).toBe(true);
  });

  it("rejects deletes, admin, auth, and other routes", () => {
    expect(isServiceRouteAllowed("DELETE", "/api/service/sites/abc123")).toBe(false);
    expect(isServiceRouteAllowed("POST", "/api/service/analytics")).toBe(false);
    expect(isServiceRouteAllowed("GET", "/api/service/sites/abc123/tasks")).toBe(false);
    expect(isServiceRouteAllowed("GET", "/api/cron/customer-digest")).toBe(false);
    expect(isServiceRouteAllowed("GET", "/api/auth/session")).toBe(false);
    expect(isServiceRouteAllowed("PATCH", "/api/service/users/abc")).toBe(false);
    expect(isServiceRouteAllowed("POST", "/api/admin/users")).toBe(false);
    expect(isServiceRouteAllowed("GET", "/api/prism/snapshot")).toBe(false);
  });
});

describe("service key comparison", () => {
  it("matches only the sha256 of the presented key", async () => {
    const hash = await sha256Hex(KEY);
    expect(hash).toHaveLength(64);
    expect(await serviceKeyMatches(KEY, hash)).toBe(true);
    expect(await serviceKeyMatches(KEY, hash.toUpperCase())).toBe(true);
    expect(await serviceKeyMatches("other-key", hash)).toBe(false);
    expect(await serviceKeyMatches(KEY, "")).toBe(false);
    expect(await serviceKeyMatches(KEY, "abcd")).toBe(false);
    expect(await serviceKeyMatches("", hash)).toBe(false);
  });

  it("tags writes as the service actor", () => {
    expect(SERVICE_ACTOR).toBe("service:grok-bot");
    expect(SERVICE_KEY_ENV).toBe("PATH_SERVICE_KEY_HASH");
    expect(serviceAuditMetadata("POST /api/service/comments", ["body", "visibility"], { taskId: "t1" })).toEqual({
      taskId: "t1",
      actor: "service:grok-bot",
      route: "POST /api/service/comments",
      changedFields: ["body", "visibility"],
    });
  });
});

describe("service key gate", () => {
  it("forbids a matching key off the allowlist and accepts it on the allowlist", async () => {
    const hash = await sha256Hex(KEY);
    const forbidden = await serviceKeyGate({
      method: "POST",
      pathname: "/api/cron/customer-digest",
      authorization: `Bearer ${KEY}`,
      serviceKeyHeader: null,
      configuredHash: hash,
    });
    expect(forbidden).toEqual({ type: "forbidden" });

    const allowed = await serviceKeyGate({
      method: "GET",
      pathname: "/api/service/analytics",
      authorization: null,
      serviceKeyHeader: KEY,
      configuredHash: hash,
    });
    expect(allowed).toEqual({ type: "pass" });
  });

  it("does not treat a different bearer as the service key", async () => {
    const hash = await sha256Hex(KEY);
    const cron = await serviceKeyGate({
      method: "POST",
      pathname: "/api/cron/customer-digest",
      authorization: "Bearer cron-secret",
      serviceKeyHeader: null,
      configuredHash: hash,
    });
    expect(cron).toEqual({ type: "pass" });
  });

  it("rejects a bad X-Path-Service-Key", async () => {
    const hash = await sha256Hex(KEY);
    const bad = await serviceKeyGate({
      method: "GET",
      pathname: "/api/service/sites",
      authorization: null,
      serviceKeyHeader: "nope",
      configuredHash: hash,
    });
    expect(bad).toEqual({ type: "unauthorized" });
  });
});

describe("middleware", () => {
  it("returns 401 on a service route when the key is missing", async () => {
    const response = await getAnalytics(new Request("http://localhost/api/service/analytics"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Invalid service key." });
  });

  it("returns 403 when the service key hits cron", async () => {
    const previous = process.env.PATH_SERVICE_KEY_HASH;
    process.env.PATH_SERVICE_KEY_HASH = await sha256Hex(KEY);
    try {
      const response = await middleware(
        new NextRequest("http://localhost/api/cron/customer-digest", {
          method: "POST",
          headers: { authorization: `Bearer ${KEY}` },
        }),
      );
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: "Service key is not allowed on this route." });
    } finally {
      if (previous === undefined) delete process.env.PATH_SERVICE_KEY_HASH;
      else process.env.PATH_SERVICE_KEY_HASH = previous;
    }
  });

  it("leaves a normal request alone", async () => {
    const response = await middleware(new NextRequest("http://localhost/api/cron/customer-digest"));
    expect(response.status).not.toBe(403);
    expect(response.status).not.toBe(401);
  });

  it("keeps My sites open for a normal sign-in and closed to the service key", async () => {
    expect(isArchivedRequestPath("/my-sites")).toBe(false);
    expect(isArchivedRequestPath("/new-sites")).toBe(false);
    expect(isArchivedRequestPath("/api/service/sites")).toBe(false);

    const home = await middleware(new NextRequest("http://localhost/my-sites"));
    expect(home.status).not.toBe(401);
    expect(home.status).not.toBe(403);

    const hash = await sha256Hex(KEY);
    const previous = process.env.PATH_SERVICE_KEY_HASH;
    process.env.PATH_SERVICE_KEY_HASH = hash;
    try {
      const blocked = await middleware(
        new NextRequest("http://localhost/my-sites", {
          headers: { "x-path-service-key": KEY },
        }),
      );
      expect(blocked.status).toBe(403);

      const allowed = await serviceKeyGate({
        method: "GET",
        pathname: "/api/service/sites",
        authorization: `Bearer ${KEY}`,
        serviceKeyHeader: null,
        configuredHash: hash,
      });
      expect(allowed).toEqual({ type: "pass" });
    } finally {
      if (previous === undefined) delete process.env.PATH_SERVICE_KEY_HASH;
      else process.env.PATH_SERVICE_KEY_HASH = previous;
    }
  });
});

describe("site patch allowlist", () => {
  it("rejects role, archive, and delete fields", () => {
    const result = parseSitePatch({ role: "OWNER", archivedAt: "2026-12-15" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/Unknown fields: archivedAt, role/);
  });

  it("accepts a routine site field", () => {
    const result = parseSitePatch({ health: "YELLOW", city: "Austin" });
    expect(result).toEqual({ ok: true, patch: { health: "YELLOW", city: "Austin" } });
  });
});

describe("service docs and the read-only script", () => {
  it("documents every allowed route and the hash env var", () => {
    const docs = readFileSync(resolve(process.cwd(), "docs/service-api.md"), "utf8");
    expect(docs).toMatch(/PATH_SERVICE_KEY_HASH/);
    expect(docs).toMatch(/service:grok-bot/);
    expect(docs).toMatch(/X-Path-Service-Key/);
    for (const route of SERVICE_ROUTES) {
      expect(docs).toContain(`${route.method} ${route.path}`);
    }
  });

  it("keeps the read-only role script free of a password literal", () => {
    const sql = readFileSync(resolve(process.cwd(), "scripts/db/create-readonly-role.sql"), "utf8");
    expect(sql).toMatch(/path_readonly/);
    expect(sql).toMatch(/:'ro_password'/);
    expect(sql).toMatch(/default_transaction_read_only/);
    expect(sql).toMatch(/GRANT CONNECT ON DATABASE pimsy/);
    expect(sql).toMatch(/GRANT USAGE ON SCHEMA public/);
    expect(sql).toMatch(/GRANT SELECT ON ALL TABLES IN SCHEMA public/);
    expect(sql).toMatch(/GRANT SELECT ON ALL SEQUENCES IN SCHEMA public/);
    expect(sql).toMatch(/ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES/);
    expect(sql).toMatch(/REVOKE INSERT, UPDATE, DELETE, TRUNCATE/);
    expect(sql).not.toMatch(/GRANT\s+(INSERT|UPDATE|DELETE|TRUNCATE)\b/);
    expect(sql).not.toMatch(/PASSWORD\s+'[^'%]/);
  });
});
