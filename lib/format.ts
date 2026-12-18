export function formatDuration(minutes?: number | string): string {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "Flexible timing";
  return `${Math.round(value)} min`;
}

export function formatDateTime(value?: string): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}
