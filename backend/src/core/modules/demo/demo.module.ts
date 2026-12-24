import { Module } from '@nestjs/common';
import { InventoryModule } from '@core/modules/inventory';
import { DemoController } from './demo.controller';

@Module({ imports: [InventoryModule], controllers: [DemoController] })
export class DemoModule {}
