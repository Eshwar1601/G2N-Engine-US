/**
 * ALASKA STATE TAX CALCULATOR
 * State: Alaska (AK) | Year: 2026 | Type: No state income tax
 */

let AK_RATES = null;
function initAKCalculator(rates) { AK_RATES = rates; }

function calcAkState(periodGross, suppWages, periods, formData = {}) {
  if (!AK_RATES) throw new Error('AK rates not loaded');
  
  const steps = ['⚠ Alaska has no state income tax — SIT = $0.00'];
  
  return {
    stateIncomeTax: 0,
    supplementalTax: 0,
    total: 0,
    steps
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initAKCalculator, calcAkState };
}
