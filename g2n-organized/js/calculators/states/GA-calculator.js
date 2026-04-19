/**
 * GEORGIA STATE TAX CALCULATOR
 * 
 * State: Georgia (GA)
 * Year: 2026
 * Type: Flat rate (5.19%)
 * 
 * All rates loaded from: data/states/GA-2026-rates.json
 */

let GA_RATES = null;

function initGACalculator(rates) {
  GA_RATES = rates;
}

function calcGaState(periodGross, suppWages, periods, formData = {}) {
  if (!GA_RATES) {
    throw new Error('GA rates not loaded. Call initGACalculator() first.');
  }

  const fs = formData.filingStatus || 'S';
  const deps = formData.dependents || 0;
  const addlAllows = formData.additionalAllowances || 0;
  const addl = formData.additionalWithholding || 0;
  const exempt = formData.exempt || false;
  const ytdWages = formData.ytdWages || 0;
  const method = formData.method || 'annualized';

  const GA_FLAT_RATE = GA_RATES.flatRate;
  const GA_SUI_BASE = GA_RATES.sui.wageBase;
  const GA_ADM_RATE = GA_RATES.administrativeAssessment.rate;
  const GA_DEP_ALLOW = GA_RATES.dependentAllowance;

  const stdDed = GA_RATES.standardDeduction[fs] || GA_RATES.standardDeduction.S;
  const fsLabel = {
    S: 'Single',
    MFS: 'MFS / MFJ Both Working',
    HOH: 'Head of Household',
    MFJ1: 'MFJ 1 Spouse Working'
  }[fs] || fs;

  const steps = [];
  let gaState = 0;

  if (exempt) {
    steps.push('⚠ Exempt from Georgia State Income Tax Withholding — SIT = $0.00');

  } else if (method === 'annualized') {
    /* ── Method 1: Annualized – Regular Wages Only ── */
    steps.push('Method 1 — Annualized Method (Regular Wages Only)');
    steps.push(`Filing: ${fsLabel} | Std Deduction: $${stdDed.toFixed(2)} | Dep. Allowances: ${deps} × $${GA_DEP_ALLOW.toFixed(2)} | Addl. Allowances (Line 5): ${addlAllows} × $${GA_DEP_ALLOW.toFixed(2)}`);

    const annualWage = periodGross * periods;
    steps.push(`Step 1 — Annualize: $${periodGross.toFixed(2)} × ${periods} = $${annualWage.toFixed(2)}`);

    const afterStdDed = Math.max(0, annualWage - stdDed);
    steps.push(`Step 2 — Standard Deduction: $${annualWage.toFixed(2)} − $${stdDed.toFixed(2)} = $${afterStdDed.toFixed(2)}`);

    const depAmt = deps * GA_DEP_ALLOW;
    const afterDeps = Math.max(0, afterStdDed - depAmt);
    steps.push(`Step 3 — Dependent Allowances: $${afterStdDed.toFixed(2)} − $${depAmt.toFixed(2)} (${deps} × $${GA_DEP_ALLOW.toFixed(2)}) = $${afterDeps.toFixed(2)}`);

    const addlAllowAmt = addlAllows * GA_DEP_ALLOW;
    const taxableWage = Math.max(0, afterDeps - addlAllowAmt);
    steps.push(`Step 4 — Additional Allowances (G-4 Line 5): $${afterDeps.toFixed(2)} − $${addlAllowAmt.toFixed(2)} (${addlAllows} × $${GA_DEP_ALLOW.toFixed(2)}) = $${taxableWage.toFixed(2)}`);

    const annualTax = taxableWage * GA_FLAT_RATE;
    steps.push(`Step 5 — Annual Tax: $${taxableWage.toFixed(2)} × ${(GA_FLAT_RATE * 100).toFixed(2)}% = $${annualTax.toFixed(2)}`);

    gaState = Math.max(0, annualTax / periods + addl);
    steps.push(`Step 6 — Per-Period: $${annualTax.toFixed(2)} ÷ ${periods} + extra $${addl.toFixed(2)} = $${gaState.toFixed(2)}`);

  } else if (method === 'flat-combined') {
    /* ── Method 2: Flat Rate Combined – Regular Annualized + Supplemental Flat ── */
    steps.push('Method 2 — Flat Rate Combined (Regular Annualized + Supplemental 5.19%)');
    steps.push(`Filing: ${fsLabel} | Std Deduction: $${stdDed.toFixed(2)} | Dep. Allowances: ${deps} × $${GA_DEP_ALLOW.toFixed(2)} | Addl. Allowances (Line 5): ${addlAllows} × $${GA_DEP_ALLOW.toFixed(2)}`);

    const annualReg = periodGross * periods;
    const afterStdDed = Math.max(0, annualReg - stdDed);
    const depAmt = deps * GA_DEP_ALLOW;
    const afterDeps = Math.max(0, afterStdDed - depAmt);
    const addlAllowAmt = addlAllows * GA_DEP_ALLOW;
    const taxableReg = Math.max(0, afterDeps - addlAllowAmt);
    const annualRegTax = taxableReg * GA_FLAT_RATE;
    const regPeriodTax = annualRegTax / periods;

    steps.push(`Step 1 — Regular (Annualized): $${periodGross.toFixed(2)} × ${periods} = $${annualReg.toFixed(2)}`);
    steps.push(`  − Std Ded $${stdDed.toFixed(2)} − Dep $${depAmt.toFixed(2)} = Taxable $${taxableReg.toFixed(2)} → Annual Tax $${annualRegTax.toFixed(2)} → Per-Period $${regPeriodTax.toFixed(2)}`);

    const suppTax = suppWages * GA_FLAT_RATE;
    steps.push(`Step 2 — Supplemental (${(GA_FLAT_RATE * 100).toFixed(2)}% flat): $${suppWages.toFixed(2)} × ${(GA_FLAT_RATE * 100).toFixed(2)}% = $${suppTax.toFixed(2)}`);

    gaState = Math.max(0, regPeriodTax + suppTax + addl);
    steps.push(`Step 3 — Total: $${regPeriodTax.toFixed(2)} + $${suppTax.toFixed(2)} + extra $${addl.toFixed(2)} = $${gaState.toFixed(2)}`);
  }

  // Separate supplemental calculation if needed
  let gaStateSupp = 0;
  if (suppWages > 0 && !exempt && method === 'separate') {
    gaStateSupp = suppWages * GA_FLAT_RATE;
    steps.push(`GA Supplemental Flat ${(GA_FLAT_RATE * 100).toFixed(2)}%: $${suppWages.toFixed(2)} × ${(GA_FLAT_RATE * 100).toFixed(2)}% = $${gaStateSupp.toFixed(2)}`);
  }

  // SUI (Employer only) + Administrative Assessment
  const totalGross = periodGross + suppWages;
  const priorSUI = Math.min(ytdWages, GA_SUI_BASE);
  const currSUI = Math.min(ytdWages + totalGross, GA_SUI_BASE);
  const suiTaxable = Math.max(0, currSUI - priorSUI);

  return {
    stateIncomeTax: Math.round(gaState * 100) / 100,
    supplementalTax: Math.round(gaStateSupp * 100) / 100,
    total: Math.round((gaState + gaStateSupp) * 100) / 100,
    suiTaxable: suiTaxable,
    steps: steps
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initGACalculator, calcGaState };
}
