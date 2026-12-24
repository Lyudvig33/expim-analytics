import * as path from 'path';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from './src/core/config/database.config';

/** Used by the TypeORM CLI (migration:generate / run / revert). */
export const dataSource = new DataSource(
  buildDatabaseOptions(
    path.resolve(__dirname, process.env.DB_PATH ?? 'data/expim.sqlite'),
  ) as any,
);
