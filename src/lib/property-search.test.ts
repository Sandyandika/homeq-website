import assert from "node:assert/strict";
import test from "node:test";
import { matchesSaleAffordability } from "@/lib/property-search";

const baseCriteria = {
  basePrice: 100_000_000,
  minDp: 25_000_000,
  paymentMethods: ["KPR"],
  downPaymentPercent: 20,
  targetMonthlyPayment: null,
  tenorYears: 15,
  annualRatePercent: null,
};

test("sale search checks the selected down payment against listing minimum", () => {
  assert.equal(matchesSaleAffordability(baseCriteria), false);
  assert.equal(
    matchesSaleAffordability({ ...baseCriteria, downPaymentPercent: 30 }),
    true
  );
});

test("monthly installment target requires KPR and an eligible rate", () => {
  const criteria = {
    ...baseCriteria,
    minDp: null,
    downPaymentPercent: 20,
    targetMonthlyPayment: 800_000,
    annualRatePercent: 8,
  };

  assert.equal(
    matchesSaleAffordability({ ...criteria, paymentMethods: ["Cash"] }),
    false
  );
  assert.equal(
    matchesSaleAffordability({ ...criteria, annualRatePercent: null }),
    false
  );
});

test("monthly installment target filters using the shared annuity calculation", () => {
  const criteria = {
    ...baseCriteria,
    minDp: null,
    targetMonthlyPayment: 800_000,
    annualRatePercent: 8,
  };

  assert.equal(matchesSaleAffordability(criteria), true);
  assert.equal(
    matchesSaleAffordability({ ...criteria, targetMonthlyPayment: 750_000 }),
    false
  );
});
