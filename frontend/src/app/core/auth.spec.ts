import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Auth } from './auth';
describe('Auth session lifecycle', () => {
 beforeEach(()=>{sessionStorage.clear();TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])]});});
 afterEach(()=>TestBed.inject(HttpTestingController).verify());
 it('restores session via one refresh request shared across concurrent callers',()=>{
  sessionStorage.setItem('smart-expense-refresh','old-refresh');const auth=TestBed.inject(Auth);let count=0;
  auth.refresh().subscribe(()=>count++);auth.refresh().subscribe(()=>count++);
  TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/refresh').flush({data:{accessToken:'access',refreshToken:'rotated',user:{id:'1',name:'Hiền',role:'USER'}}});
  expect(count).toBe(2);expect(auth.accessToken()).toBe('access');expect(sessionStorage.getItem('smart-expense-refresh')).toBe('rotated');
 });
 it('clears invalid sessions on refresh rejection',()=>{
  sessionStorage.setItem('smart-expense-refresh','expired');const auth=TestBed.inject(Auth);auth.refresh().subscribe({error:()=>{}});
  TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/refresh').flush({}, {status:401,statusText:'Unauthorized'});
  expect(auth.user()).toBeNull();expect(sessionStorage.getItem('smart-expense-refresh')).toBeNull();
 });
});
