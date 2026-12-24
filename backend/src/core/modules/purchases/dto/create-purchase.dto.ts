import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, IsUUID, Min } from 'class-validator';

export class CreatePurchaseDto {
  @ApiProperty({ example: '2026-12-08' })
  @IsDateString()
  date: string;

  @ApiProperty()
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 90000, description: 'kopecks' })
  @IsInt()
  @Min(0)
  unitCost: number;
}
