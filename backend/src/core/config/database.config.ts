import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import * as path from 'path';
import * as ENTITIES from '@core/entities';
import * as MIGRATIONS from '@core/migrations';

/**
 * SQLite keeps the prototype a one-command start. Every query is written in
 * portable SQL, so switching to Postgres is a change of `type` and credentials.
 */
export const buildDatabaseOptions = (dbPath: string): TypeOrmModuleOptions => ({
  type: 'better-sqlite3',
  database: dbPath,
  entities: Object.values(ENTITIES),
  migrations: Object.values(MIGRATIONS),
  migrationsRun: true,
  migrationsTableName: 'app_migrations',
  synchronize: false,
});

export const databaseConfiguration = registerAs('database', () =>
  buildDatabaseOptions(
    path.resolve(process.cwd(), process.env.DB_PATH ?? 'data/expim.sqlite'),
  ),
);
