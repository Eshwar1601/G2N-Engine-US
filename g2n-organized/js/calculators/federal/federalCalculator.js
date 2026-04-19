/**
 * FEDERAL TAX CALCULATOR
 * 
 * Calculates all federal taxes:
 * - Federal Income Tax (W-4 2020+ format)
 * - Social Security (FICA)
 * - Medicare + Additional Medicare
 * - FUTA (Federal Unemployment Tax Act)
 * 
 * All rates loaded from: data/federal/2026-rates.json
 */

let FEDERAL_RATES = null;

/**
 * Initialize federal calculator with rates from JSON
 */
function initFederalCalculator(rates) {
  FEDERAL_RATES = rates;
}

/**
 * Calculate Federal Income Tax using W-4 2020+ format
 * 
 * @param {number} periodGross - Gross pay for the period
 * @param {number} payFrequency - Pay periods per year (52, 26, 24, 12)
 * @param {string} filingStatus - 'single', 'married', 'head_of_household'
 * @param {object} w4Data - W-4 form data
 * @returns {object} - Federal tax calculation results
 */
function calculateFederalIncome(periodGross, payFrequency, filingStatus, w4Data = {}) {
  if (!FEDERAL_RATES) {
    throw new Error('Federal rates not loaded. Call initFederalCalculator() first.');
  }

  const {
    multipleJobs = false,        // Step 2(c) checked
    dependentCredit = 0,          // Step 3
    otherIncome = 0,              // Step 4(a)
    deductions = 0,               // Step 4(b)
    extraWithholding = 0          // Step 4(c)
  } = w4Data;

  const steps = [];
  
  // Step 1: Adjust for multiple jobs (if Step 2(c) checked)
  let adjustedPeriodPay = periodGross;
  if (multipleJobs) {
    const adjustment = FEDERAL_RATES.multipleJobsAdjustment[filingStatus][payFrequency] || 0;
    adjustedPeriodPay = periodGross - adjustment;
    steps.push(`Step 1 - Multiple Jobs Adjustment: $${periodGross.toFixed(2)} - $${adjustment.toFixed(2)} = $${adjustedPeriodPay.toFixed(2)}`);
  }

  // Step 2: Annualize
  const annualizedPay = adjustedPeriodPay * payFrequency;
  steps.push(`Step 2 - Annualize: $${adjustedPeriodPay.toFixed(2)} × ${payFrequency} = $${annualizedPay.toFixed(2)}`);

  // Step 3: Add other income (Step 4a)
  const adjustedAnnualPay = annualizedPay + otherIncome;
  if (otherIncome > 0) {
    steps.push(`Step 3 - Add Other Income: $${annualizedPay.toFixed(2)} + $${otherIncome.toFixed(2)} = $${adjustedAnnualPay.toFixed(2)}`);
  }

  // Step 4: Standard Deduction
  const standardDeduction = FEDERAL_RATES.standardDeduction[filingStatus];
  const afterStandardDed = Math.max(0, adjustedAnnualPay - standardDeduction);
  steps.push(`Step 4 - Standard Deduction: $${adjustedAnnualPay.toFixed(2)} - $${standardDeduction.toFixed(2)} = $${afterStandardDed.toFixed(2)}`);

  // Step 5: Additional Deductions (Step 4b)
  const afterDeductions = Math.max(0, afterStandardDed - deductions);
  if (deductions > 0) {
    steps.push(`Step 5 - Additional Deductions: $${afterStandardDed.toFixed(2)} - $${deductions.toFixed(2)} = $${afterDeductions.toFixed(2)}`);
  }

  // Step 6: Apply Tax Brackets
  const annualTax = applyFederalBrackets(afterDeductions, filingStatus);
  steps.push(`Step 6 - Apply Tax Brackets: $${afterDeductions.toFixed(2)} → $${annualTax.toFixed(2)}`);

  // Step 7: Subtract Dependent Credit (Step 3)
  const afterCredit = Math.max(0, annualTax - dependentCredit);
  if (dependentCredit > 0) {
    steps.push(`Step 7 - Dependent Credit: $${annualTax.toFixed(2)} - $${dependentCredit.toFixed(2)} = $${afterCredit.toFixed(2)}`);
  }

  // Step 8: De-annualize
  const periodTax = afterCredit / payFrequency;
  steps.push(`Step 8 - De-annualize: $${afterCredit.toFixed(2)} ÷ ${payFrequency} = $${periodTax.toFixed(2)}`);

  // Step 9: Add extra withholding (Step 4c)
  const finalTax = periodTax + extraWithholding;
  if (extraWithholding > 0) {
    steps.push(`Step 9 - Extra Withholding: $${periodTax.toFixed(2)} + $${extraWithholding.toFixed(2)} = $${finalTax.toFixed(2)}`);
  }

  return {
    federalIncomeTax: Math.round(finalTax * 100) / 100,
    annualizedTax: Math.round(afterCredit * 100) / 100,
    effectiveRate: adjustedAnnualPay > 0 ? (afterCredit / adjustedAnnualPay) : 0,
    steps: steps
  };
}

/**
 * Apply federal tax brackets
 */
