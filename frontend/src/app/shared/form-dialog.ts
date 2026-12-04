import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Option } from '../core/api';
export interface Field { key: string; label: string; type?: string; required?: boolean; value?: any; options?: Option[]; hint?: string; when?: { key: string; value: any }; min?: number; max?: number }
export interface FormSpec { title: string; description?: string; fields: Field[]; submit?: string }
@Component({ standalone: true, imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule], template: `
 <h2 mat-dialog-title>{{data.title}}</h2><mat-dialog-content><p class="muted">{{data.description}}</p><form id="entry-form" [formGroup]="form" (ngSubmit)="submit()" class="dialog-form">
 @for (f of data.fields; track f.key) { @if (!f.when || form.get(f.when.key)?.value === f.when.value) {
  @if (f.type === 'checkbox') {<mat-checkbox [formControlName]="f.key">{{f.label}}</mat-checkbox>}
  @else {<mat-form-field appearance="outline"><mat-label>{{f.label}}</mat-label>
   @if (f.options) {<mat-select [formControlName]="f.key">@if (!f.required) {<mat-option value="">Không chọn</mat-option>} @for (o of f.options; track o.value) {<mat-option [value]="o.value">{{o.label}}</mat-option>}</mat-select>}
   @else if (f.type === 'textarea') {<textarea matInput [formControlName]="f.key" rows="3" maxlength="500"></textarea>}
   @else {<input matInput [type]="f.type === 'number' ? 'text' : f.type || 'text'" [attr.inputmode]="f.type === 'number' ? 'numeric' : null" [formControlName]="f.key" [attr.maxlength]="f.type === 'password' ? 72 : 500">}
   @if (f.hint) {<mat-hint>{{f.hint}}</mat-hint>}<mat-error>Vui lòng nhập {{f.label.toLowerCase()}} hợp lệ.</mat-error>
  </mat-form-field>}
 }}
 </form></mat-dialog-content><mat-dialog-actions align="end"><button mat-button mat-dialog-close>Hủy</button><button mat-flat-button type="submit" form="entry-form">{{data.submit || 'Lưu'}}</button></mat-dialog-actions>` })
export class FormDialog {
 data: FormSpec = inject(MAT_DIALOG_DATA); private ref = inject(MatDialogRef<FormDialog>); private fb = inject(FormBuilder);
 form = this.fb.group(Object.fromEntries(this.data.fields.map(f => [f.key, [f.value ?? (f.type === 'checkbox' ? false : ''), [...(f.required && !f.when ? [Validators.required] : []), ...(f.type === 'email' ? [Validators.email] : []), ...(f.type === 'number' ? [Validators.min(f.min ?? 1), Validators.pattern(/^\d+$/), ...(f.max!==undefined?[Validators.max(f.max)]:[])] : [])]]])));
 submit() {
   this.form.markAllAsTouched(); if (this.form.invalid) return;
   const values: Record<string, any> = { ...this.form.value };
   for (const f of this.data.fields) { if (f.when && values[f.when.key] !== f.when.value) delete values[f.key]; else if (f.type === 'number') values[f.key] = String(values[f.key]); if (values[f.key] === '' && !f.required) delete values[f.key]; }
   this.ref.close(values);
 }
}
