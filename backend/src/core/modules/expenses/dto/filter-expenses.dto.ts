import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PeriodDto } from '@core/dtos';
import { ExpenseType, Marketplace } from '@core/enums';

export class FilterExpensesDto extends PeriodDto {
  @ApiPropertyOptional({ enum: Marketplace })
  @IsOptional()
  @IsEnum(Marketplace)
  marketplace?: Marketplace;

  @ApiPropertyOptional({ enum: ExpenseType })
  @IsOptional()
  @IsEnum(ExpenseType)
  type?: ExpenseType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string;
}
