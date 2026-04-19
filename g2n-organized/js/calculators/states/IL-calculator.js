/**
 * ILLINOIS STATE TAX CALCULATOR
 * 
 * State: Illinois (IL)
 * Year: 2026
 * Type: Flat rate (4.95%)
 * 
 * Calculation logic extracted from payroll_integrated_v5.html
 * All rates loaded from: data/states/IL-2026-rates.json
 */

let IL_RATES = null;

function initILCalculator(rates) {
  IL_RATES = rates;
}

function calcIlState(periodGross, suppWages, periods, formData = {}) {
  if (!IL_RATES) {
    throw new Error('IL rates not loaded. Call initILCalculator() first.');
  }

  const basicAllow = formData.basicAllowances || 0;
  const addlAllow = formData.additionalAllowances || 0;
  const priorSuppTax = formData.priorSupplementalTax || 0;
  const addl = formData.additionalWithholding || 0;
  const exempt = formData.exempt || false;
  const ytdWages = formData.ytdWages || 0;
  const method = formData.method || 'annualized';

  const IL_FLAT = IL_RATES.flatRate;
  const IL_BASIC_AMT = IL_RATES.basicAllowanceAmount;
  const IL_ADDL_AMT = IL_RATES.additionalAllowanceAmount;
  const IL_SUI_BASE = IL_RATES.sui.wageBase;

  const allowRed = (basicAllow * IL_BASIC_AMT) + (addlAllow * IL_ADDL_AMT);
  const steps = [];
  let ilState = 0;

  if (exempt) {
    steps.push('⚠ Exempt from Illinois State Income Tax Withholding — SIT = $0.00');

  } else if (method === 'annualized') {
    /* ── Method 1: Annualized – Regular Wages Only ── */
    steps.push('Method 1 — Annualized Method (Regular Wages Only)');
    steps.push(`Basic Allowances: ${basicAllow} × $${IL_BASIC_AMT.toFixed(2)} + Additional: ${addlAllow} × $${IL_ADDL_AMT.toFixed(2)} = $${allowRed.toFixed(2)}`);

    const annualWage = periodGross * periods;
    steps.push(`Step 1 — Annualize: $${periodGross.toFixed(2)} × ${periods} = $${annualWage.toFixed(2)}`);

    const netAnnual = Math.max(0, annualWage - allowRed);
    steps.push(`Step 2 — Subtract Allowances: $${annualWage.toFixed(2)} − $${allowRed.toFixed(2)} = $${netAnnual.toFixed(2)}`);

    const annualTax = netAnnual * IL_FLAT;
    steps.push(`Step 3 — Apply ${(IL_FLAT * 100).toFixed(2)}%: $${netAnnual.toFixed(2)} × ${(IL_FLAT * 100).toFixed(2)}% = $${annualTax.toFixed(2)}`);

    ilState = Math.max(0, annualTax / periods + addl);
    steps.push(`Step 4 — Per-Period: $${annualTax.toFixed(2)} ÷ ${periods} + extra $${addl.toFixed(2)} = $${ilState.toFixed(2)}`);

  } else if (method === 'concurrent') {
    /* ── Method 2: Concurrent Aggregation – Regular + Supplemental ── */
    steps.push('Method 2 — Concurrent Aggregation (Regular + Supplemental)');
    steps.push(`Allowance Reduction: ${basicAllow} × $${IL_BASIC_AMT.toFixed(2)} + ${addlAllow} × $${IL_ADDL_AMT.toFixed(2)} = $${allowRed.toFixed(2)}`);

    const combined = periodGross + suppWages;
    steps.push(`Step 1 — Combine: $${periodGross.toFixed(2)} + $${suppWages.toFixed(2)} = $${combined.toFixed(2)}`);

    const annualCombined = combined * periods;
    steps.push(`Step 2 — Annualize: $${combined.toFixed(2)} × ${periods} = $${annualCombined.toFixed(2)}`);

    const netAnnual = Math.max(0, annualCombined - allowRed);
    steps.push(`Step 3 — Subtract Allowances: $${annualCombined.toFixed(2)} − $${allowRed.toFixed(2)} = $${netAnnual.toFixed(2)}`);

    const annualTax = netAnnual * IL_FLAT;
    steps.push(`Step 4 — Apply ${(IL_FLAT * 100).toFixed(2)}%: $${netAnnual.toFixed(2)} × ${(IL_FLAT * 100).toFixed(2)}% = $${annualTax.toFixed(2)}`);

    ilState = Math.max(0, annualTax / periods + addl);
    steps.push(`Step 5 — Per-Period: $${annualTax.toFixed(2)} ÷ ${periods} + extra $${addl.toFixed(2)} = $${ilState.toFixed(2)}`);
  }

  // Separate supplemental calculation if needed
  let ilStateSupp = 0;
  if (suppWages > 0 && !exempt && method === 'previous_aggregation') {
    steps.push('Method 3 — Previous Aggregation (Supplemental Wages Only)');
    const totalSupp = suppWages + priorSuppTax;
    const annualSupp = totalSupp * periods;
    const netSupp = Math.max(0, annualSupp - allowRed);
    const annualTaxComb = netSupp * IL_FLAT;
    const periodTax = annualTaxComb / periods;
    ilStateSupp = Math.max(0, periodTax - priorSuppTax);
    steps.push(`  Total Supp: $${suppWages.toFixed(2)} + prior $${priorSuppTax.toFixed(2)} = $${totalSupp.toFixed(2)}`);
    steps.push(`  Annualize: $${totalSupp.toFixed(2)} × ${periods} = $${annualSupp.toFixed(2)}`);
    steps.push(`  Net: $${annualSupp.toFixed(2)} − $${allowRed.toFixed(2)} = $${netSupp.toFixed(2)} → Tax: $${annualTaxComb.toFixed(2)}`);
    steps.push(`  Per-Period: $${annualTaxComb.toFixed(2)} ÷ ${periods} = $${periodTax.toFixed(2)} − Prior Tax $${priorSuppTax.toFixed(2)} = $${ilStateSupp.toFixed(2)}`);
  }

  // SUI (Employer only)
  const totalGross = periodGross + suppWages;
  const priorCapped = Math.min(ytdWages, IL_SUI_BASE);
  const currCapped = Math.min(ytdWages + totalGross, IL_SUI_BASE);
  const suiTaxable = Math.max(0, currCapped - priorCapped);

  return {
    stateIncomeTax: Math.round(ilState * 100) / 100,
    supplementalTax: Math.round(ilStateSupp * 100) / 100,
    total: Math.round((ilState + ilStateSupp) * 100) / 100,
    suiTaxable: suiTaxable,
    steps: steps
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initILCalculator, calcIlState };
}
