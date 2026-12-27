import { NextResponse, type NextRequest } from "next/server";
import { visitorClient } from "@/lib/supabase/server";

/** Where the link in the sign-in email lands. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await visitorClient();
  const failed = !code || !supabase || (await supabase.auth.exchangeCodeForSession(code)).error;
  // Relative, so it works behind a proxy that changes the host.
  return new NextResponse(null, { status: 303, headers: { location: failed ? "/designs?signin=failed" : "/designs" } });
}
