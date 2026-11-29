export function refId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "_id" in value && (value as { _id?: unknown })._id != null) {
    return String((value as { _id: unknown })._id);
  }
  return "";
}

export function refLabel(value: unknown): string {
  if (typeof value === "string") return /^[a-f0-9]{24}$/i.test(value) ? "" : value;
  if (value && typeof value === "object") {
    const record = value as { name?: string; code?: string; email?: string };
    return [record.name, record.code, record.email].filter((part) => typeof part === "string" && part).join(" · ");
  }
  return "";
}

/** Block code text for the UI. A populated block uses its code; a stored id stays as text. */
export function blockCodeText(value: unknown): string {
  return refLabel(value) || (typeof value === "string" ? value : "");
}
