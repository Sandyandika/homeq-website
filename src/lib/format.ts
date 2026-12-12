export function formatRupiah(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? Number(value) : value ?? 0;
  if (!Number.isFinite(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Menghitung estimasi cicilan KPR bulanan menggunakan metode anuitas:
 * M = P * [r(1+r)^n] / [(1+r)^n - 1]
 */
export function calculateAnnuityMonthlyInstallment(
  principal: number,
  annualRatePercent: number,
  tenorYears: number
): number {
  if (principal <= 0 || tenorYears <= 0) return 0;
  const months = tenorYears * 12;
  const monthlyRate = annualRatePercent / 100 / 12;
  if (monthlyRate <= 0) {
    return Math.round(principal / months);
  }
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((principal * (monthlyRate * factor)) / (factor - 1));
}

export function buildWhatsappUrl(
  normalizedOrRawPhone: string,
  message: string
): string {
  const digits = normalizedOrRawPhone.replace(/\D/g, "");
  const phone = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Tautan WhatsApp Layanan Pengaduan Konsumen.
 * ATURAN KETAT: Nomor telepon TIDAK BOLEH ditampilkan sebagai teks di DOM UI.
 */
export function getComplaintWhatsappHref(): string {
  const num = process.env.NEXT_PUBLIC_COMPLAINT_WA_NUMBER || "6282174256677";
  const text =
    "Halo HomeQ, saya ingin menyampaikan pengaduan atau pertanyaan.";
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}
