import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base';
import { Product } from './product.entity';
import { Marketplace } from '@core/enums';

/** Maps a product to its id on a marketplace (Ozon offer_id / sku, WB nmID). */
@Entity('marketplace_products')
@Index(['marketplace', 'externalId'], { unique: true })
export class MarketplaceProduct extends BaseEntity {
  @Column({ type: 'varchar' })
  @ApiProperty({ enum: Marketplace })
  marketplace: Marketplace;

  @Column({ name: 'external_id' })
  @ApiProperty()
  externalId: string;

  @Column({ name: 'product_id' })
  productId: string;

  @ManyToOne(() => Product, (p) => p.marketplaceProducts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;
}
