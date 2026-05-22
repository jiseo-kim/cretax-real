import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const oauthError = request.nextUrl.searchParams.get("error");

  if (oauthError || !code) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=cancelled", request.url)
    );
  }

  const clientId = process.env.GOOGLE_ADSENSE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_ADSENSE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=not_configured", request.url)
    );
  }

  const redirectUri = `${request.nextUrl.origin}/api/adsense/callback`;

  // 1. code → access_token 교환
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=token_failed", request.url)
    );
  }

  const { access_token: accessToken } = await tokenRes.json() as { access_token: string };

  // 2. AdSense 계정 조회
  const accountsRes = await fetch("https://adsense.googleapis.com/v2/accounts", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!accountsRes.ok) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=accounts_failed", request.url)
    );
  }

  const accountsData = await accountsRes.json() as { accounts?: { name: string }[] };
  const accountName = accountsData.accounts?.[0]?.name;

  if (!accountName) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=no_account", request.url)
    );
  }

  // 3. 2025년 수익 조회
  const reportParams = new URLSearchParams({
    dateRange: "CUSTOM",
    "startDate.year": "2025",
    "startDate.month": "1",
    "startDate.day": "1",
    "endDate.year": "2025",
    "endDate.month": "12",
    "endDate.day": "31",
    "metrics": "ESTIMATED_EARNINGS",
  });

  const reportRes = await fetch(
    `https://adsense.googleapis.com/v2/${accountName}/reports:generate?${reportParams}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!reportRes.ok) {
    return NextResponse.redirect(
      new URL("/adsense/result?error=report_failed", request.url)
    );
  }

  const reportData = await reportRes.json() as {
    totals?: { cells?: { value: string }[] };
    headers?: { name: string; currencyCode?: string }[];
  };

  const earningsRaw = reportData.totals?.cells?.[0]?.value ?? "0";
  const earningsAmount = Math.round(parseFloat(earningsRaw));

  return NextResponse.redirect(
    new URL(`/adsense/result?revenue=${earningsAmount}`, request.url)
  );
}
