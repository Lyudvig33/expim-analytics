import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImportBatch } from '@core/entities';
import { InventoryModule } from '@core/modules/inventory';
import { OzonAdapter } from './adapters/ozon.adapter';
import { WbAdapter } from './adapters/wb.adapter';
import { MARKETPLACE_ADAPTERS } from './adapters/marketplace-adapter.interface';
import { SyncService } from './sync.service';
import { IntegrationsController } from './integrations.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ImportBatch]), InventoryModule],
  controllers: [IntegrationsController],
  providers: [
    OzonAdapter,
    WbAdapter,
    {
      provide: MARKETPLACE_ADAPTERS,
      useFactory: (ozon: OzonAdapter, wb: WbAdapter) => [ozon, wb],
      inject: [OzonAdapter, WbAdapter],
    },
    SyncService,
  ],
  exports: [SyncService],
})
export class IntegrationsModule {}
