import { ActionIcon, Badge, Button, Card, Group, Stack, Table, Tabs, Text, Title, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowBackUp, IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { useFilter } from '../../app/hooks';
import { PeriodFilter } from '../../components/filters/PeriodFilter';
import {
  useCreateReturnMutation,
  useGetExpensesQuery,
  useGetPurchasesQuery,
  useGetSalesQuery,
} from '../../services/operations/operationsApi';
import { date, EXPENSE_LABEL, MARKETPLACE_LABEL, money } from '../../utils/format';
import { AddPurchaseModal } from './AddPurchaseModal';
import { AddSaleModal } from './AddSaleModal';

const SOURCE_LABEL: Record<string, string> = { manual: 'manual', seed: 'test data', ozon_api: 'Ozon API', wb_api: 'WB API' };
const Source = ({ s }: { s: string }) => <Badge size="xs" variant="outline" color="gray">{SOURCE_LABEL[s] ?? s}</Badge>;

export function OperationsPage() {
  const filter = useFilter();
  const [modal, setModal] = useState<'sale' | 'purchase' | null>(null);
  const { data: sales = [] } = useGetSalesQuery(filter);
  const { data: purchases = [] } = useGetPurchasesQuery({ from: filter.from, to: filter.to });
  const { data: expenses = [] } = useGetExpensesQuery(filter);
  const [createReturn] = useCreateReturnMutation();

  const returnOne = async (saleId: string, saleDate: string) => {
    try {
      await createReturn({ saleId, date: saleDate, quantity: 1 }).unwrap();
      notifications.show({ color: 'green', message: '1 unit returned: back in stock, FIFO recalculated' });
    } catch {
      notifications.show({ color: 'red', message: 'Nothing left to return' });
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <Title order={2}>Operations</Title>
        <PeriodFilter />
      </Group>
      <Group>
        <Button leftSection={<IconPlus size={16} />} onClick={() => setModal('sale')}>Sale</Button>
        <Button leftSection={<IconPlus size={16} />} variant="default" onClick={() => setModal('purchase')}>Receipt</Button>
      </Group>

      <Card withBorder radius="md">
        <Tabs defaultValue="sales">
          <Tabs.List>
            <Tabs.Tab value="sales">Sales ({sales.length})</Tabs.Tab>
            <Tabs.Tab value="purchases">Receipts ({purchases.length})</Tabs.Tab>
            <Tabs.Tab value="expenses">Fees ({expenses.length})</Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="sales" pt="md">
            <Table striped highlightOnHover style={{ fontVariantNumeric: 'tabular-nums' }}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th><Table.Th>Marketplace</Table.Th><Table.Th>Product</Table.Th>
                  <Table.Th ta="right">Qty</Table.Th><Table.Th ta="right">Price</Table.Th><Table.Th ta="right">Amount</Table.Th>
                  <Table.Th>Returns</Table.Th><Table.Th>Source</Table.Th><Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {sales.map((s) => {
                  const returned = s.returns.reduce((t, r) => t + r.quantity, 0);
                  return (
                    <Table.Tr key={s.id}>
                      <Table.Td>{date(s.date)}</Table.Td>
                      <Table.Td>{MARKETPLACE_LABEL[s.marketplace]}</Table.Td>
                      <Table.Td>{s.product.name}</Table.Td>
                      <Table.Td ta="right">{s.quantity}</Table.Td>
                      <Table.Td ta="right">{money(s.unitPrice)}</Table.Td>
                      <Table.Td ta="right">{money(s.quantity * s.unitPrice)}</Table.Td>
                      <Table.Td>{returned ? <Badge color="orange" variant="light">−{returned}</Badge> : '—'}</Table.Td>
                      <Table.Td><Source s={s.source} />{s.externalId && <Text span size="xs" c="dimmed" ml={6}>{s.externalId}</Text>}</Table.Td>
                      <Table.Td>
                        <Tooltip label="Return 1 unit">
                          <ActionIcon variant="subtle" disabled={returned >= s.quantity} onClick={() => returnOne(s.id, s.date)}>
                            <IconArrowBackUp size={16} />
                          </ActionIcon>
                        </Tooltip>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Tabs.Panel>

          <Tabs.Panel value="purchases" pt="md">
            <Table striped highlightOnHover style={{ fontVariantNumeric: 'tabular-nums' }}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th><Table.Th>Product</Table.Th><Table.Th ta="right">Qty</Table.Th>
                  <Table.Th ta="right">Purchase price</Table.Th><Table.Th ta="right">Amount</Table.Th><Table.Th>Source</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {purchases.map((p) => (
                  <Table.Tr key={p.id}>
                    <Table.Td>{date(p.date)}</Table.Td>
                    <Table.Td>{p.product.name}</Table.Td>
                    <Table.Td ta="right">{p.quantity}</Table.Td>
                    <Table.Td ta="right">{money(p.unitCost)}</Table.Td>
                    <Table.Td ta="right">{money(p.quantity * p.unitCost)}</Table.Td>
                    <Table.Td><Source s={p.source} /></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Tabs.Panel>

          <Tabs.Panel value="expenses" pt="md">
            <Table striped highlightOnHover style={{ fontVariantNumeric: 'tabular-nums' }}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Date</Table.Th><Table.Th>Marketplace</Table.Th><Table.Th>Product</Table.Th>
                  <Table.Th>Type</Table.Th><Table.Th ta="right">Amount</Table.Th><Table.Th>Source</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {expenses.map((e) => (
                  <Table.Tr key={e.id}>
                    <Table.Td>{date(e.date)}</Table.Td>
                    <Table.Td>{MARKETPLACE_LABEL[e.marketplace]}</Table.Td>
                    <Table.Td>{e.product?.name ?? '—'}</Table.Td>
                    <Table.Td>{EXPENSE_LABEL[e.type]}</Table.Td>
                    <Table.Td ta="right">{money(e.amount)}</Table.Td>
                    <Table.Td><Source s={e.source} /></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Tabs.Panel>
        </Tabs>
      </Card>

      <AddSaleModal opened={modal === 'sale'} onClose={() => setModal(null)} />
      <AddPurchaseModal opened={modal === 'purchase'} onClose={() => setModal(null)} />
    </Stack>
  );
}
