import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { appConfig, databaseConfiguration } from '@core/config';
import { AnalyticsModule } from '@core/modules/analytics';
import { ExpensesModule } from '@core/modules/expenses';
import { IntegrationsModule } from '@core/modules/integrations';
import { InventoryModule } from '@core/modules/inventory';
import { ProductsModule } from '@core/modules/products';
import { PurchasesModule } from '@core/modules/purchases';
import { SalesModule } from '@core/modules/sales';
import { DemoModule } from '@core/modules/demo/demo.module';
import { AppController } from './app.controller';

/** Business modules: each is self-contained and shares only core entities. */
export const FEATURE_MODULES = [
  ProductsModule,
  PurchasesModule,
  SalesModule,
  ExpensesModule,
  InventoryModule,
  AnalyticsModule,
  IntegrationsModule,
  DemoModule,
];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfiguration],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        config.get<TypeOrmModuleOptions>('database'),
    }),
    ...FEATURE_MODULES,
  ],
  controllers: [AppController],
})
export class AppModule {}
