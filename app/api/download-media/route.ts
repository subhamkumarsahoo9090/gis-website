import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const MAX_BYTES = 512 * 1024 * 1024;

function blockedHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "metadata.google.internal" || host.endsWith(".metadata.google.internal")) return true;
  const parts = host.split(".").map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    if (a === 169 && b === 254) return true;
    if (a === 0) return true;
  }
  return false;
}

function safeName(url: URL, contentType: string) {
  const raw = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "media");
  let name = raw.replace(/[^\w.\- ()]+/g, "_").slice(0, 120) || "media";
  if (!/\.[a-z0-9]{2,5}$/i.test(name)) {
    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
        ? "webp"
        : contentType.includes("gif")
          ? "gif"
          : contentType.includes("webm")
            ? "webm"
            : contentType.includes("quicktime")
              ? "mov"
              : contentType.includes("video")
                ? "mp4"
                : "jpg";
    name = `${name}.${ext}`;
  }
  return name.replace(/"/g, "");
}

function allowedType(contentType: string) {
  const type = contentType.split(";")[0].trim().toLowerCase();
  return (
    type.startsWith("image/") ||
    type.startsWith("video/") ||
    type === "application/octet-stream" ||
    type === "binary/octet-stream"
  );
}

/** Same-origin download for media hosts that do not allow the browser to read the file. */
export async function GET(req: NextRequest) {
  if (req.cookies.get("tc_logged_in")?.value !== "true") {
    return Response.json({ message: "Sign in to download media." }, { status: 401 });
  }

  const raw = req.nextUrl.searchParams.get("url");
  if (!raw) return Response.json({ message: "Missing file address." }, { status: 400 });

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return Response.json({ message: "That file address is not valid." }, { status: 400 });
  }

  if ((target.protocol !== "https:" && target.protocol !== "http:") || blockedHost(target.hostname)) {
    return Response.json({ message: "That file can't be downloaded from here." }, { status: 400 });
  }

  let upstream: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  const stop = () => controller.abort();
  req.signal.addEventListener("abort", stop);
  try {
    upstream = await fetch(target, { redirect: "follow", cache: "no-store", signal: controller.signal });
  } catch {
    return Response.json({ message: "Could not download that file." }, { status: 502 });
  } finally {
    clearTimeout(timer);
    req.signal.removeEventListener("abort", stop);
  }

  try {
    const finalUrl = new URL(upstream.url);
    if ((finalUrl.protocol !== "https:" && finalUrl.protocol !== "http:") || blockedHost(finalUrl.hostname)) {
      await upstream.body?.cancel();
      return Response.json({ message: "That file can't be downloaded from here." }, { status: 400 });
    }
  } catch {
    await upstream.body?.cancel();
    return Response.json({ message: "Could not download that file." }, { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    await upstream.body?.cancel();
    return Response.json({ message: "Could not download that file." }, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") || "application/octet-stream";
  if (!allowedType(contentType)) {
    await upstream.body.cancel();
    return Response.json({ message: "That file is not an image or video." }, { status: 415 });
  }

  const lengthHeader = upstream.headers.get("content-length");
  const length = lengthHeader ? Number(lengthHeader) : 0;
  if (Number.isFinite(length) && length > MAX_BYTES) {
    await upstream.body.cancel();
    return Response.json({ message: "That file is too large to download." }, { status: 413 });
  }

  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Content-Disposition", `attachment; filename="${safeName(target, contentType)}"`);
  headers.set("Cache-Control", "private, no-store");
  if (lengthHeader && Number.isFinite(length) && length > 0) headers.set("Content-Length", String(length));

  return new Response(upstream.body, { status: 200, headers });
}
