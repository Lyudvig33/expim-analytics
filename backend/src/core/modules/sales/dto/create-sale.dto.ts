import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Marketplace } from '@core/enums';

export class CreateSaleDto {
  @ApiProperty({ example: '2026-12-08' })
  @IsDateString()
  date: string;

  @ApiProperty({ enum: Marketplace })
  @IsEnum(Marketplace)
  marketplace: Marketplace;

  @ApiProperty()
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 150000, description: 'kopecks per unit' })
  @IsInt()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  externalId?: string;

  @ApiPropertyOptional({ description: 'kopecks, booked as an expense of this sale' })
  @IsOptional()
  @IsInt()
  @Min(0)
  commission?: number;

  @ApiPropertyOptional({ description: 'kopecks' })
  @IsOptional()
  @IsInt()
  @Min(0)
  logistics?: number;

  @ApiPropertyOptional({ description: 'kopecks' })
  @IsOptional()
  @IsInt()
  @Min(0)
  advertising?: number;
}
