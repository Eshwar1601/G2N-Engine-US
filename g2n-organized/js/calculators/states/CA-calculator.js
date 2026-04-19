/**
 * CALIFORNIA STATE TAX CALCULATOR
 * 
 * Extracted from: payroll_integrated_v5.html
 * State: California (CA)
 * Year: 2026
 * 
 * This file contains ONLY the calculation logic.
 * All rates and constants are loaded from: data/states/CA-2026-rates.json
 */

// Load rates from JSON (will be loaded by main app)
let CA_RATES = null;

/**
 * Initialize California calculator with rates from JSON
 */
function initCACalculator(rates) {
  CA_RATES = rates;
}

/**
 * Calculate California State Income Tax
 * 
 * @param {number} periodGross - Gross pay for the period
 * @param {number} suppWages - Supplemental wages (if any)
 * @param {number} periods - Pay periods per year (52, 26, 24, 12)
 * @param {object} formData - CA DE-4 form data
 * @returns {object} - Tax calculation results
 */
function calcCaState(periodGross, suppWages, periods, formData = {}) {
  if (!CA_RATES) {
    throw new Error('CA rates not loaded. Call initCACalculator() first.');
  }

  // Extract form data
  const fs = formData.filingStatus || 'S'; // S, M, H
  const allowances = formData.allowances || 0;
  const dedAllowances = formData.deductionAllowances || 0;
  const addl = formData.additionalWithholding || 0;
  const exempt = formData.exempt || false;
  const method = formData.method || 'annualized'; // 'annualized' | 'concurrent'
  const suppMethod = formData.suppMethod || 'flat-supp'; // 'flat-supp' | 'flat-supp-high'

  // Load rates from JSON
  const CA_DED_PER_ALLOWANCE = CA_RATES.deductionPerAllowance;
  const CA_EXEMPTION_CREDIT = CA_RATES.exemptionCredit;
  const CA_SDI_RATE = CA_RATES.sdi.rate;
  const CA_SDI_WAGE_BASE = CA_RATES.sdi.wageBase;

  // Standard deduction by filing status
  const stdDed = CA_RATES.standardDeduction[fs] || CA_RATES.standardDeduction.S;

  // Low income exemption threshold
  const lowIncomeExempt = CA_RATES.lowIncomeExemptionThreshold[fs] || CA_RATES.lowIncomeExemptionThreshold.S;

  const fsLabel = {
    S: 'Single / Dual Income Married',
    M: 'Married with One Income',
    H: 'Head of Household'
  }[fs] || fs;

  const steps = [];
  let caState = 0;

  if (exempt) {
    steps.push('⚠ Exempt from California State Income Tax — SIT = $0.00');
    steps.push('Employee must re-file DE 4 each year to maintain exempt status.');
  } else if (method === 'annualized') {
    /* ══ Method 1: Annualized Method — Regular Wages Only ══ */
    steps.push('Method 1 — Annualized Method (Regular Wages Only)');
    steps.push(`Filing: ${fsLabel} | Allowances: ${allowances} | Ded. Allowances: ${dedAllowances} | Std Ded: $${stdDed.toFixed(2)}`);

    const annualWage = periodGross * periods;
    steps.push(`Step 1 — Annualize: $${periodGross.toFixed(2)} × ${periods} = $${annualWage.toFixed(2)}`);

    if (annualWage <= lowIncomeExempt) {
      steps.push(`Step 2 — Low Income Exemption: $${annualWage.toFixed(2)} ≤ $${lowIncomeExempt.toFixed(2)} → Withholding = $0.00`);
      caState = addl;
    } else {
      steps.push(`Step 2 — Low Income Exemption: $${annualWage.toFixed(2)} > $${lowIncomeExempt.toFixed(2)} → Continue`);

      const dedAmt = dedAllowances * CA_DED_PER_ALLOWANCE;
      const adjWage = Math.max(0, annualWage - dedAmt);
      steps.push(`Step 3 — Estimated Deduction Allowances: $${annualWage.toFixed(2)} − (${dedAllowances} × $${CA_DED_PER_ALLOWANCE.toFixed(2)}) = $${adjWage.toFixed(2)}`);

      const taxableIncome = Math.max(0, adjWage - stdDed);
      steps.push(`Step 4 — Standard Deduction: $${adjWage.toFixed(2)} − $${stdDed.toFixed(2)} = $${taxableIncome.toFixed(2)}`);

      const annualTax = applyCaRateTable(taxableIncome, fs);
      steps.push(`Step 5 — Apply Rate Table (${fsLabel}): $${taxableIncome.toFixed(2)} → Annual Tax = $${annualTax.toFixed(2)}`);

      const credit = allowances * CA_EXEMPTION_CREDIT;
      const netAnnualTax = Math.max(0, annualTax - credit);
      steps.push(`Step 6 — Exemption Credit: $${annualTax.toFixed(2)} − (${allowances} × $${CA_EXEMPTION_CREDIT.toFixed(2)}) = $${netAnnualTax.toFixed(2)}`);

      caState = Math.max(0, netAnnualTax / periods + addl);
      steps.push(`Step 7 — De-Annualize: $${netAnnualTax.toFixed(2)} ÷ ${periods} + extra $${addl.toFixed(2)} = $${caState.toFixed(2)}`);
    }

  } else if (method === 'concurrent') {
    /* ══ Method 2: Concurrent Aggregation — Regular + Supplemental Combined ══ */
    steps.push('Method 2 — Concurrent Aggregation (Regular + Supplemental Combined)');
    steps.push(`Filing: ${fsLabel} | Allowances: ${allowances} | Ded. Allowances: ${dedAllowances} | Std Ded: $${stdDed.toFixed(2)}`);

    const combined = periodGross + suppWages;
    const annualWage = combined * periods;
    steps.push(`Step 1 — Combine & Annualize: ($${periodGross.toFixed(2)} + $${suppWages.toFixed(2)}) × ${periods} = $${annualWage.toFixed(2)}`);

    if (annualWage <= lowIncomeExempt) {
      steps.push(`Step 2 — Low Income Exemption: $${annualWage.toFixed(2)} ≤ $${lowIncomeExempt.toFixed(2)} → Withholding = $0.00`);
      caState = addl;
    } else {
      steps.push(`Step 2 — Low Income Exemption: $${annualWage.toFixed(2)} > $${lowIncomeExempt.toFixed(2)} → Continue`);

      const dedAmt = dedAllowances * CA_DED_PER_ALLOWANCE;
      const adjWage = Math.max(0, annualWage - dedAmt);
      const taxableIncome = Math.max(0, adjWage - stdDed);
      steps.push(`Step 3 — Deductions: $${annualWage.toFixed(2)} − $${dedAmt.toFixed(2)} (ded.) − $${stdDed.toFixed(2)} (std) = $${taxableIncome.toFixed(2)}`);

      const annualTax = applyCaRateTable(taxableIncome, fs);
      const credit = allowances * CA_EXEMPTION_CREDIT;
      const netAnnualTax = Math.max(0, annualTax - credit);
      steps.push(`Step 4 — Rate Table → $${annualTax.toFixed(2)} − credit $${credit.toFixed(2)} = $${netAnnualTax.toFixed(2)}`);

      caState = Math.max(0, netAnnualTax / periods + addl);
      steps.push(`Step 5 — De-Annualize: $${netAnnualTax.toFixed(2)} ÷ ${periods} + extra $${addl.toFixed(2)} = $${caState.toFixed(2)}`);
    }
  }

  // SDI — EE, no cap
  const sdiTax = (periodGross + suppWages) * CA_SDI_RATE;

  // Separate supplemental calculation if needed
  let caStateSupp = 0;
  if (suppWages > 0 && !exempt) {
    const rate = suppMethod === 'flat-supp-high' ? CA_RATES.supplementalRates.high : CA_RATES.supplementalRates.standard;
    caStateSupp = suppWages * rate;
    steps.push(`CA Supplemental Flat ${(rate * 100).toFixed(2)}%: $${suppWages.toFixed(2)} × ${(rate * 100).toFixed(2)}% = $${caStateSupp.toFixed(2)}`);
  }

  return {
    stateIncomeTax: Math.round(caState * 100) / 100,
    sdi: Math.round(sdiTax * 100) / 100,
    supplementalTax: Math.round(caStateSupp * 100) / 100,
    total: Math.round((caState + sdiTax + caStateSupp) * 100) / 100,
    steps: steps
  };
}

/**
 * Apply California tax rate table
 * Uses brackets from loaded JSON rates
 */
function applyCaRateTable(taxableIncome, filingStatus) {
  const brackets = CA_RATES.taxBrackets[filingStatus] || CA_RATES.taxBrackets.S;
  
  let tax = 0;
  let prevMax = 0;

  for (const bracket of brackets) {
    if (taxableIncome <= prevMax) break;
    
    const taxableInBracket = Math.min(taxableIncome, bracket.max) - prevMax;
    tax += taxableInBracket * bracket.rate;
    
    prevMax = bracket.max;
    if (taxableIncome <= bracket.max) break;
  }

  return tax;
}

// Export for use in main app
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initCACalculator, calcCaState };
}
