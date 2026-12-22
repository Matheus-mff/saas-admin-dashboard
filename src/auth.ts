import { createHash } from "node:crypto";
import { compare } from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Ratelimit } from "@upstash/ratelimit";
import { z } from "zod";

import { MAX_EMAIL_LENGTH } from "@/constants/emailRules";
import { USER_ROLES } from "@/constants/userRoles";

import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getClientIdentifier,
  loginAccountRateLimit,
  loginIpRateLimit,
} from "@/lib/rateLimit";

const DEMO_EMAILS = ["admin@email.com", "manager@email.com", "user@email.com"];

class LoginRateLimitError extends CredentialsSignin {
  code = "rate_limited";
}

class LoginRateLimitUnavailableError extends CredentialsSignin {
  code = "rate_limit_unavailable";
}

async function enforceLoginRateLimit(limiter: Ratelimit, identifier: string) {
  const result = await checkRateLimit(limiter, identifier);

  if (result.status === "limited") {
    throw new LoginRateLimitError();
  }

  if (result.status === "unavailable") {
    throw new LoginRateLimitUnavailableError();
  }
}

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(MAX_EMAIL_LENGTH, `Email must contain at most ${MAX_EMAIL_LENGTH} characters.`)
    .pipe(z.email()),
  password: z.string().min(1),
});

const sessionUserSchema = z.object({
  id: z.string().refine((id) => {
    const userId = Number(id);
    return Number.isSafeInteger(userId) && userId > 0;
  }),
  name: z.string(),
  email: z.string(),
  role: z.enum(USER_ROLES),
  workspaceId: z.number().int().positive(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    Credentials({
      credentials: {
        email: {
          label: "Email",
          type: "email",
        },

        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials, request) {
        await enforceLoginRateLimit(loginIpRateLimit, getClientIdentifier(request));

        const parsedCredentials = loginSchema.safeParse(credentials);

        if (!parsedCredentials.success) {
          return null;
        }

        const email = parsedCredentials.data.email.trim().toLowerCase();

        const password = parsedCredentials.data.password;

        if (!DEMO_EMAILS.includes(email)) {
          const accountIdentifier = createHash("sha256").update(email).digest("hex");

          await enforceLoginRateLimit(loginAccountRateLimit, accountIdentifier);
        }

        const user = await prisma.user.findUnique({
          where: {
            email,
          },

          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            passwordHash: true,
            workspaceId: true,
          },
        });

        if (!user?.passwordHash) {
          return null;
        }

        const passwordMatches = await compare(password, user.passwordHash);

        if (!passwordMatches) {
          return null;
        }

        return {
          id: user.id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          workspaceId: user.workspaceId,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      const id = user ? user.id : token.id;

      if (typeof id !== "string") {
        return null;
      }

      const userId = Number(id);

      if (!Number.isSafeInteger(userId) || userId <= 0) {
        return null;
      }

      const currentUser =
        user ??
        (await prisma.user.findUnique({
          where: {
            id: userId,
          },

          select: {
            name: true,
            email: true,
            role: true,
            workspaceId: true,
          },
        }));

      if (!currentUser) {
        return null;
      }

      token.id = userId.toString();
      token.name = currentUser.name;
      token.email = currentUser.email;
      token.role = currentUser.role;
      token.workspaceId = currentUser.workspaceId;

      return token;
    },

    session({ session, token }) {
      const user = sessionUserSchema.parse(token);

      session.user.id = user.id;
      session.user.name = user.name;
      session.user.email = user.email;
      session.user.role = user.role;
      session.user.workspaceId = user.workspaceId;

      return session;
    },
  },
});

export async function getValidatedSession() {
  const session = await auth();

  if (!session) {
    return null;
  }

  const parsedUser = sessionUserSchema.safeParse(session.user);

  if (!parsedUser.success) {
    return null;
  }

  return session;
}
