import { z } from "zod";

/**
 * Client-side form rules. They mirror the API DTOs in
 * backend/src/modules/identity/dto (login, mfa-verify, device-verify,
 * password-reset, accept-invite) so people get feedback before a round trip.
 * The API stays the source of truth.
 */

/** bcrypt only uses the first 72 bytes, so the API rejects longer passwords. */
export const MAX_PASSWORD_LENGTH = 72;

/** Shape of the password policy the API returns on the invite and reset pages. */
export type PasswordRules = {
  minLength: number;
  requireNumber: boolean;
  requireSymbol: boolean;
  requireMixedCase: boolean;
};

const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address."));

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, "Enter your password.")
    .min(8, "Password must be at least 8 characters."),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailField });
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

/** Authenticator app or recovery code (mfa-verify.dto.ts). */
export const authenticatorCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, "Enter the 6-digit code or a recovery code.")
    .max(20, "That code is too long."),
});

/** Code emailed for a new device (device-verify.dto.ts). */
export const deviceCodeSchema = z.object({
  code: z.string().trim().length(6, "Enter the 6-digit code we emailed you."),
});
export type CodeFormValues = { code: string };

/** Builds the password rule from the company's policy; without one, the API's base rule. */
export function passwordSchema(policy: PasswordRules | null) {
  const minLength = policy?.minLength ?? 8;
  let schema = z
    .string()
    .min(minLength, `Use at least ${minLength} characters.`)
    .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`);
  if (policy?.requireNumber) {
    schema = schema.regex(/\d/, "Include a number.");
  }
  if (policy?.requireSymbol) {
    schema = schema.regex(/[^A-Za-z0-9]/, "Include a symbol.");
  }
  if (policy?.requireMixedCase) {
    schema = schema
      .regex(/[a-z]/, "Include a lowercase letter.")
      .regex(/[A-Z]/, "Include an uppercase letter.");
  }
  return schema;
}

export type PasswordFormValues = { password: string; confirmPassword: string };

/** New password plus a matching confirmation (reset and invite pages). */
export function passwordWithConfirmSchema(policy: PasswordRules | null) {
  return z
    .object({
      password: passwordSchema(policy),
      confirmPassword: z.string().min(1, "Re-enter your password."),
    })
    .refine((values) => values.password === values.confirmPassword, {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    });
}
