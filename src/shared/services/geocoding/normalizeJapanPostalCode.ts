export function normalizeJapanPostalCode(postalCode: string): string | null {
  const trimmed = postalCode.trim();
  const clean = trimmed.replace(/-/g, "");
  if (!/^\d+$/.test(clean)) return null;
  if (/^\d{3}-?\d{4}$/.test(trimmed) || /^\d+$/.test(trimmed)) {
    return clean;
  }
  return null;
}
