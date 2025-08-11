// Vercel Edge Function
export default async function handler(request) {
  const TARGET_URL   = "https://www.youtube.com/";
  const FALLBACK_URL = "https://www.google.com/";
  const url = new URL(request.url);

  try {
    const ua  = request.headers.get("user-agent") || "";
    const ref = request.headers.get("referer") || "";
    const xrw = request.headers.get("x-requested-with") || "";
    const geo = request.geo || {};
    const country = String(geo.country || "").toUpperCase();

    // 1) Hard block TikTok/Bytedance
    const isTikTokUA  = /(tiktok|ttwebview|musical\.ly|aweme|capcut)/i.test(ua) || /com\.zhiliaoapp\.musically/i.test(xrw);
    const isTikTokRef = /\btiktok\.com\b/i.test(ref);
    if (isTikTokUA || isTikTokRef) {
      // or: return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
      return Response.redirect(FALLBACK_URL, 302);
    }

    // 2) Bots
    const isBot =
      /\b(bot|crawler|spider|preview|facebookexternalhit|mediapartners|httpclient|urllib|curl|wget|python-requests|apachebench|headless|phantom|puppeteer)\b/i.test(ua)
      || ua.length < 25;

    // 3) Strict phone only
    const isIOSPhone   = /\biPhone\b|\biPod\b/i.test(ua);
    const isAndroidMob = /\bAndroid\b/i.test(ua) && /\bMobile\b/i.test(ua);
    const isTablet     = /\biPad\b|\bAndroid\b(?!.*\bMobile\b)/i.test(ua);
    const isDesktopSig = /\bMacintosh\b|\bWindows NT\b|\bX11\b|\bCrOS\b/i.test(ua);
    const isMobilePhone = (isIOSPhone || isAndroidMob) && !isTablet && !isDesktopSig;

    const isUS = country === "US";
    const pass = isUS && isMobilePhone && !isBot;

    if (url.searchParams.get("debug") === "1") {
      const info = { pass, isUS, isMobilePhone, isIOSPhone, isAndroidMob, isTablet, isDesktopSig, isBot, country, ua, ref };
      return new Response(JSON.stringify(info, null, 2), {
        headers: { "content-type": "application/json", "cache-control": "no-store" }
      });
    }

    if (pass) {
      return Response.redirect(TARGET_URL, 302);
    } else {
      return Response.redirect(FALLBACK_URL, 302);
    }
  } catch (e) {
    if (url.searchParams.get("debug") === "1") {
      return new Response("edge error: " + String(e && (e.stack || e.message || e)), { status: 500 });
    }
    return Response.redirect(FALLBACK_URL, 302);
  }
}
