import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/auth';
export const routes: Routes = [
 ...['login', 'register', 'forgot-password', 'reset-password', 'verify-email'].map(mode => ({ path: mode, data: { mode }, loadComponent: () => import('./features/auth/auth-page').then(m => m.AuthPage) })),
 { path: '', canActivate: [authGuard], loadComponent: () => import('./layout/layout').then(m => m.Layout), children: [
   { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
   { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) },
   { path: 'reports', data: { reports: true }, loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) },
   { path: 'transactions', loadComponent: () => import('./features/transactions/transactions').then(m => m.TransactionsPage) },
   { path: 'groups', loadComponent: () => import('./features/groups/groups').then(m => m.GroupsPage) },
   { path: 'groups/:id', loadComponent: () => import('./features/groups/group-detail').then(m => m.GroupDetail) },
   { path: 'invitations', loadComponent: () => import('./features/groups/invitations').then(m => m.InvitationsPage) },
   { path: 'profile', loadComponent: () => import('./features/profile/profile').then(m => m.ProfilePage) },
   { path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./features/admin/admin').then(m => m.AdminPage) },
   ...['accounts', 'categories', 'budgets', 'saving-goals', 'recurring-transactions', 'alerts', 'notifications'].map(feature => ({ path: feature, data: { feature }, loadComponent: () => import('./features/workbench/workbench').then(m => m.Workbench) })),
 ] },
 { path: '**', redirectTo: 'dashboard' }
];
