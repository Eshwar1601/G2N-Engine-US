/**
 * ARIZONA STATE TAX CALCULATOR
 * 
 * State: Arizona (AZ)
 * Year: 2026
 * Type: Flat rate (elected percentage, default 2.0%)
 * 
 * All rates loaded from: data/states/AZ-2026-rates.json
 */

let AZ_RATES = null;

function initAZCalculator(rates) {
  AZ_RATES = rates;
}

function calcAzState(periodGross, suppWages, periods, formData = {}) {
  if (!AZ_RATES) {
    throw new Error('AZ rates not loaded. Call initAZCalculator() first.');
  }

  const rateVal = formData.electedRate || AZ_RATES.defaultRate;
  const addl = formData.additionalWithholding || 0;
  const exempt = formData.exempt || false;
  const method = formData.method || 'annualized';

  const steps = [];
  let azState = 0;

  if (!exempt) {
    if (method === 'annualized') {
      /* ── Method 1: Annualized – Regular Wages Only ── */
      steps.push('Method 1 — Annualized Method (Regular Wages Only)');
      const annualGross = periodGross * periods;
      steps.push(`Step 1 — Annualize: $${periodGross.toFixed(2)} × ${periods} = $${annualGross.toFixed(2)}`);
      const annualTax = annualGross * rateVal;
      steps.push(`Step 2 — Annual AZ Tax: $${annualGross.toFixed(2)} × ${(rateVal * 100).toFixed(2)}% = $${annualTax.toFixed(2)}`);
      azState = Math.max(0, (annualTax / periods) + addl);
      steps.push(`Step 3 — De-annualize: $${annualTax.toFixed(2)} ÷ ${periods} + extra $${addl.toFixed(2)} = $${azState.toFixed(2)}`);

    } else if (method === 'flat-combined') {
      /* ── Method 2: Flat Rate Combined – Regular Annualized + Supplemental at elected % ── */
      steps.push(`Method 2 — Flat Rate Combined (Regular Annualized + Supplemental at ${(rateVal * 100).toFixed(2)}%)`);
      const annualRegular = periodGross * periods;
      const annualRegTax = annualRegular * rateVal;
      const regTax = Math.max(0, annualRegTax / periods);
      steps.push(`Step 1 — Regular Wages (Annualized):`);
      steps.push(`  Annualize: $${periodGross.toFixed(2)} × ${periods} = $${annualRegular.toFixed(2)}`);
      steps.push(`  Annual Tax: $${annualRegular.toFixed(2)} × ${(rateVal * 100).toFixed(2)}% = $${annualRegTax.toFixed(2)}`);
      steps.push(`  Per-Period Regular: $${annualRegTax.toFixed(2)} ÷ ${periods} = $${regTax.toFixed(2)}`);
      
      const suppTax = suppWages * rateVal;
      steps.push(`Step 2 — Supplemental Wages (Election Rate Direct): $${suppWages.toFixed(2)} × ${(rateVal * 100).toFixed(2)}% = $${suppTax.toFixed(2)}`);
      azState = Math.max(0, regTax + suppTax + addl);
      steps.push(`Step 3 — Total: $${regTax.toFixed(2)} + $${suppTax.toFixed(2)} + extra $${addl.toFixed(2)} = $${azState.toFixed(2)}`);

    } else if (method === 'flat-supp') {
      /* ── Method 3: Flat Rate – Supplemental Wages Only at elected % ── */
      steps.push(`Method 3 — Flat Rate Supplemental Only (${(rateVal * 100).toFixed(2)}% on Supplemental Wages)`);
      steps.push(`(Regular wages are not included in this method — only supplemental wages)`);
      const suppTax = suppWages * rateVal;
      steps.push(`Step 1 — Flat Rate: $${suppWages.toFixed(2)} × ${(rateVal * 100).toFixed(2)}% = $${suppTax.toFixed(2)}`);
      azState = Math.max(0, suppTax + addl);
      steps.push(`Supplemental Withholding = $${azState.toFixed(2)}`);
    }
  } else {
    steps.push('⚠ Exempt from Arizona State Income Tax — withholding set to $0.00');
  }

  // Separate supplemental calculation if needed
  let azStateSupp = 0;
  if (suppWages > 0 && !exempt && method === 'separate') {
    azStateSupp = suppWages * rateVal;
    steps.push(`AZ Supplemental (${(rateVal * 100).toFixed(2)}% Flat): $${suppWages.toFixed(2)} × ${(rateVal * 100).toFixed(2)}% = $${azStateSupp.toFixed(2)}`);
  }

  return {
    stateIncomeTax: Math.round(azState * 100) / 100,
    supplementalTax: Math.round(azStateSupp * 100) / 100,
    total: Math.round((azState + azStateSupp) * 100) / 100,
    steps: steps
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initAZCalculator, calcAzState };
}
