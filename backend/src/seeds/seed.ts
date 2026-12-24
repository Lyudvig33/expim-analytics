import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { InventoryService } from '@core/modules/inventory';
import { seedAssignmentData } from './assignment-data';

async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  await seedAssignmentData(app.get(DataSource));
  await app.get(InventoryService).recalculateAll();
  console.log('Seeded the assignment data (December 2026).');
  await app.close();
}
run();
