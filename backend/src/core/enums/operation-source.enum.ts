/** Where an operation came from: typed in by a person or pulled from a marketplace API. */
export enum OperationSource {
  MANUAL = 'manual',
  OZON_API = 'ozon_api',
  WB_API = 'wb_api',
  SEED = 'seed',
}
