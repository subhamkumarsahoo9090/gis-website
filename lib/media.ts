const IMAGE_KEY = /(image|photo|scan|thumbnail|picture)/i;
const VIDEO_KEY = /video/i;
const IMAGE_URL = /\.(jpe?g|png|webp|gif|bmp|heic|heif)(\?|#|$)/i;
const VIDEO_URL = /\.(mp4|mov|webm|m4v|avi)(\?|#|$)/i;

function isHttp(value: string) {
  return (
    /^https?:\/\//i.test(value) ||
    value.startsWith("blob:") ||
    value.startsWith("data:image") ||
    value.startsWith("data:video")
  );
}

function looksLikeMedia(url: string) {
  return IMAGE_URL.test(url) || VIDEO_URL.test(url) || /cloudinary\.com|\/image\/upload\/|\/video\/upload\//i.test(url);
}

function urlFrom(value: unknown, depth = 0): string | null {
  if (typeof value === "string") {
    const text = value.trim();
    return isHttp(text) ? text : null;
  }
  if (depth > 3 || !value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = urlFrom(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const record = value as Record<string, unknown>;
  for (const key of ["secure_url", "secureUrl", "url", "imageUrl", "image_url", "path", "src", "image", "file", "location"]) {
    const nested = record[key];
    if (typeof nested === "string" && isHttp(nested.trim())) return nested.trim();
  }
  for (const nested of Object.values(record)) {
    if (typeof nested === "string" && isHttp(nested.trim()) && looksLikeMedia(nested.trim())) return nested.trim();
    if (nested && typeof nested === "object") {
      const deep = urlFrom(nested, depth + 1);
      if (deep && looksLikeMedia(deep)) return deep;
    }
  }
  return null;
}

function kindOf(url: string, key: string): "image" | "video" | null {
  if (VIDEO_URL.test(url) || /\/video\/upload\//i.test(url)) return "video";
  if (IMAGE_URL.test(url) || /\/image\/upload\//i.test(url) || /res\.cloudinary\.com/i.test(url)) return "image";
  if (VIDEO_KEY.test(key)) return "video";
  if (IMAGE_KEY.test(key) || key === "images" || key === "image") return "image";
  return null;
}

/** Pull Cloudinary (and other) image/video URLs off a record, including object fields like depthImage. */
export function collectMedia(record: unknown): { images: string[]; videos: string[]; keys: string[] } {
  const images: string[] = [];
  const videos: string[] = [];
  const keys: string[] = [];
  const seen = new Set<string>();
  if (!record || typeof record !== "object") return { images, videos, keys };

  const push = (bucket: string[], url: string) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    bucket.push(url);
  };

  for (const [key, value] of Object.entries(record as Record<string, unknown>)) {
    const mediaKey =
      key === "images" ||
      key === "image" ||
      key === "videos" ||
      key === "video" ||
      IMAGE_KEY.test(key) ||
      VIDEO_KEY.test(key);
    const items = Array.isArray(value) ? value : [value];
    let took = false;
    for (const item of items) {
      if (!mediaKey && typeof item !== "string") continue;
      if (typeof item === "string" && !mediaKey && !isHttp(item.trim())) continue;
      const url = urlFrom(item);
      if (!url) continue;
      const kind = kindOf(url, key);
      if (!kind) continue;
      push(kind === "video" ? videos : images, url);
      took = true;
    }
    if (took) keys.push(key);
  }

  return { images, videos, keys };
}
