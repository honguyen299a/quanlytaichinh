import { budgetProgress, dec, nextOccurrence, splitExpense, vnd } from './money';
describe('Money and financial rules', () => {
 test('keeps exact arithmetic beyond JS safe integers', () => { expect(dec('9007199254740993').plus(7).toFixed(2)).toBe('9007199254741000.00'); expect(vnd('9007199254740993')).toBe('9007199254740993.00'); });
 test.each(['0','-1','1.01','NaN','Infinity','1e6','10000000000000000'])('rejects invalid VND %s', value => expect(() => vnd(value)).toThrow());
 test('accepts zero initial balances', () => expect(vnd('0', false)).toBe('0.00'));
 test('allocates equal split remainder deterministically', () => { const parts = splitExpense('100', 'EQUAL', [{ userId: 'a' },{ userId: 'b' },{ userId: 'c' }]); expect(parts.map(p => p.amount)).toEqual(['34.00','33.00','33.00']); });
 test('handles percentage and shares with exact conservation', () => {
  expect(splitExpense('101','PERCENTAGE',[{userId:'a',value:'25'},{userId:'b',value:'75'}]).map(p=>p.amount)).toEqual(['25.00','76.00']);
  expect(splitExpense('100','SHARES',[{userId:'a',value:'1'},{userId:'b',value:'2'}]).map(p=>p.amount)).toEqual(['33.00','67.00']);
 });
 test('rejects incorrect percentage totals, exact totals, duplicate members', () => {
  expect(()=>splitExpense('100','PERCENTAGE',[{userId:'a',value:'99'}])).toThrow();
  expect(()=>splitExpense('100','EXACT',[{userId:'a',value:'90'}])).toThrow();
  expect(()=>splitExpense('100','EQUAL',[{userId:'a'},{userId:'a'}])).toThrow();
 });
 test('forecast uses inclusive elapsed days and marks predictions', () => {
  const p = budgetProgress('10000000','4000000','2026-12-01','2026-12-30','2026-12-10');
  expect(p.averageDailySpending).toBe('400000.00'); expect(p.projectedSpending).toBe('12000000.00'); expect(p.remaining).toBe('6000000.00'); expect(p.forecastDisclaimer).toContain('Dự đoán');
 });
 test.each([[80,'WARNING'],[100,'EXCEEDED'],[120,'CRITICAL']])('budget %s%% status %s', (pct,status) => expect(budgetProgress('100', String(pct), '2026-12-01','2026-12-31','2026-12-10').status).toBe(status));
 test('future budgets have zero projected spending',()=>expect(budgetProgress('100','0','2027-01-01','2027-01-31','2026-12-02').projectedSpending).toBe('0.00'));
 test('monthly recurrence preserves Jan 31 anchor across February', () => {
  expect(nextOccurrence('2026-01-31','MONTHLY',1,31)).toBe('2026-02-28'); expect(nextOccurrence('2026-02-28','MONTHLY',1,31)).toBe('2026-03-31');
 });
 test('leap year and weekly recurrence',()=>{expect(nextOccurrence('2024-02-29','YEARLY',1,29)).toBe('2025-02-28'); expect(nextOccurrence('2026-12-01','WEEKLY',2)).toBe('2026-12-15');});
});
