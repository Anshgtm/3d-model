import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("Backend open-access routes and signed storage guards", () => {
  const app = createApp();

  it("returns 404 for removed /api/auth endpoints", async () => {
    const removedEndpoints = [
      { method: "post" as const, path: "/api/auth/login" },
      { method: "post" as const, path: "/api/auth/register" },
      { method: "post" as const, path: "/api/auth/logout" },
      { method: "get" as const, path: "/api/auth/me" },
      { method: "get" as const, path: "/api/auth/google" },
    ];

    for (const ep of removedEndpoints) {
      const res = await request(app)[ep.method](ep.path);
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("NOT_FOUND");
    }
  });

  it("allows open access to /api/providers without authentication", async () => {
    const res = await request(app).get("/api/providers");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.providers)).toBe(true);
  });

  it("rejects tampered signed local storage URLs with 403", async () => {
    const res = await request(app).get(
      "/api/uploads/local?key=uploads/test.png&expires=9999999999999&sig=deadbeef"
    );
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("INVALID_SIGNATURE");
  });
});
