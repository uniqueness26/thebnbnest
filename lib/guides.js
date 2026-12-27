import { randomBytes } from "node:crypto";

// Guest guide links. Each short name opens one Google Drive guide file.
// The Drive files themselves are never changed; only these links point at them.
export const GUIDES = {
  "maverick": { label: "Maverick", driveId: "12FWrCchm9JBKKSyVCxoV1RAzg4uT1giz" },
  "merida-a": { label: "Merida A", driveId: "1Ra4cPt-At4FcqIVfpyqPmuuKYBYjysRE" },
  "merida-b": { label: "Merida B", driveId: "1F8OwacqzlnxJ5NF2VwCvj7OeIDeygnrh" },
  "merida-c": { label: "Merida C", driveId: "1PIS6_CM-1qZ9JUNi0K7e3eys5COrrZfe" },
};

export function driveUrl(driveId) {
  return `https://drive.google.com/file/d/${driveId}/view`;
}

// Link-preview robots (Airbnb, iMessage, WhatsApp, Slack, etc.) fetch a link
// before a person taps it. Their hits are logged as "preview", not as a guest.
const BOT_RE = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|discord|skype|embedly|vkshare|pinterest|linkedin|twitterbot|applebot|google-?(read|structured|inspection)|bingpreview|curl|wget|python-requests|axios|node-fetch|go-http|headless|okhttp|httpclient|postman|insomnia/i;

export function visitKind(userAgent, tag) {
  if (tag === "check") return "check";
  if (!userAgent || BOT_RE.test(userAgent)) return "preview";
  return "guest";
}

function decode(v) {
  if (!v) return "";
  try { return decodeURIComponent(v).slice(0, 80); } catch { return String(v).slice(0, 80); }
}

// City-level location from Vercel's own request headers. The IP address is never stored.
export function roughLocation(headers) {
  return {
    city: decode(headers.get("x-vercel-ip-city")),
    region: decode(headers.get("x-vercel-ip-country-region")),
    country: decode(headers.get("x-vercel-ip-country")),
  };
}

function b64url(s) {
  return Buffer.from(s, "utf8").toString("base64url");
}

// The whole entry is kept in the file name, so reading the log needs only a listing.
export function entryPath(entry) {
  const stamp = entry.at.replace(/[:.]/g, "-");
  const body = b64url(JSON.stringify({ g: entry.guide, k: entry.kind, c: entry.city, r: entry.region, n: entry.country }));
  const rand = randomBytes(6).toString("hex");
  return `guide-visits/${stamp}_${rand}_${body}.txt`;
}

export function parsePath(pathname) {
  const m = /^guide-visits\/([^_]+)_[0-9a-f]+_([A-Za-z0-9_-]+)\.txt$/.exec(pathname);
  if (!m) return null;
  try {
    const d = JSON.parse(Buffer.from(m[2], "base64url").toString("utf8"));
    const at = m[1].replace(/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/, "$1:$2:$3.$4Z");
    return { at, guide: d.g, kind: d.k, city: d.c || "", region: d.r || "", country: d.n || "" };
  } catch {
    return null;
  }
}

export function centralTime(iso) {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/Chicago", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit",
  }) + " CT";
}
