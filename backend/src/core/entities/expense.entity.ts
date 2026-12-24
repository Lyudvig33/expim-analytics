import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base';
import { Product } from './product.entity';
import { Sale } from './sale.entity';
import { ExpenseType, Marketplace, OperationSource } from '@core/enums';

/** A marketplace cost: commission, logistics, advertising… Tied to a sale when known. */
@Entity('expenses')
@Index(['date'])
@Index(['saleId'])
@Index(['marketplace', 'externalId'], { unique: true })
export class Expense extends BaseEntity {
  @Column({ type: 'date' })
  @ApiProperty()
  date: string;

  @Column({ type: 'varchar' })
  @ApiProperty({ enum: Marketplace })
  marketplace: Marketplace;

  @Column({ type: 'varchar' })
  @ApiProperty({ enum: ExpenseType })
  type: ExpenseType;

  @Column({ type: 'integer' })
  @ApiProperty({ description: 'kopecks' })
  amount: number;

  @Column({ name: 'product_id', nullable: true })
  @ApiProperty({ required: false })
  productId: string | null;

  @ManyToOne(() => Product, { nullable: true })
  @JoinColumn({ name: 'product_id' })
  product: Product | null;

  @Column({ name: 'sale_id', nullable: true })
  @ApiProperty({ required: false })
  saleId: string | null;

  @ManyToOne(() => Sale, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sale_id' })
  sale: Sale | null;

  @Column({ name: 'external_id', type: 'varchar', nullable: true })
  externalId: string | null;

  @Column({ type: 'varchar', default: OperationSource.MANUAL })
  source: OperationSource;
}
