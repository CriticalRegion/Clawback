import { NextResponse, type NextRequest } from "next/server";

// Lets the Lovable frontend (another origin) call /api/*. Webhook and admin routes keep their own checks:
// CORS only decides whether a browser may read the answer; ADMIN_TOKEN and the CREEM signature still guard writes.
const ALLOWED = /^https:\/\/([a-z0-9-]+\.)*(lovable\.app|lovableproject\.com|lovable\.dev)$|^http:\/\/localhost(:\d+)?$/;

function cors(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED.test(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "content-type,x-admin-token,x-participant-secret",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

export function middleware(req: NextRequest) {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: h });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(h)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: "/api/:path*" };
