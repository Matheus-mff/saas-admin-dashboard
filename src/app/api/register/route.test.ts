import { beforeEach, describe, it, expect, vi } from "vitest";

import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";

import { POST } from "./route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
    workspace: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/lib/rateLimit", () => ({
  checkRateLimit: vi.fn(),
  getClientIdentifier: vi.fn(() => "test-client"),
  registerRateLimit: {},
}));

const mockCheckRateLimit = vi.mocked(checkRateLimit);

function createRegistrationRequest() {
  return new Request("http://localhost/api/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });
}

describe("Registration rate limiting", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejects requests that exceed the rate limit", async () => {
    mockCheckRateLimit.mockResolvedValue({
      status: "limited",
      retryAfter: 30,
    });

    const response = await POST(createRegistrationRequest());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("30");
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.workspace.create).not.toHaveBeenCalled();
  });

  it("rejects requests when the rate limiter is unavailable", async () => {
    mockCheckRateLimit.mockResolvedValue({
      status: "unavailable",
    });

    const response = await POST(createRegistrationRequest());

    expect(response.status).toBe(503);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.workspace.create).not.toHaveBeenCalled();
  });

  it("continues to form validation when the rate limit allows the request", async () => {
    mockCheckRateLimit.mockResolvedValue({
      status: "allowed",
    });

    const response = await POST(createRegistrationRequest());

    expect(response.status).toBe(400);
  });
});
