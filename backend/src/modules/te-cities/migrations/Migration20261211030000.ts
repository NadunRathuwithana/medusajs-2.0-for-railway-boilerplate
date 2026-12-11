import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261211030000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`create table if not exists "te_city" ("id" text not null, "te_id" integer not null, "name" text not null, "is_active" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "te_city_pkey" primary key ("id"));`)
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_te_city_te_id_unique" ON "te_city" ("te_id") WHERE deleted_at IS NULL;`)
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_te_city_deleted_at" ON "te_city" ("deleted_at") WHERE deleted_at IS NULL;`)
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "te_city" cascade;`)
  }
}
