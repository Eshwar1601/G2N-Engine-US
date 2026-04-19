# Completed States - Extraction List

## ✅ States with Complete Calculators in HTML

Total: **17 states**

### List of Completed States:

1. **AK** - Alaska
2. **AL** - Alabama  
3. **AR** - Arkansas
4. **AZ** - Arizona
5. **CA** - California ✅ (Already extracted)
6. **CO** - Colorado
7. **DE** - Delaware
8. **GA** - Georgia
9. **HI** - Hawaii
10. **ID** - Idaho
11. **IL** - Illinois
12. **IN** - Indiana
13. **KS** - Kansas
14. **KY** - Kentucky
15. **LA** - Louisiana
16. **ME** - Maine
17. **NJ** - New Jersey

### States NOT in HTML (33 + DC = 34 remaining):
- CT, FL, IA, MA, MD, MI, MN, MO, MS, MT, NC, ND, NE, NH, NM, NV, NY, OH, OK, OR, PA, RI, SC, SD, TN, TX, UT, VA, VT, WA, WI, WV, WY, DC

These will be added in Phase 2.

---

## 📊 Extraction Strategy

### Phase 1 (Current): Extract 17 Completed States
All states listed above have complete calculator functions in the HTML.

### Phase 2 (Later): Add Remaining 34 Jurisdictions
Will be built based on state tax publications.

---

## 🎯 Extraction Priority

### High Priority (Top 10 by population):
1. ✅ **CA** - California (Already done)
2. **TX** - Texas (NOT in HTML - no income tax)
3. **FL** - Florida (NOT in HTML - no income tax)
4. **NY** - New York (NOT in HTML)
5. **PA** - Pennsylvania (NOT in HTML)
6. **IL** - Illinois ✅ (In HTML)
7. **OH** - Ohio (NOT in HTML)
8. **GA** - Georgia ✅ (In HTML)
9. **NC** - North Carolina (NOT in HTML)
10. **MI** - Michigan (NOT in HTML)

### Available from HTML (by population):
1. ✅ CA - California
2. ✅ IL - Illinois  
3. ✅ GA - Georgia
4. ✅ AZ - Arizona
5. ✅ IN - Indiana
6. ✅ CO - Colorado
7. ✅ AL - Alabama
8. ✅ LA - Louisiana
9. ✅ KY - Kentucky
10. ✅ KS - Kansas
11. ✅ AR - Arkansas
12. ✅ NJ - New Jersey
13. ✅ ID - Idaho
14. ✅ HI - Hawaii
15. ✅ ME - Maine
16. ✅ DE - Delaware
17. ✅ AK - Alaska

---

## 📁 File Structure for Each State

### For Each State, Create 2 Files:

**1. Calculator:** `js/calculators/states/[STATE]-calculator.js`
- Extracted from HTML
- Contains calculation logic only
- Loads rates from JSON

**2. Rates:** `data/states/[STATE]-2026-rates.json`
- Extract hardcoded constants
- Tax brackets
- Standard deductions
- SUI/SDI rates
- Wage bases

---

## ⏱️ Extraction Time Estimate

- **Per state:** ~3-5 minutes
- **17 states total:** ~60-90 minutes
- **Already done:** CA (1 state)
- **Remaining:** 16 states

---

## 🚀 Next Steps

Extract all 16 remaining completed states:
- AK, AL, AR, AZ, CO, DE, GA, HI, ID, IL, IN, KS, KY, LA, ME, NJ

Each extraction creates 2 files:
- Calculator JS file
- Rates JSON file

Total new files: **32 files** (16 × 2)

---

**Ready to extract all 16 remaining states?**
