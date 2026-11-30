const WHEN: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "UTC",
};

/** The API already stores India time on the timestamp, so show that clock as-is. */
export function formatWhen(value: unknown): string {
  if (value == null || value === "") return "—";
  const date = value instanceof Date ? value : new Date(value as string | number);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", WHEN).format(date);
}
