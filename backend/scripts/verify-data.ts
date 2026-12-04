import 'reflect-metadata';
import 'dotenv/config';
import ds from '../src/database/data-source';
import { Account, Debt, ExpenseSplit, GoalContribution, GroupExpense, SavingGoal, Settlement, Transaction } from '../src/database/entities';
import { dec } from '../src/common/money';
async function verify() {
 await ds.initialize();
 try {
  // Consistent read prevents legitimate concurrent writes from appearing as mismatches.
  const result=await ds.transaction('REPEATABLE READ',async em=>{
   const [accounts,transactions,contributions,goals,expenses,splits,debts,settlements]=await Promise.all([em.find(Account),em.findBy(Transaction,{deleted:false}),em.find(GoalContribution),em.find(SavingGoal),em.find(GroupExpense),em.find(ExpenseSplit),em.find(Debt),em.find(Settlement)]);
   const issues:string[]=[];
   for(const a of accounts){let expected=dec(a.initialBalance);for(const t of transactions){if(t.accountId===a.id)expected=expected.plus(dec(t.amount).mul(t.type==='EXPENSE'||t.type==='TRANSFER'?-1:1));if(t.type==='TRANSFER'&&t.destinationId===a.id)expected=expected.plus(t.amount);}for(const c of contributions.filter(c=>c.accountId===a.id))expected=expected.plus(dec(c.amount).mul(c.type==='WITHDRAW'?1:-1));if(!expected.eq(a.balance))issues.push(`Account balance mismatch: ${a.id}`);}
   for(const g of goals){const expected=contributions.filter(c=>c.goalId===g.id).reduce((s,c)=>s.plus(dec(c.amount).mul(c.type==='DEPOSIT'?1:-1)),dec(0));if(!expected.eq(g.currentAmount))issues.push(`Goal reserve mismatch: ${g.id}`);}
   for(const e of expenses){const total=splits.filter(s=>s.expenseId===e.id).reduce((s,p)=>s.plus(p.amount),dec(0));if(!total.eq(e.amount))issues.push(`Group split mismatch: ${e.id}`);}
   for(const d of debts){const paid=settlements.filter(s=>s.debtId===d.id&&s.status==='COMPLETED').reduce((s,p)=>s.plus(p.amount),dec(0));if(!dec(d.amount).minus(paid).eq(d.remaining))issues.push(`Debt remaining mismatch: ${d.id}`);}
   return {accounts:accounts.length,transactions:transactions.length,goals:goals.length,groupExpenses:expenses.length,debts:debts.length,issues};
  });
  console.log(JSON.stringify(result,null,2));if(result.issues.length)process.exitCode=1;
 }finally{await ds.destroy();}
}
verify().catch(e=>{console.error(e.name);process.exitCode=1;});
