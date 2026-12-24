import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { AnalyticsFilterDto, DrilldownDto } from './dto';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Revenue, COGS, expenses, profit, margin, stock value' })
  summary(@Query() f: AnalyticsFilterDto) {
    return this.analyticsService.summary(f);
  }

  @Get('pnl')
  @ApiOperation({ summary: 'P&L by product × marketplace' })
  pnl(@Query() f: AnalyticsFilterDto) {
    return this.analyticsService.pnl(f);
  }

  @Get('by-product')
  byProduct(@Query() f: AnalyticsFilterDto) {
    return this.analyticsService.byProduct(f);
  }

  @Get('by-marketplace')
  byMarketplace(@Query() f: AnalyticsFilterDto) {
    return this.analyticsService.byMarketplace(f);
  }

  @Get('expenses-breakdown')
  expensesBreakdown(@Query() f: AnalyticsFilterDto) {
    return this.analyticsService.expensesBreakdown(f);
  }

  @Get('daily')
  daily(@Query() f: AnalyticsFilterDto) {
    return this.analyticsService.daily(f);
  }

  @Get('drilldown')
  @ApiOperation({ summary: 'Operations a figure is made of (sales, FIFO lots, costs)' })
  drilldown(@Query() f: DrilldownDto) {
    return this.analyticsService.drilldown(f);
  }
}
