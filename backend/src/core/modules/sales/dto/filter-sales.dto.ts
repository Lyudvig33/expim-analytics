import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PeriodDto } from '@core/dtos';
import { Marketplace } from '@core/enums';

export class FilterSalesDto extends PeriodDto {
  @ApiPropertyOptional({ enum: Marketplace })
  @IsOptional()
  @IsEnum(Marketplace)
  marketplace?: Marketplace;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string;
}
