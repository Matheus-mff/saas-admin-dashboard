"use server";

import { AuthError, CredentialsSignin } from "next-auth";

import { signIn } from "@/auth";

export async function login(
  _previousState: string | undefined,
  formData: FormData
): Promise<string | undefined> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      if (error.code === "rate_limited") {
        return "Too many login attempts. Please try again later.";
      }

      if (error.code === "rate_limit_unavailable") {
        return "Login is temporarily unavailable. Please try again later.";
      }

      return "Invalid email or password.";
    }

    if (error instanceof AuthError) {
      return "Unable to sign in. Please try again.";
    }

    throw error;
  }
}
