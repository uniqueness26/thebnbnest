import { list } from "@vercel/blob";
import { timingSafeEqual } from "node:crypto";
import { GUIDES, parsePath, centralTime } from "../lib/guides.js";

const HEADERS = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Robots-Tag": "noindex, nofollow",
};

function keyOk(given) {
  const want = process.env.GUIDE_LOG_KEY || "";
  if (!want || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request) {
  const url = new URL(request.url);
  const auth = request.headers.get("authorization") || "";
  const given = request.headers.get("x-log-key") || auth.replace(/^Bearer\s+/i, "") || url.searchParams.get("k");
  if (!keyOk(given)) {
    return new Response(JSON.stringify({ error: "Team key needed" }), { status: 401, headers: HEADERS });
  }
  const want = (url.searchParams.get("guide") || "").toLowerCase();
  const rows = [];
  let cursor;
  do {
    const page = await list({ prefix: "guide-visits/", limit: 1000, cursor });
    for (const b of page.blobs) {
      const e = parsePath(b.pathname);
      if (!e || (want && e.guide !== want)) continue;
      rows.push({
        ...e,
        when: centralTime(e.at),
        guideName: (GUIDES[e.guide] || {}).label || e.guide,
        place: [e.city, e.region, e.country].filter(Boolean).join(", ") || "unknown",
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && rows.length < 5000);
  rows.sort((x, y) => (x.at < y.at ? 1 : -1));
  return new Response(JSON.stringify({ count: rows.length, visits: rows }), { status: 200, headers: HEADERS });
}
