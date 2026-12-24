import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base';
import { Product } from './product.entity';
import { OperationSource } from '@core/enums';

/** A receipt of goods: one FIFO lot. Money is stored in kopecks. */
@Entity('purchases')
@Index(['productId', 'date'])
export class Purchase extends BaseEntity {
  @Column({ type: 'date' })
  @ApiProperty({ example: '2026-12-01' })
  date: string;

  @Column({ name: 'product_id' })
  @ApiProperty()
  productId: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column({ type: 'integer' })
  @ApiProperty()
  quantity: number;

  @Column({ name: 'unit_cost', type: 'integer' })
  @ApiProperty({ description: 'kopecks' })
  unitCost: number;

  @Column({ type: 'varchar', default: OperationSource.MANUAL })
  source: OperationSource;
}
