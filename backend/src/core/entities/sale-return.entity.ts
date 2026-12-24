import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base';
import { Sale } from './sale.entity';

/** Units of a sale given back: they reduce revenue and cost, and go back to stock. */
@Entity('sale_returns')
@Index(['saleId'])
export class SaleReturn extends BaseEntity {
  @Column({ type: 'date' })
  @ApiProperty()
  date: string;

  @Column({ name: 'sale_id' })
  @ApiProperty()
  saleId: string;

  @ManyToOne(() => Sale, (s) => s.returns, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sale_id' })
  sale: Sale;

  @Column({ type: 'integer' })
  @ApiProperty()
  quantity: number;

  @Column({ name: 'external_id', type: 'varchar', nullable: true, unique: true })
  externalId: string | null;
}
