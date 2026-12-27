import { put } from "@vercel/blob";
import { waitUntil } from "@vercel/functions";
import { GUIDES, driveUrl, visitKind, roughLocation, entryPath } from "../lib/guides.js";

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

function handle(request, logIt) {
  const url = new URL(request.url);
  const name = (url.searchParams.get("g") || "").toLowerCase();
  const guide = GUIDES[name];
  if (!guide) {
    return new Response("This guide link is not active. Please message your host.", {
      status: 404, headers: { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  if (logIt) {
    const entry = {
      at: new Date().toISOString(),
      guide: name,
      kind: visitKind(request.headers.get("user-agent"), url.searchParams.get("t")),
      ...roughLocation(request.headers),
    };
    // Log after the redirect is sent, so the guest never waits on it.
    waitUntil(
      put(entryPath(entry), "1", { access: "private", addRandomSuffix: false, contentType: "text/plain" })
        .catch((err) => console.error("guide log write failed", name, err && err.message)),
    );
  }
  return new Response(null, { status: 302, headers: { ...NO_STORE, Location: driveUrl(guide.driveId) } });
}

export function GET(request) {
  return handle(request, true);
}

export function HEAD(request) {
  return handle(request, false);
}
