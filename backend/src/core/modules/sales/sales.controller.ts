import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { CreateReturnDto, CreateSaleDto, FilterSalesDto } from './dto';

@ApiTags('Sales')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({ summary: 'Sales for a period' })
  findAll(@Query() filter: FilterSalesDto) {
    return this.salesService.findAll(filter);
  }

  @Post()
  @ApiOperation({ summary: 'Add a sale (optionally with its costs); FIFO is recalculated' })
  create(@Body() dto: CreateSaleDto) {
    return this.salesService.create(dto);
  }

  @Post(':id/returns')
  @ApiOperation({ summary: 'Register a return; units go back to stock' })
  addReturn(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReturnDto,
  ) {
    return this.salesService.addReturn(id, dto);
  }
}
