import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, Repository } from 'typeorm';
import { Product, Purchase } from '@core/entities';
import { OperationSource } from '@core/enums';
import { periodBounds } from '@core/helpers';
import { InventoryService } from '@core/modules/inventory';
import { CreatePurchaseDto, FilterPurchasesDto } from './dto';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(Purchase)
    private readonly purchaseRepository: Repository<Purchase>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly inventoryService: InventoryService,
  ) {}

  async findAll(filter: FilterPurchasesDto) {
    const { from, to } = periodBounds(filter);
    const [results, count] = await this.purchaseRepository.findAndCount({
      where: {
        date: Between(from, to),
        ...(filter.productId && { productId: filter.productId }),
      },
      relations: { product: true },
      order: { date: 'DESC', createdAt: 'DESC' },
    });
    return { results, count };
  }

  /** Saves the receipt and rebuilds FIFO of its product in one transaction. */
  async create(dto: CreatePurchaseDto, source = OperationSource.MANUAL) {
    return this.dataSource.transaction(async (em) => {
      if (!(await em.exists(Product, { where: { id: dto.productId } }))) {
        throw new NotFoundException('err_product_not_found');
      }
      const purchase = await em.save(Purchase, { ...dto, source });
      await this.inventoryService.recalculate([dto.productId], em);
      return purchase;
    });
  }
}
