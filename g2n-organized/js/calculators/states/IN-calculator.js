/**
 * INDIANA STATE TAX CALCULATOR
 * State: Indiana (IN) | Year: 2026 | Type: Flat rate (2.95%)
 */

let IN_RATES = null;

function initINCalculator(rates) { IN_RATES = rates; }

function calcInState(periodGross, suppWages, periods, formData = {}) {
  if (!IN_RATES) throw new Error('IN rates not loaded');
  
  const persEx = formData.personalExemptions || 0;
  const addlEx = formData.additionalExemptions || 0;
  const adoptEx = formData.adoptedExemptions || 0;
  const addl = formData.additionalWithholding || 0;
  const exempt = formData.exempt || false;
  const countyRate = formData.countyRate || 0;
  const countyName = formData.countyName || '';
  const ytdWages = formData.ytdWages || 0;
  const method = formData.method || 'annualized';
  
  const IN_RATE = IN_RATES.flatRate;
  const persAmt = persEx * IN_RATES.personalExemptionAmount;
  const addlAmt = addlEx * IN_RATES.additionalExemptionAmount;
  const adoptAmt = adoptEx * IN_RATES.adoptedExemptionAmount;
  const totalExempt = persAmt + addlAmt + adoptAmt;
  
  const steps = [];
  let inState = 0, inStateSupp = 0, inLocal = 0;
  
  if (exempt) {
    steps.push('⚠ Exempt — SIT=$0.00');
  } else if (method === 'annualized') {
    const ann = periodGross * periods;
    const taxable = Math.max(0, ann - totalExempt);
    const annTax = taxable * IN_RATE;
    inState = Math.max(0, annTax / periods + addl);
    steps.push(`Annualize: $${periodGross.toFixed(2)} × ${periods} = $${ann.toFixed(2)}`);
    steps.push(`Exemptions: ($${persEx} × $1,000) + ($${addlEx} × $1,500) + ($${adoptEx} × $3,000) = $${totalExempt.toFixed(2)}`);
    steps.push(`Taxable: $${ann.toFixed(2)} − $${totalExempt.toFixed(2)} = $${taxable.toFixed(2)}`);
    steps.push(`Tax: $${taxable.toFixed(2)} × 2.95% = $${annTax.toFixed(2)} → Per-Period: $${inState.toFixed(2)}`);
  }
  
  if (suppWages > 0 && !exempt) {
    inStateSupp = suppWages * IN_RATE;
    steps.push(`Supplemental: $${suppWages.toFixed(2)} × 2.95% = $${inStateSupp.toFixed(2)}`);
  }
  
  if (countyRate > 0 && countyName) {
    const ann = periodGross * periods;
    const taxable = Math.max(0, ann - totalExempt);
    inLocal = (taxable * countyRate / periods) + (suppWages * countyRate);
    steps.push(`County (${countyName}): $${taxable.toFixed(2)} × ${(countyRate * 100).toFixed(4)}% = $${inLocal.toFixed(2)}`);
  }
  
  return {
    stateIncomeTax: Math.round(inState * 100) / 100,
    supplementalTax: Math.round(inStateSupp * 100) / 100,
    localTax: Math.round(inLocal * 100) / 100,
    total: Math.round((inState + inStateSupp + inLocal) * 100) / 100,
    steps
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initINCalculator, calcInState };
}
