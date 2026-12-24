import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from './base';
import { Product } from './product.entity';
import { Marketplace, OperationSource } from '@core/enums';
import { SaleReturn } from './sale-return.entity';

/** A sale on a marketplace. external_id makes repeated API imports idempotent. */
@Entity('sales')
@Index(['marketplace', 'externalId'], { unique: true })
@Index(['date'])
@Index(['productId', 'date'])
export class Sale extends BaseEntity {
  @Column({ type: 'date' })
  @ApiProperty({ example: '2026-12-05' })
  date: string;

  @Column({ type: 'varchar' })
  @ApiProperty({ enum: Marketplace })
  marketplace: Marketplace;

  @Column({ name: 'product_id' })
  @ApiProperty()
  productId: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column({ type: 'integer' })
  @ApiProperty()
  quantity: number;

  @Column({ name: 'unit_price', type: 'integer' })
  @ApiProperty({ description: 'kopecks' })
  unitPrice: number;

  @Column({ name: 'external_id', type: 'varchar', nullable: true })
  @ApiProperty({ required: false })
  externalId: string | null;

  @Column({ type: 'varchar', default: OperationSource.MANUAL })
  source: OperationSource;

  @OneToMany(() => SaleReturn, (r) => r.sale)
  returns: SaleReturn[];
}
