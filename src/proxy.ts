import { NextResponse, type NextRequest } from "next/server";
import { isValidSessionToken, SESSION_COOKIE } from "@/lib/auth";

export function proxy(request: NextRequest) {
  if (isValidSessionToken(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  const login = new URL("/login", request.url);
  return NextResponse.redirect(login);
}

export const config = {
  // Tout est protégé sauf la connexion, les tâches planifiées (protégées par CRON_SECRET) et les fichiers statiques.
  matcher: ["/((?!login|api/cron|_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
