import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Marketplace } from '@core/enums';

export class MarketplaceMappingDto {
  @ApiProperty({ enum: Marketplace })
  @IsEnum(Marketplace)
  marketplace: Marketplace;

  @ApiProperty({ example: 'OZ-123456' })
  @IsString()
  @IsNotEmpty()
  externalId: string;
}

export class CreateProductDto {
  @ApiProperty({ example: 'SKU-C' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiProperty({ example: 'Product C' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ type: [MarketplaceMappingDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarketplaceMappingDto)
  mappings?: MarketplaceMappingDto[];
}
