import { NextResponse, type NextRequest } from "next/server";

/** Garde optimiste des espaces privés (Next.js 16 : ex-`middleware`).
 * Le cookie `refresh_token` est vérifié plutôt que `access_token` : si l'access
 * token a expiré, le client API le renouvelle automatiquement avant la requête.
 * L'autorisation réelle est ensuite vérifiée côté backend (RBAC). */
export function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get("refresh_token")?.value;

  if (!refreshToken) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/candidate/:path*", "/rh/:path*", "/admin/:path*"],
};
