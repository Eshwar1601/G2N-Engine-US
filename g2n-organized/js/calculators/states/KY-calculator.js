/**
 * KENTUCKY STATE TAX CALCULATOR  
 * State: Kentucky (KY) | Year: 2026 | Type: Flat 4.0%
 */

let KY_RATES = null;
function initKYCalculator(rates) { KY_RATES = rates; }

function calcKyState(periodGross, suppWages, periods, formData = {}) {
  if (!KY_RATES) throw new Error('KY rates not loaded');
  
  const stdDed = formData.standardDeduction || KY_RATES.standardDeduction;
  const addl = formData.additionalWithholding || 0;
  const exempt = formData.exempt || false;
  const method = formData.method || 'annualized';
  
  const KY_RATE = KY_RATES.flatRate;
  const steps = [];
  let kyState = 0;
  
  if (exempt) {
    steps.push('⚠ Exempt — SIT=$0.00');
  } else if (method === 'annualized') {
    const annualWage = periodGross * periods;
    const taxable = Math.max(0, annualWage - stdDed);
    const annualTax = taxable * KY_RATE;
    kyState = Math.max(0, annualTax / periods + addl);
    steps.push(`Annualize: $${periodGross.toFixed(2)} × ${periods} = $${annualWage.toFixed(2)}`);
    steps.push(`Taxable: $${annualWage.toFixed(2)} − $${stdDed.toFixed(2)} = $${taxable.toFixed(2)}`);
    steps.push(`Tax: $${taxable.toFixed(2)} × 4.0% = $${annualTax.toFixed(2)} → $${kyState.toFixed(2)}`);
  }
  
  let kyStateSupp = 0;
  if (suppWages > 0 && !exempt) {
    kyStateSupp = suppWages * KY_RATE;
    steps.push(`Supplemental: $${suppWages.toFixed(2)} × 4.0% = $${kyStateSupp.toFixed(2)}`);
  }
  
  return {
    stateIncomeTax: Math.round(kyState * 100) / 100,
    supplementalTax: Math.round(kyStateSupp * 100) / 100,
    total: Math.round((kyState + kyStateSupp) * 100) / 100,
    steps
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initKYCalculator, calcKyState };
}
