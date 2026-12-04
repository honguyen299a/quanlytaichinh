import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormDialog } from './form-dialog';
describe('Financial entry form',()=>{
 it('requires whole VND and preserves amount as a string',()=>{
  const close=vi.fn();TestBed.configureTestingModule({providers:[{provide:MAT_DIALOG_DATA,useValue:{title:'Test',fields:[{key:'amount',label:'VND',type:'number',required:true}]}},{provide:MatDialogRef,useValue:{close}}]});
  const form=TestBed.runInInjectionContext(()=>new FormDialog());form.form.patchValue({amount:'12.5'});form.submit();expect(close).not.toHaveBeenCalled();
  form.form.patchValue({amount:'150000'});form.submit();expect(close).toHaveBeenCalledWith({amount:'150000'});
  form.form.patchValue({amount:'9999999999999999'});form.submit();expect(close).toHaveBeenLastCalledWith({amount:'9999999999999999'});
 });
});
