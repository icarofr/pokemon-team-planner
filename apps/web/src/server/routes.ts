import { DEFAULT_PUBLIC_ORIGIN } from "@poketeam/core/config";
import { getGameSummary } from "@poketeam/core/games";

const CONTENT_TYPES = new Map<string, string>([
  [".css", "text/css; charset=utf-8"],
  [".gif", "image/gif"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
  [".woff2", "font/woff2"],
  [".xml", "application/xml; charset=utf-8"],
]);

export const SECURITY_HEADERS = {
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
} as const;

export const withSecurityHeaders = (response: Response): Response => {
  const headers = new Headers(response.headers);

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
};

export const isApiRoute = (pathname: string): boolean =>
  pathname === "/rpc" ||
  pathname.startsWith("/rpc/") ||
  pathname === "/openapi.json" ||
  pathname.startsWith("/api/");

export const isDevOnlyRoute = (pathname: string): boolean =>
  pathname === "/__rat" || pathname.startsWith("/__rat/");

export const isHealthRoute = (pathname: string): boolean =>
  pathname === "/healthz" || pathname === "/healthz/";

export const parsePlanGameSlug = (pathname: string): string | undefined => {
  const match = /^\/plan\/(?<game>[a-z0-9_-]+)\/?$/u.exec(pathname);

  return match?.groups?.game;
};

export const isDirectStaticPath = (pathname: string): boolean =>
  pathname.startsWith("/assets/") ||
  pathname.startsWith("/img/") ||
  pathname === "/favicon.ico" ||
  pathname === "/robots.txt" ||
  pathname === "/sitemap.xml";

export const prerenderCandidateFor = (pathname: string): string | undefined => {
  if (pathname === "/") {
    return "index.html";
  }

  if (pathname === "/docs" || pathname === "/docs/") {
    return "docs/index.html";
  }

  const game = parsePlanGameSlug(pathname);

  if (game === undefined || getGameSummary(game) === undefined) {
    return undefined;
  }

  return `plan/${game}/index.html`;
};

export const cacheControlFor = (pathname: string): string => {
  if (pathname.startsWith("/assets/")) {
    return "public, max-age=31536000, immutable";
  }

  if (
    pathname.startsWith("/img/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  ) {
    return "public, max-age=86400";
  }

  return "no-cache";
};

export const contentTypeFor = (extension: string): string =>
  CONTENT_TYPES.get(extension.toLowerCase()) ?? "application/octet-stream";

export const normalizePublicOrigin = (rawOrigin?: string): string => {
  const trimmed = (rawOrigin ?? "").trim().replace(/\/+$/u, "");

  return trimmed.length > 0 ? trimmed : DEFAULT_PUBLIC_ORIGIN;
};

export const requestUrl = (host: string | undefined, path: string): URL =>
  new URL(`http://${host ?? "127.0.0.1:3000"}${path}`);
