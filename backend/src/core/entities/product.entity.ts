import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from './base';
import { MarketplaceProduct } from './marketplace-product.entity';

/** Our own product card: one row per physical product, whatever marketplace sells it. */
@Entity('products')
export class Product extends BaseEntity {
  @Column({ unique: true })
  @ApiProperty()
  sku: string;

  @Column()
  @ApiProperty()
  name: string;

  @OneToMany(() => MarketplaceProduct, (mp) => mp.product)
  marketplaceProducts: MarketplaceProduct[];
}
