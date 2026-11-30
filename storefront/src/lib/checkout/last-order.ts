import "server-only";
import { cookies } from "next/headers";

/** What the confirmation page shows; kept for one hour in an httpOnly cookie. */
export interface LastOrder {
  number: string;
  total: number;
  email: string;
  paymentName: string;
}

const COOKIE = "tb_last_order";

export async function writeLastOrder(order: LastOrder): Promise<void> {
  (await cookies()).set(COOKIE, JSON.stringify(order), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/kasse",
    maxAge: 60 * 60,
  });
}

export async function readLastOrder(): Promise<LastOrder | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    const order = JSON.parse(raw) as Partial<LastOrder>;
    return typeof order.number === "string" && typeof order.total === "number"
      ? (order as LastOrder)
      : null;
  } catch {
    return null;
  }
}
