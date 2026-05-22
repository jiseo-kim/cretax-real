import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_ADSENSE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=not_configured", request.url)
    );
  }

  const redirectUri = `${request.nextUrl.origin}/api/adsense/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/adsense.readonly",
    access_type: "offline",
    prompt: "consent",
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  );
}
