import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  EMPLOYEE_COOKIE_NAME,
  verifyAdminToken,
  verifyEmployeeToken,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const employeeToken = request.cookies.get(EMPLOYEE_COOKIE_NAME)?.value;

  const adminSession = adminToken ? await verifyAdminToken(adminToken) : null;
  const employeeSession = employeeToken
    ? await verifyEmployeeToken(employeeToken)
    : null;

  if (pathname === "/login") {
    if (adminSession) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    if (employeeSession) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (adminSession) {
      return NextResponse.next();
    }
    if (employeeSession) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/") {
    if (employeeSession) {
      return NextResponse.next();
    }
    if (adminSession) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*"],
};
