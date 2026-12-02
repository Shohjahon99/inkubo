import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { get, run } from "./db";
import type { Role } from "./constants";

const COOKIE = "inkubo_session";
const SESSION_DAYS = 30;

export type User = {
  id: number;
  phone: string;
  name: string;
  role: Role;
  region: string;
  incubator_id: number | null;
};

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  run("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", token, userId, expires.toISOString());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token = ?", token);
  jar.delete(COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = get<User & { expires_at: string }>(
    `SELECT u.id, u.phone, u.name, u.role, u.region, u.incubator_id, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
    token,
  );
  if (!user || new Date(user.expires_at) < new Date()) return null;
  return { id: user.id, phone: user.phone, name: user.name, role: user.role, region: user.region, incubator_id: user.incubator_id };
}

/** Sahifa va server action'lar uchun: kirmagan bo'lsa /kirish'ga, ruxsat yo'q bo'lsa /kabinet'ga. */
export async function requireUser(roles?: Role[]): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/kirish");
  if (roles && !roles.includes(user.role)) redirect("/kabinet");
  return user;
}
