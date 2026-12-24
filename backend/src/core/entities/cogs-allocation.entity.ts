import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base';
import { Sale } from './sale.entity';
import { Purchase } from './purchase.entity';

/**
 * FIFO result: how many units of a sale were taken from which purchase lot.
 * Derived data, rebuilt per product whenever its purchases, sales or returns change.
 */
@Entity('cogs_allocations')
@Index(['saleId'])
@Index(['purchaseId'])
@Index(['productId'])
export class CogsAllocation extends BaseEntity {
  @Column({ name: 'product_id' })
  productId: string;

  @Column({ name: 'sale_id' })
  @ApiProperty()
  saleId: string;

  @ManyToOne(() => Sale, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sale_id' })
  sale: Sale;

  @Column({ name: 'purchase_id' })
  @ApiProperty()
  purchaseId: string;

  @ManyToOne(() => Purchase, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'purchase_id' })
  purchase: Purchase;

  @Column({ type: 'integer' })
  @ApiProperty()
  quantity: number;

  @Column({ name: 'unit_cost', type: 'integer' })
  @ApiProperty()
  unitCost: number;
}
