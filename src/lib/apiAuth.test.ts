import { beforeEach, describe, it, expect, vi } from "vitest";
import type { Session } from "next-auth";

import { getValidatedSession } from "@/auth";

import { requireAuthenticatedUser, requireAdmin, requireManagerOrAdmin } from "@/lib/apiAuth";

vi.mock("@/auth", () => ({
  getValidatedSession: vi.fn(),
}));

const mockGetValidatedSession = vi.mocked(getValidatedSession);

function createSession(role: Session["user"]["role"]): Session {
  return {
    user: {
      id: "1",
      name: "Test User",
      email: "test@example.com",
      role,
      workspaceId: 1,
    },
    expires: "2030-01-01T00:00:00.000Z",
  };
}

describe("API authorization", () => {
  beforeEach(() => {
    mockGetValidatedSession.mockReset();
  });

  it("rejects unauthenticated requests", async () => {
    mockGetValidatedSession.mockResolvedValue(null);

    const authenticated = await requireAuthenticatedUser();
    const admin = await requireAdmin();
    const managerOrAdmin = await requireManagerOrAdmin();

    expect(authenticated.response?.status).toBe(401);
    expect(admin.response?.status).toBe(401);
    expect(managerOrAdmin.response?.status).toBe(401);
  });

  it("allows authenticated users", async () => {
    const session = createSession("User");
    mockGetValidatedSession.mockResolvedValue(session);

    const result = await requireAuthenticatedUser();

    expect(result.response).toBeNull();
    expect(result.session).toEqual(session);
  });

  it("rejects regular users from management operations", async () => {
    mockGetValidatedSession.mockResolvedValue(createSession("User"));

    const admin = await requireAdmin();
    const managerOrAdmin = await requireManagerOrAdmin();

    expect(admin.response?.status).toBe(403);
    expect(managerOrAdmin.response?.status).toBe(403);
  });

  it("allows managers to perform management operations", async () => {
    mockGetValidatedSession.mockResolvedValue(createSession("Manager"));

    const result = await requireManagerOrAdmin();

    expect(result.response).toBeNull();
  });

  it("rejects managers from admin-only operations", async () => {
    mockGetValidatedSession.mockResolvedValue(createSession("Manager"));

    const result = await requireAdmin();

    expect(result.response?.status).toBe(403);
  });

  it("allows admins to perform restricted operations", async () => {
    mockGetValidatedSession.mockResolvedValue(createSession("Admin"));

    const admin = await requireAdmin();
    const managerOrAdmin = await requireManagerOrAdmin();

    expect(admin.response).toBeNull();
    expect(managerOrAdmin.response).toBeNull();
  });
});
