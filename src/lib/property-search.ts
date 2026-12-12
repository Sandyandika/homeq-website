import { calculateAnnuityMonthlyInstallment } from "@/lib/format";

interface SaleAffordabilityCriteria {
  basePrice: number;
  minDp: number | null;
  paymentMethods: string[];
  downPaymentPercent: number;
  targetMonthlyPayment: number | null;
  tenorYears: number;
  annualRatePercent: number | null;
}

export function matchesSaleAffordability({
  basePrice,
  minDp,
  paymentMethods,
  downPaymentPercent,
  targetMonthlyPayment,
  tenorYears,
  annualRatePercent,
}: SaleAffordabilityCriteria): boolean {
  const isKprAvailable = paymentMethods.includes("KPR");
  const downPayment = (basePrice * downPaymentPercent) / 100;

  if (
    (targetMonthlyPayment !== null || isKprAvailable) &&
    minDp !== null &&
    downPayment < minDp
  ) {
    return false;
  }

  if (targetMonthlyPayment === null) return true;
  if (!isKprAvailable || annualRatePercent === null) return false;

  const monthlyPayment = calculateAnnuityMonthlyInstallment(
    basePrice - downPayment,
    annualRatePercent,
    tenorYears
  );

  return monthlyPayment <= targetMonthlyPayment;
}
