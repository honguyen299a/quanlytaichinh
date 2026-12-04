import { MigrationInterface, QueryRunner } from 'typeorm';
export class NotificationArchive1800000000002 implements MigrationInterface {
 name = 'NotificationArchive1800000000002';
 async up(q: QueryRunner) { await q.query('ALTER TABLE notifications ADD COLUMN deleted tinyint NOT NULL DEFAULT 0'); }
 async down(q: QueryRunner) { await q.query('ALTER TABLE notifications DROP COLUMN deleted'); }
}
