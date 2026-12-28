import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "davomat_admin_session";
export const EMPLOYEE_COOKIE_NAME = "davomat_employee_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 kun

export interface AdminSessionPayload {
  role: "admin";
  sub: string;
  username: string;
  fullName: string;
}

export interface EmployeeSessionPayload {
  role: "employee";
  sub: string;
  username: string;
  fullName: string;
  department: string;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET kamida 16 ta belgidan iborat bo'lishi shart.");
    }
    return new TextEncoder().encode(
      "davomat-dev-only-secret-change-in-production-2026",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signAdminToken(
  payload: Omit<AdminSessionPayload, "role">,
): Promise<string> {
  return new SignJWT({
    role: "admin",
    username: payload.username,
    fullName: payload.fullName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function signEmployeeToken(
  payload: Omit<EmployeeSessionPayload, "role">,
): Promise<string> {
  return new SignJWT({
    role: "employee",
    username: payload.username,
    fullName: payload.fullName,
    department: payload.department,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(
  token: string,
): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      payload.role !== "admin" ||
      typeof payload.sub !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.fullName !== "string"
    ) {
      return null;
    }
    return {
      role: "admin",
      sub: payload.sub,
      username: payload.username,
      fullName: payload.fullName,
    };
  } catch {
    return null;
  }
}

export async function verifyEmployeeToken(
  token: string,
): Promise<EmployeeSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      payload.role !== "employee" ||
      typeof payload.sub !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.fullName !== "string" ||
      typeof payload.department !== "string"
    ) {
      return null;
    }
    return {
      role: "employee",
      sub: payload.sub,
      username: payload.username,
      fullName: payload.fullName,
      department: payload.department,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export async function getEmployeeSession(): Promise<EmployeeSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(EMPLOYEE_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyEmployeeToken(token);
}

const cookieBaseOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
});

export function setAdminSessionCookie(res: NextResponse, token: string): void {
  // Qat'iy ajratish: admin kirganda xodim sessiyasini tozalaymiz
  res.cookies.delete(EMPLOYEE_COOKIE_NAME);
  res.cookies.set(ADMIN_COOKIE_NAME, token, cookieBaseOptions());
}

export function setEmployeeSessionCookie(
  res: NextResponse,
  token: string,
): void {
  // Qat'iy ajratish: xodim kirganda admin sessiyasini tozalaymiz
  res.cookies.delete(ADMIN_COOKIE_NAME);
  res.cookies.set(EMPLOYEE_COOKIE_NAME, token, cookieBaseOptions());
}

export function clearAuthCookies(res: NextResponse): void {
  res.cookies.delete(ADMIN_COOKIE_NAME);
  res.cookies.delete(EMPLOYEE_COOKIE_NAME);
}
