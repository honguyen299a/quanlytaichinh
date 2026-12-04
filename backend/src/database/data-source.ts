import 'reflect-metadata';
import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { entities } from './entities';
import { InitialSchema1800000000000 } from './migrations/1800000000000-initial';
import { FinancialConstraints1800000000001 } from './migrations/1800000000001-constraints';
import { NotificationArchive1800000000002 } from './migrations/1800000000002-notification-archive';

export const dbOptions = (): DataSourceOptions => ({
  type: 'mysql', host: process.env.DATABASE_HOST || '127.0.0.1', port: Number(process.env.DATABASE_PORT || 3306),
  username: process.env.DATABASE_USERNAME, password: process.env.DATABASE_PASSWORD, database: process.env.DATABASE_NAME,
  charset: 'utf8mb4', timezone: 'Z', entities, migrations: [InitialSchema1800000000000, FinancialConstraints1800000000001, NotificationArchive1800000000002],
  synchronize: false, migrationsRun: false, logging: false, supportBigNumbers: true, bigNumberStrings: true,
  // Local loopback only. Remote deployments must configure trusted TLS instead.
  extra: { decimalNumbers: false, connectionLimit: 10, allowPublicKeyRetrieval: ['127.0.0.1', 'localhost', '::1'].includes(process.env.DATABASE_HOST || '127.0.0.1') },
});
// mysql2's timezone option controls conversion, not the server session timezone.
// Set UTC on every pooled connection so CURRENT_TIMESTAMP defaults are UTC too.
export class UTCDataSource extends DataSource {
  override async initialize(): Promise<this> {
    await super.initialize();
    const pool = (this.driver as unknown as { pool: { on(event: string, callback: (connection: { query(sql: string): void }) => void): void } }).pool;
    pool.on('connection', connection => connection.query("SET time_zone = '+00:00'"));
    await this.query("SET time_zone = '+00:00'");
    return this;
  }
}
export default new UTCDataSource(dbOptions());
