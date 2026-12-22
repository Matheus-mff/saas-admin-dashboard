import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";

import { MAX_EMAIL_LENGTH } from "@/constants/emailRules";

import { newPasswordSchema } from "@/lib/passwordValidation";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIdentifier, registerRateLimit } from "@/lib/rateLimit";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(100, "Name is too long."),

    email: z
      .string()
      .trim()
      .max(MAX_EMAIL_LENGTH, `Email must contain at most ${MAX_EMAIL_LENGTH} characters.`)
      .pipe(
        z.email({
          error: "Please enter a valid email.",
        })
      ),

    workspaceName: z
      .string()
      .trim()
      .min(2, "Workspace name must contain at least 2 characters.")
      .max(100, "Workspace name is too long."),

    password: newPasswordSchema,

    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function POST(request: Request) {
  const rateLimit = await checkRateLimit(registerRateLimit, getClientIdentifier(request));

  if (rateLimit.status === "unavailable") {
    return NextResponse.json(
      { message: "Registration is temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }

  if (rateLimit.status === "limited") {
    return NextResponse.json(
      { message: "Too many registration attempts. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": rateLimit.retryAfter.toString(),
        },
      }
    );
  }

  try {
    const body: unknown = await request.json();

    const parsedBody = registerSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        {
          message: parsedBody.error.issues[0]?.message ?? "Invalid registration data.",
        },
        {
          status: 400,
        }
      );
    }

    const name = parsedBody.data.name;
    const email = parsedBody.data.email.trim().toLowerCase();
    const workspaceName = parsedBody.data.workspaceName;
    const password = parsedBody.data.password;

    const existingUser = await prisma.user.findUnique({
      where: {
        email,
      },

      select: {
        id: true,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          message: "An account with this email already exists.",
        },
        {
          status: 409,
        }
      );
    }

    const passwordHash = await hash(password, 12);

    await prisma.workspace.create({
      data: {
        name: workspaceName,

        users: {
          create: {
            name,
            email,
            passwordHash,
            role: "Admin",
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Account created successfully.",
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        {
          message: "An account with this email already exists.",
        },
        {
          status: 409,
        }
      );
    }

    console.error("POST /api/register failed:", error);

    return NextResponse.json(
      {
        message: "Unable to create account.",
      },
      {
        status: 500,
      }
    );
  }
}
