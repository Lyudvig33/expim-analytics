import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Expense } from '@core/entities';
import { periodBounds } from '@core/helpers';
import { CreateExpenseDto, FilterExpensesDto } from './dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expenseRepository: Repository<Expense>,
  ) {}

  async findAll(filter: FilterExpensesDto) {
    const { from, to } = periodBounds(filter);
    const [results, count] = await this.expenseRepository.findAndCount({
      where: {
        date: Between(from, to),
        ...(filter.marketplace && { marketplace: filter.marketplace }),
        ...(filter.type && { type: filter.type }),
        ...(filter.productId && { productId: filter.productId }),
      },
      relations: { product: true },
      order: { date: 'DESC', createdAt: 'DESC' },
    });
    return { results, count };
  }

  create(dto: CreateExpenseDto) {
    return this.expenseRepository.save(this.expenseRepository.create(dto));
  }
}
