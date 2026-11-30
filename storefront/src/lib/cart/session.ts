import "server-only";
import { cookies } from "next/headers";

/**
 * Shopware identifies a visitor's cart by a context token. We keep it in an
 * httpOnly cookie, so client-side scripts cannot read it.
 */
const COOKIE = "tb_context";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function readContextToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE)?.value;
}

/** Only callable from Server Actions and Route Handlers. */
export async function writeContextToken(token: string): Promise<void> {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

/** Ends the visitor's Shopware session (after an order the next cart starts fresh). */
export async function clearContextToken(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
