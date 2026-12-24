import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsUUID } from 'class-validator';
import { PeriodDto } from '@core/dtos';
import { Marketplace } from '@core/enums';

export class AnalyticsFilterDto extends PeriodDto {
  @ApiPropertyOptional({ enum: Marketplace })
  @IsOptional()
  @IsEnum(Marketplace)
  marketplace?: Marketplace;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string;
}

export const DRILLDOWN_METRICS = [
  'revenue',
  'cogs',
  'expenses',
  'profit',
] as const;
export type DrilldownMetric = (typeof DRILLDOWN_METRICS)[number];

export class DrilldownDto extends AnalyticsFilterDto {
  @ApiPropertyOptional({ enum: DRILLDOWN_METRICS, default: 'profit' })
  @IsOptional()
  @IsIn(DRILLDOWN_METRICS)
  metric?: DrilldownMetric;
}
