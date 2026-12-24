import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto, FilterExpensesDto } from './dto';

@ApiTags('Expenses')
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'Marketplace costs for a period' })
  findAll(@Query() filter: FilterExpensesDto) {
    return this.expensesService.findAll(filter);
  }

  @Post()
  @ApiOperation({ summary: 'Add a cost (commission, logistics, advertising…)' })
  create(@Body() dto: CreateExpenseDto) {
    return this.expensesService.create(dto);
  }
}
