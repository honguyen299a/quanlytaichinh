export const notificationTypes = ['BUDGET_THRESHOLD','LARGE_TRANSACTION','DUPLICATE_TRANSACTION','SPENDING_SPIKE','CATEGORY_INCREASE','LOW_BALANCE','GROUP_INVITATION','GROUP_EXPENSE','SETTLEMENT_SUBMITTED','SETTLEMENT_RESULT','SETTLEMENT_REMINDER','RECURRING','GOAL_MILESTONE','GOAL_RISK','SYSTEM'] as const;
export interface NotificationTemplate { type: string; title: string; message: string }
export const defaultTemplates = (): NotificationTemplate[] => notificationTypes.map(type => ({ type, title: '{{title}}', message: '{{message}}' }));