function applyFederalBrackets(taxableIncome, filingStatus) {
  const brackets = FEDERAL_RATES.taxBrackets[filingStatus] || FEDERAL_RATES.taxBrackets.single;
  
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

/**
 * Calculate Social Security Tax (FICA)
 * 
 * @param {number} periodGross - Gross pay for the period
 * @param {number} ytdGross - Year-to-date gross (to check wage base)
 * @returns {object} - Social Security tax calculation
 */
function calculateSocialSecurity(periodGross, ytdGross = 0) {
  if (!FEDERAL_RATES) {
    throw new Error('Federal rates not loaded');
  }

  const SS_RATE = FEDERAL_RATES.socialSecurity.rate;
  const SS_WAGE_BASE = FEDERAL_RATES.socialSecurity.wageBase;

  const remainingWageBase = Math.max(0, SS_WAGE_BASE - ytdGross);
  const taxableWages = Math.min(periodGross, remainingWageBase);
  const ssTax = taxableWages * SS_RATE;

  return {
    socialSecurityTax: Math.round(ssTax * 100) / 100,
    taxableWages: taxableWages,
    remainingWageBase: Math.max(0, remainingWageBase - periodGross),
    maxedOut: ytdGross >= SS_WAGE_BASE
  };
}

/**
 * Calculate Medicare Tax
 * 
 * @param {number} periodGross - Gross pay for the period
 * @param {number} ytdGross - Year-to-date gross
 * @param {string} filingStatus - For additional Medicare threshold
 * @returns {object} - Medicare tax calculation
 */
function calculateMedicare(periodGross, ytdGross = 0, filingStatus = 'single') {
  if (!FEDERAL_RATES) {
    throw new Error('Federal rates not loaded');
  }

  const MEDICARE_RATE = FEDERAL_RATES.medicare.rate;
  const ADDITIONAL_RATE = FEDERAL_RATES.medicare.additionalRate;
  const threshold = FEDERAL_RATES.medicare.additionalThreshold[filingStatus] || FEDERAL_RATES.medicare.additionalThreshold.single;

  // Regular Medicare (no cap)
  const regularMedicare = periodGross * MEDICARE_RATE;

  // Additional Medicare (0.9% on wages over threshold)
  let additionalMedicare = 0;
  const ytdAfterPeriod = ytdGross + periodGross;
  
  if (ytdAfterPeriod > threshold) {
    const excessWages = Math.min(periodGross, ytdAfterPeriod - threshold);
    additionalMedicare = excessWages * ADDITIONAL_RATE;
  }

  const totalMedicare = regularMedicare + additionalMedicare;

  return {
    medicareTax: Math.round(regularMedicare * 100) / 100,
    additionalMedicareTax: Math.round(additionalMedicare * 100) / 100,
    totalMedicareTax: Math.round(totalMedicare * 100) / 100
  };
}

/**
 * Calculate FUTA (Federal Unemployment Tax)
 * This is employer-paid, not employee deduction
 * 
 * @param {number} periodGross - Gross pay for the period
 * @param {number} ytdGross - Year-to-date gross
 * @returns {object} - FUTA calculation
 */
function calculateFUTA(periodGross, ytdGross = 0) {
  if (!FEDERAL_RATES) {
    throw new Error('Federal rates not loaded');
  }

  const FUTA_RATE = FEDERAL_RATES.futa.rate;
  const FUTA_WAGE_BASE = FEDERAL_RATES.futa.wageBase;

  const remainingWageBase = Math.max(0, FUTA_WAGE_BASE - ytdGross);
  const taxableWages = Math.min(periodGross, remainingWageBase);
  const futaTax = taxableWages * FUTA_RATE;

  return {
    futaTax: Math.round(futaTax * 100) / 100,
    taxableWages: taxableWages,
    remainingWageBase: Math.max(0, remainingWageBase - periodGross),
    maxedOut: ytdGross >= FUTA_WAGE_BASE
  };
}

/**
 * Calculate all federal taxes at once
 */
function calculateAllFederalTaxes(periodGross, payFrequency, filingStatus, w4Data = {}, ytdGross = 0) {
  const income = calculateFederalIncome(periodGross, payFrequency, filingStatus, w4Data);
  const ss = calculateSocialSecurity(periodGross, ytdGross);
  const medicare = calculateMedicare(periodGross, ytdGross, filingStatus);
  const futa = calculateFUTA(periodGross, ytdGross);

  const employeeTaxes = income.federalIncomeTax + ss.socialSecurityTax + medicare.totalMedicareTax;
  const employerTaxes = ss.socialSecurityTax + medicare.medicareTax + futa.futaTax;

  return {
    employee: {
      federalIncome: income.federalIncomeTax,
      socialSecurity: ss.socialSecurityTax,
      medicare: medicare.medicareTax,
      additionalMedicare: medicare.additionalMedicareTax,
      total: Math.round(employeeTaxes * 100) / 100
    },
    employer: {
      socialSecurity: ss.socialSecurityTax,
      medicare: medicare.medicareTax,
      futa: futa.futaTax,
      total: Math.round(employerTaxes * 100) / 100
    },
    details: {
      income,
      ss,
      medicare,
      futa
    }
  };
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initFederalCalculator,
    calculateFederalIncome,
    calculateSocialSecurity,
    calculateMedicare,
    calculateFUTA,
    calculateAllFederalTaxes
  };
}
