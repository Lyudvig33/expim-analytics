import { Controller, Get, Param, ParseEnumPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImportBatch } from '@core/entities';
import { Marketplace } from '@core/enums';
import { PeriodDto } from '@core/dtos';
import { SyncService } from './sync.service';

@ApiTags('Integrations')
@Controller('integrations')
export class IntegrationsController {
  constructor(
    private readonly syncService: SyncService,
    @InjectRepository(ImportBatch)
    private readonly batchRepository: Repository<ImportBatch>,
  ) {}

  @Post(':marketplace/sync')
  @ApiOperation({ summary: 'Pull a period from the (mocked) marketplace API and upsert it' })
  sync(
    @Param('marketplace', new ParseEnumPipe(Marketplace)) marketplace: Marketplace,
    @Query() period: PeriodDto,
  ) {
    return this.syncService.sync(
      marketplace,
      period.from ?? '2026-12-01',
      period.to ?? '2026-12-31',
    );
  }

  @Get('batches')
  @ApiOperation({ summary: 'Import log: what was received, when, how much' })
  batches() {
    return this.batchRepository.find({ order: { createdAt: 'DESC' }, take: 50 });
  }
}
