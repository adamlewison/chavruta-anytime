import { z } from "zod";

/** sendPasscode(email) */
export const sendPasscodeSchema = z.email().max(254);

/** The dev-only sign-in provider (server/auth.ts): any email, normalised. */
export const devSignInSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
