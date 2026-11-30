export function isDatabaseId(value: unknown): boolean {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

function visibleText(value: unknown): string {
  return typeof value === "string" && value && !isDatabaseId(value) ? value : "";
}

export function refId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "_id" in value && (value as { _id?: unknown })._id != null) {
    return String((value as { _id: unknown })._id);
  }
  return "";
}

export function refLabel(value: unknown): string {
  if (typeof value === "string") return visibleText(value);
  if (value && typeof value === "object") {
    const record = value as { name?: string; code?: string; email?: string };
    return [record.name, record.code, record.email].map(visibleText).filter(Boolean).join(" · ");
  }
  return "";
}

/** Human block code for the UI. A stored database id is left blank. */
export function blockCodeText(value: unknown): string {
  if (value && typeof value === "object") {
    return visibleText((value as { code?: unknown }).code);
  }
  return visibleText(value);
}
