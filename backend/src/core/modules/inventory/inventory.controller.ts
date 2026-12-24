import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'Stock and its FIFO value at the end of a date' })
  @ApiQuery({ name: 'asOf', required: false, example: '2026-12-31' })
  stock(@Query('asOf') asOf?: string) {
    return this.inventoryService.stock(asOf || undefined);
  }

  @Post('recalculate')
  @ApiOperation({ summary: 'Rebuild FIFO allocations of every product' })
  async recalculate() {
    await this.inventoryService.recalculateAll();
    return { ok: true };
  }
}
