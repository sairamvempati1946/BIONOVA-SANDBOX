/**
 * Formats a date value as DD/MM/YYYY regardless of device/browser locale.
 * Returns empty string for null/undefined/empty, or the original string if unparseable.
 */
export function formatDateDDMMYYYY(value) {
  if (value === null || value === undefined || value === "") return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
