import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description");
  const next = searchParams.get("next") ?? "/dashboard";
  const redirectPath = next.startsWith("/") ? next : "/dashboard";

  if (oauthError) {
    const message = oauthErrorDescription ?? oauthError;
    return NextResponse.redirect(`${origin}/auth?error=oauth&message=${encodeURIComponent(message)}`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${redirectPath}`);
    }

    return NextResponse.redirect(`${origin}/auth?error=oauth&message=${encodeURIComponent(error.message)}`);
  }

  return NextResponse.redirect(`${origin}/auth?error=oauth&message=${encodeURIComponent("No OAuth code was returned. Check your provider redirect URL.")}`);
}
