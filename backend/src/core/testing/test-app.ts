import { Test } from '@nestjs/testing';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from '@core/config';
import { InventoryService } from '@core/modules/inventory';
import { FEATURE_MODULES } from '../../app.module';
import { seedAssignmentData } from '../../seeds/assignment-data';

/** The whole app on an in-memory SQLite, migrated and seeded with the assignment data. */
export async function createTestApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [
      TypeOrmModule.forRoot(buildDatabaseOptions(':memory:') as TypeOrmModuleOptions),
      ...FEATURE_MODULES,
    ],
  }).compile();
  await moduleRef.init();
  const ids = await seedAssignmentData(moduleRef.get(DataSource));
  await moduleRef.get(InventoryService).recalculateAll();
  return { moduleRef, ids };
}
