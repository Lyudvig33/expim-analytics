import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MarketplaceProduct, Product } from '@core/entities';
import { Marketplace } from '@core/enums';
import { CreateProductDto } from './dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(MarketplaceProduct)
    private readonly mappingRepository: Repository<MarketplaceProduct>,
  ) {}

  findAll() {
    return this.productRepository.find({
      relations: { marketplaceProducts: true },
      order: { name: 'ASC' },
    });
  }

  async create(dto: CreateProductDto) {
    if (await this.productRepository.exist({ where: { sku: dto.sku } })) {
      throw new ConflictException('err_sku_exists');
    }
    const product = await this.productRepository.save(
      this.productRepository.create({ sku: dto.sku, name: dto.name }),
    );
    for (const m of dto.mappings ?? []) {
      await this.mappingRepository.save({ ...m, productId: product.id });
    }
    return this.productRepository.findOne({
      where: { id: product.id },
      relations: { marketplaceProducts: true },
    });
  }

  /** Marketplace id → our product, for the import pipeline. */
  async resolveExternal(marketplace: Marketplace, externalId: string) {
    const m = await this.mappingRepository.findOne({
      where: { marketplace, externalId },
    });
    return m?.productId ?? null;
  }
}
