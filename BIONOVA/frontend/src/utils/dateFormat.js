/**
 * Formats a date value as DD-MM-YYYY regardless of device/browser locale.
 * Returns empty string for null/undefined/empty, or the original string if unparseable.
 */
export function formatDateDDMMYYYY(value) {
  if (value === null || value === undefined || value === "") return "";
  // Parse YYYY-MM-DD (optionally followed by time) from the string itself so
  // the result is not shifted by the local timezone.
  const str = String(value).trim();
  const ymd = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ]|$)/);
  if (ymd) {
    return `${ymd[3].padStart(2, "0")}-${ymd[2].padStart(2, "0")}-${ymd[1]}`;
  }
  const dmy = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
  if (dmy) {
    return `${dmy[1].padStart(2, "0")}-${dmy[2].padStart(2, "0")}-${dmy[3]}`;
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Parses a date/datetime value (ISO, "YYYY-MM-DD HH:mm:ss", "YYYY-MM-DD", or Date)
 * into a Date, or returns null when unparseable / empty.
 */
export function parseDateValue(value) {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  if (!str) return null;
  // DD-MM-YYYY (our display/storage format in several modules): build the
  // local date explicitly instead of relying on engine-specific parsing.
  // Supports 24-hour ("15-12-2026 17:54") and 12-hour ("15-12-2026 05:54 PM").
  const dmy = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?)?/);
  if (dmy && Number(dmy[2]) <= 12) {
    let hours = dmy[4] ? Number(dmy[4]) : 0;
    if (dmy[7]) {
      const isPm = dmy[7].toUpperCase() === "PM";
      hours = (hours % 12) + (isPm ? 12 : 0);
    }
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]),
      hours, dmy[5] ? Number(dmy[5]) : 0, dmy[6] ? Number(dmy[6]) : 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  // Treat "YYYY-MM-DD HH:mm:ss" (space separator) as local time, not UTC.
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str) ? str.replace(" ", "T") : str;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** True when the parsed value is strictly after the given moment (default: now). */
export function isFutureDateTime(value, now = new Date()) {
  const d = parseDateValue(value);
  return d !== null && d.getTime() > now.getTime();
}

/** Local "YYYY-MM-DDTHH:mm" value for use as a datetime-local input max attribute. */
export function nowLocalDateTimeInputValue() {
  const now = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}`;
}
