import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto, FilterPurchasesDto } from './dto';

@ApiTags('Purchases')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  @ApiOperation({ summary: 'Receipts of goods for a period' })
  findAll(@Query() filter: FilterPurchasesDto) {
    return this.purchasesService.findAll(filter);
  }

  @Post()
  @ApiOperation({ summary: 'Add a receipt; FIFO is recalculated' })
  create(@Body() dto: CreatePurchaseDto) {
    return this.purchasesService.create(dto);
  }
}
