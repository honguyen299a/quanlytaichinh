import { MoneyPipe } from './ui';
describe('Exact VND display',()=>{
 const pipe=new MoneyPipe();
 it('preserves amounts above the JavaScript safe integer limit',()=>expect(pipe.transform('9999999999999999.00')).toBe('9.999.999.999.999.999 VNĐ'));
 it('rounds forecast fractions without binary float conversion',()=>{expect(pipe.transform('1000.50')).toBe('1.001 VNĐ');expect(pipe.transform('-0.50')).toBe('-1 VNĐ');});
 it('formats zero and invalid inputs clearly',()=>{expect(pipe.transform(null)).toBe('0 VNĐ');expect(pipe.transform('NaN')).toBe('—');});
});
