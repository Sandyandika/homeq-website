/**
 * Membersihkan spasi berlebih pada nama Proyek/Cluster agar konsisten
 * dan mencegah duplikasi akibat perbedaan spasi.
 */
export function normalizeEntityName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Normalisasi nomor WhatsApp Indonesia ke format 628xxxxxxxxxx
 * untuk digunakan pada tautan wa.me.
 */
export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Validasi nomor WhatsApp Indonesia yang sah (minimal 10 digit setelah normalisasi).
 */
export function isValidWhatsappNumber(raw: string): boolean {
  const normalized = normalizeWhatsappNumber(raw);
  return /^628\d{7,13}$/.test(normalized);
}
