import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, Repository } from 'typeorm';
import { Expense, Product, Sale, SaleReturn } from '@core/entities';
import { ExpenseType, OperationSource } from '@core/enums';
import { periodBounds } from '@core/helpers';
import { InventoryService } from '@core/modules/inventory';
import { CreateReturnDto, CreateSaleDto, FilterSalesDto } from './dto';

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly inventoryService: InventoryService,
  ) {}

  async findAll(filter: FilterSalesDto) {
    const { from, to } = periodBounds(filter);
    const [results, count] = await this.saleRepository.findAndCount({
      where: {
        date: Between(from, to),
        ...(filter.marketplace && { marketplace: filter.marketplace }),
        ...(filter.productId && { productId: filter.productId }),
      },
      relations: { product: true, returns: true },
      order: { date: 'DESC', createdAt: 'DESC' },
    });
    return { results, count };
  }

  /** Saves the sale with its marketplace costs, then rebuilds FIFO of the product. */
  async create(dto: CreateSaleDto, source = OperationSource.MANUAL) {
    const { commission, logistics, advertising, ...sale } = dto;
    return this.dataSource.transaction(async (em) => {
      if (!(await em.exists(Product, { where: { id: dto.productId } }))) {
        throw new NotFoundException('err_product_not_found');
      }
      const saved = await em.save(Sale, { ...sale, source });
      const costs: [ExpenseType, number | undefined][] = [
        [ExpenseType.COMMISSION, commission],
        [ExpenseType.LOGISTICS, logistics],
        [ExpenseType.ADVERTISING, advertising],
      ];
      for (const [type, amount] of costs) {
        if (!amount) continue;
        await em.save(Expense, {
          date: saved.date,
          marketplace: saved.marketplace,
          productId: saved.productId,
          saleId: saved.id,
          type,
          amount,
          source,
        });
      }
      await this.inventoryService.recalculate([saved.productId], em);
      return saved;
    });
  }

  async addReturn(saleId: string, dto: CreateReturnDto) {
    return this.dataSource.transaction(async (em) => {
      const sale = await em.findOne(Sale, {
        where: { id: saleId },
        relations: { returns: true },
      });
      if (!sale) throw new NotFoundException('err_sale_not_found');
      const returned = sale.returns.reduce((s, r) => s + r.quantity, 0);
      if (returned + dto.quantity > sale.quantity) {
        throw new BadRequestException('err_return_exceeds_sale');
      }
      const saved = await em.save(SaleReturn, { ...dto, saleId });
      await this.inventoryService.recalculate([sale.productId], em);
      return saved;
    });
  }
}
