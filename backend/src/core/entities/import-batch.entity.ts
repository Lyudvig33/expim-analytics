import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity } from 'typeorm';
import { BaseEntity } from './base';
import { ImportStatus, Marketplace } from '@core/enums';

/** One pull from a marketplace API: the audit trail for completeness checks. */
@Entity('import_batches')
export class ImportBatch extends BaseEntity {
  @Column({ type: 'varchar' })
  @ApiProperty({ enum: Marketplace })
  marketplace: Marketplace;

  @Column({ name: 'period_from', type: 'date' })
  @ApiProperty()
  periodFrom: string;

  @Column({ name: 'period_to', type: 'date' })
  @ApiProperty()
  periodTo: string;

  @Column({ type: 'varchar' })
  @ApiProperty({ enum: ImportStatus })
  status: ImportStatus;

  @Column({ name: 'received_count', type: 'integer', default: 0 })
  @ApiProperty()
  receivedCount: number;

  @Column({ name: 'inserted_count', type: 'integer', default: 0 })
  @ApiProperty()
  insertedCount: number;

  @Column({ name: 'updated_count', type: 'integer', default: 0 })
  @ApiProperty()
  updatedCount: number;

  @Column({ name: 'payload_hash', type: 'varchar', nullable: true })
  payloadHash: string | null;

  @Column({ type: 'text', nullable: true })
  error: string | null;
}
