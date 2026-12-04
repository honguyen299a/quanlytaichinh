import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import { mkdirSync } from 'node:fs';
dotenv.config({ path: '../backend/.env', quiet: true });
test('desktop: real login, dashboard, feature navigation and dialogs', async ({ page }) => {
 const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
 await page.goto('/login');
 await page.getByLabel('Email', { exact: true }).fill('user1@smart-expense.local');
 await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_PASSWORD!);
 const loginResponse = page.waitForResponse(r=>r.url().endsWith('/auth/login')&&r.request().method()==='POST');
 await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
 const accessToken=(await (await loginResponse).json()).data.accessToken;
 await expect(page).toHaveURL(/\/dashboard$/);
 await expect(page.getByRole('heading', { name: 'Tổng quan tài chính.' })).toBeVisible();
 await expect(page.getByText('Tổng số dư khả dụng')).toBeVisible();
 await expect(page.locator('canvas')).toHaveCount(2);
 await expect(page.locator('.stat-card').first()).toContainText('VNĐ');
 mkdirSync('../docs/screenshots', { recursive: true });
 await page.screenshot({ path: '../docs/screenshots/dashboard-desktop.png', fullPage: true, animations: 'disabled' });
 await page.getByRole('link', { name: 'Giao dịch', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Giao dịch.' })).toBeVisible();
 await expect(page.locator('.data-table tbody tr').first()).toContainText('VNĐ');
 await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await expect(page.getByLabel('Số tiền (VNĐ)', { exact: true })).toBeVisible();
 await page.getByRole('button', { name: 'Hủy', exact: true }).click();
 await page.getByRole('link',{name:'Tài khoản tiền',exact:true}).click();
 await page.getByRole('button',{name:'Thêm tài khoản',exact:true}).click();
 const accountName=`UI test ${Date.now()}`;await page.getByLabel('Tên tài khoản',{exact:true}).fill(accountName);
 const accountResponse=page.waitForResponse(r=>r.url().endsWith('/accounts')&&r.request().method()==='POST');await page.getByRole('button',{name:'Lưu',exact:true}).click();
 const created=await accountResponse;expect(created.status()).toBe(201);const accountId=(await created.json()).data.id;
 try { await expect(page.getByRole('heading',{name:accountName,exact:true})).toBeVisible(); }
 finally { const cleaned=await page.request.delete(`/api/v1/accounts/${accountId}`,{headers:{Authorization:`Bearer ${accessToken}`}});expect(cleaned.ok()).toBe(true); }
 for (const [link, heading] of [['Tài khoản tiền','Tài khoản tiền.'],['Ngân sách','Ngân sách.'],['Chi tiêu nhóm','Chi tiêu nhóm.'],['Mục tiêu tiết kiệm','Mục tiêu tiết kiệm.'],['Giao dịch định kỳ','Giao dịch định kỳ.'],['Báo cáo','Báo cáo tài chính.'],['Cảnh báo','Cảnh báo tài chính.'],['Danh mục','Danh mục.']] as const) {
  await page.getByRole('link',{name:link,exact:true}).click(); await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  await expect(page.getByText('Chưa thể tải dữ liệu',{exact:true})).toHaveCount(0);
 }
 await page.getByRole('link',{name:'Chi tiêu nhóm',exact:true}).click();
 await page.getByRole('link',{name:'Mở không gian nhóm'}).first().click();
 await expect(page.getByRole('tab',{name:'Công nợ & thanh toán'})).toBeVisible();
 await page.getByRole('tab',{name:'Công nợ & thanh toán'}).click();
 await expect(page.getByRole('heading',{name:'Ai cần trả cho ai?'})).toBeVisible();
 expect(errors).toEqual([]);
});
test('mobile: responsive dashboard and navigation drawer', async ({ page }) => {
 await page.setViewportSize({width:390,height:844});await page.goto('/login');
 await page.getByLabel('Email',{exact:true}).fill('user1@smart-expense.local');await page.getByLabel('Mật khẩu',{exact:true}).fill(process.env.SEED_PASSWORD!);await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
 await expect(page).toHaveURL(/\/dashboard$/);await expect(page.getByText('Tổng số dư khả dụng')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'../docs/screenshots/dashboard-mobile.png',fullPage:true,animations:'disabled'});
 await page.getByRole('button',{name:'Mở điều hướng'}).click();await page.getByRole('link',{name:'Ngân sách',exact:true}).click();await expect(page.getByRole('heading',{name:'Ngân sách.'})).toBeVisible();
 await expect(page.locator('.sidebar')).not.toHaveClass(/open/);
});
test('admin: protected dashboard and operational panels', async ({ page }) => {
 await page.goto('/login');await page.getByLabel('Email',{exact:true}).fill('admin@smart-expense.local');await page.getByLabel('Mật khẩu',{exact:true}).fill(process.env.SEED_PASSWORD!);await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await expect(page).toHaveURL(/\/dashboard$/);
 await page.getByRole('link',{name:'Quản trị hệ thống'}).click();await expect(page.getByRole('heading',{name:'Trung tâm quản trị.'})).toBeVisible();
 await expect(page.getByText('user1@smart-expense.local',{exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'Background jobs'}).click();await expect(page.getByRole('heading',{name:'Hàng đợi BullMQ'})).toBeVisible();
 await page.getByRole('tab',{name:'Cấu hình',exact:true}).click();await expect(page.getByRole('button',{name:'Chỉnh sửa cấu hình'})).toBeVisible();
 await page.getByRole('tab',{name:'Mẫu thông báo'}).click();await expect(page.getByRole('heading',{name:'Mẫu thông báo nghiệp vụ'})).toBeVisible();await expect(page.getByText('BUDGET_THRESHOLD',{exact:true})).toBeVisible();
});
