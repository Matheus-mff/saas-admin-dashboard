import { beforeEach, describe, it, expect, vi } from "vitest";
import type { Session } from "next-auth";

import { getValidatedSession } from "@/auth";
import { prisma } from "@/lib/prisma";

import { PATCH } from "./route";

vi.mock("@/auth", () => ({
  getValidatedSession: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    subscription: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  },
}));

const mockGetValidatedSession = vi.mocked(getValidatedSession);
const mockFindFirst = vi.mocked(prisma.subscription.findFirst);
const mockUpdate = vi.mocked(prisma.subscription.update);

const session: Session = {
  user: {
    id: "1",
    name: "Test Manager",
    email: "manager@example.com",
    role: "Manager",
    workspaceId: 10,
  },
  expires: "2030-01-01T00:00:00.000Z",
};

const subscription = {
  id: 1,
  customerId: 5,
  planId: 2,
  workspaceId: 10,
  status: "Canceled" as const,
  startedAt: new Date("2026-01-01"),
  canceledAt: new Date("2026-02-01"),
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-02-01"),
};

function updateSubscriptionRequest(status: string) {
  const request = new Request("http://localhost/api/subscriptions/1", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  return PATCH(request, {
    params: Promise.resolve({ id: "1" }),
  });
}

describe("Subscription status updates", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockGetValidatedSession.mockResolvedValue(session);
  });

  it("rejects updates from regular users", async () => {
    mockGetValidatedSession.mockResolvedValue({
      ...session,
      user: {
        ...session.user,
        role: "User",
      },
    });

    const response = await updateSubscriptionRequest("Active");

    expect(response.status).toBe(403);
    expect(mockFindFirst).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects subscriptions not found in the current workspace", async () => {
    mockFindFirst.mockResolvedValue(null);

    const response = await updateSubscriptionRequest("Active");

    expect(response.status).toBe(404);
    expect(mockFindFirst).toHaveBeenCalledWith({
      where: {
        id: 1,
        workspaceId: 10,
      },
      select: {
        id: true,
        customerId: true,
      },
    });

    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects updates when another current subscription exists", async () => {
    mockFindFirst.mockResolvedValueOnce(subscription).mockResolvedValueOnce({
      ...subscription,
      id: 2,
      status: "Active",
      canceledAt: null,
    });

    const response = await updateSubscriptionRequest("Active");

    expect(response.status).toBe(409);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("allows reactivation when no conflicting subscription exists", async () => {
    mockFindFirst.mockResolvedValueOnce(subscription).mockResolvedValueOnce(null);

    mockUpdate.mockResolvedValue({
      ...subscription,
      status: "Active",
      canceledAt: null,
    });

    const response = await updateSubscriptionRequest("Active");

    expect(response.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(await response.json()).toMatchObject({
      id: 1,
      status: "Active",
      canceledAt: null,
    });
  });

  it("returns a conflict when the database rejects a duplicate current subscription", async () => {
    mockFindFirst.mockResolvedValueOnce(subscription).mockResolvedValueOnce(null);

    mockUpdate.mockRejectedValueOnce({
      code: "P2002",
    });

    const response = await updateSubscriptionRequest("Active");

    expect(response.status).toBe(409);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(await response.json()).toMatchObject({
      message: "This customer already has an Active or Trialing subscription.",
    });
  });
});
