import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Workbook } from 'exceljs';
import { CurrentUser, Principal } from '../../common/http';
import { FinanceService } from './finance.service';
import { AccountDto, AccountPatchDto, CategoryDto, CategoryPatchDto, RefundDto, TransactionDto, TransactionPatchDto, TransactionQuery } from './finance.dto';
@ApiTags('Accounts') @ApiBearerAuth() @Controller('accounts')
export class AccountsController {
  constructor(private s: FinanceService) {}
  @Get() list(@CurrentUser() u: Principal) { return this.s.accounts(u.id); }
  @Post() create(@CurrentUser() u: Principal, @Body() d: AccountDto) { return this.s.createAccount(u.id, d); }
  @Get(':id') get(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.account(u.id, id); }
  @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: AccountPatchDto) { return this.s.patchAccount(u.id, id, d); }
  @Delete(':id') remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.deleteAccount(u.id, id); }
}
@ApiTags('Categories') @ApiBearerAuth() @Controller('categories')
export class CategoriesController {
  constructor(private s: FinanceService) {}
  @Get() list(@CurrentUser() u: Principal) { return this.s.categories(u.id); }
  @Post() create(@CurrentUser() u: Principal, @Body() d: CategoryDto) { return this.s.createCategory(u.id, d); }
  @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: CategoryPatchDto) { return this.s.patchCategory(u.id, id, d); }
  @Delete(':id') remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.patchCategory(u.id, id, { active: false }); }
}
@ApiTags('Transactions') @ApiBearerAuth() @Controller('transactions')
export class TransactionsController {
  constructor(private s: FinanceService) {}
  @Get() list(@CurrentUser() u: Principal, @Query() q: TransactionQuery) { return this.s.transactions(u.id, q); }
  @Get('export') async csv(@CurrentUser() u: Principal, @Query() q: TransactionQuery, @Res() res: Response) {
    const items = await this.s.queryTransactions(u.id, q).take(10000).getMany();
    const escape = (v: unknown) => '"' + String(v ?? '').replace(/^[\s=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const rows = [['Ngày', 'Loại', 'Tài khoản', 'Danh mục', 'Số tiền VND', 'Mô tả'], ...items.map(t => [t.date, t.type, t.account?.name, t.category?.name, t.amount, t.description])];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.attachment('smart-expense.csv'); res.send('\uFEFF' + rows.map(r => r.map(escape).join(',')).join('\r\n'));
  }
  @Get('export.xlsx') async excel(@CurrentUser() u: Principal, @Query() q: TransactionQuery, @Res() res: Response) {
    const items = await this.s.queryTransactions(u.id, q).take(10000).getMany();
    const workbook = new Workbook(); const sheet = workbook.addWorksheet('Giao dịch');
    sheet.addRow(['Ngày', 'Loại', 'Tài khoản', 'Danh mục', 'Số tiền VND', 'Mô tả']);
    items.forEach(t => sheet.addRow([t.date, t.type, t.account?.name, t.category?.name, t.amount, t.description]));
    sheet.columns.forEach(c => { c.width = 24; }); sheet.getRow(1).font = { bold: true };
    res.attachment('smart-expense.xlsx'); res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    await workbook.xlsx.write(res); res.end();
  }
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @Post() create(@CurrentUser() u: Principal, @Body() d: TransactionDto, @Headers('idempotency-key') key: string) { return this.s.createTransaction(u.id, d, key); }
  @Get(':id') get(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.transaction(u.id, id); }
  @Patch(':id') patch(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: TransactionPatchDto) { return this.s.patchTransaction(u.id, id, d); }
  @Delete(':id') remove(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string) { return this.s.deleteTransaction(u.id, id); }
  @ApiHeader({ name: 'Idempotency-Key', required: true }) @Post(':id/refund') refund(@CurrentUser() u: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() d: RefundDto, @Headers('idempotency-key') key: string) { return this.s.refund(u.id, id, d, key); }
}
