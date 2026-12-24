import { Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { InventoryService } from '@core/modules/inventory';
import { seedAssignmentData } from '../../../seeds/assignment-data';

/** Prototype only: lets a reviewer change data freely and come back to the assignment set. */
@ApiTags('Demo')
@Controller('demo')
export class DemoController {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly inventoryService: InventoryService,
  ) {}

  @Post('reset')
  @ApiOperation({ summary: 'Reload the assignment test data' })
  async reset() {
    await seedAssignmentData(this.dataSource);
    await this.inventoryService.recalculateAll();
    return { ok: true };
  }
}
