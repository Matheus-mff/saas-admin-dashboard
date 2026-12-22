import { z } from "zod";

import { MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH } from "@/constants/passwordRules";

export const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must contain at least ${MIN_PASSWORD_LENGTH} characters.`)
  .refine((password) => new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES, {
    message: `Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`,
  });
