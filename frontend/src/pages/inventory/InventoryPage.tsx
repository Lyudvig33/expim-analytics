import { Card, Group, Progress, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { useAppSelector } from '../../app/hooks';
import { PeriodFilter } from '../../components/filters/PeriodFilter';
import { KpiCard } from '../../components/kpi/KpiCard';
import { useGetStockQuery } from '../../services/operations/operationsApi';
import { date, money } from '../../utils/format';

export function InventoryPage() {
  const to = useAppSelector((s) => s.filter.to);
  const { data: stock = [] } = useGetStockQuery({ asOf: to ?? undefined });
  const total = stock.reduce((s, r) => s + r.value, 0);
  const units = stock.reduce((s, r) => s + r.quantity, 0);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2}>Inventory</Title>
          <Text c="dimmed" size="sm">At the end of the period{to ? `: ${date(to)}` : ''} · valued by FIFO (at the cost of the remaining lots)</Text>
        </div>
        <PeriodFilter withMarketplace={false} />
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <KpiCard label="Money in stock" value={money(total)} accent />
        <KpiCard label="Units in stock" value={`${units} units`} />
        <KpiCard label="Products in stock" value={String(stock.filter((s) => s.quantity > 0).length)} />
      </SimpleGrid>

      {stock.map((p) => (
        <Card key={p.productId} withBorder radius="md">
          <Group justify="space-between">
            <Text fw={600}>{p.name} <Text span c="dimmed" size="sm">{p.sku}</Text></Text>
            <Text fw={700}>{p.quantity} units · {money(p.value)}</Text>
          </Group>
          <Table mt="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Lot received</Table.Th><Table.Th ta="right">Received</Table.Th><Table.Th ta="right">Left</Table.Th>
                <Table.Th w="30%">Used</Table.Th><Table.Th ta="right">Unit cost</Table.Th><Table.Th ta="right">Value left</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {p.lots.map((l) => (
                <Table.Tr key={l.purchaseId} c={l.left === 0 ? 'dimmed' : undefined}>
                  <Table.Td>{date(l.date)}</Table.Td>
                  <Table.Td ta="right">{l.quantity}</Table.Td>
                  <Table.Td ta="right" fw={l.left ? 700 : 400}>{l.left}</Table.Td>
                  <Table.Td>
                    <Progress value={((l.quantity - l.left) / l.quantity) * 100} color="#257de0" aria-label="Used" />
                  </Table.Td>
                  <Table.Td ta="right">{money(l.unitCost)}</Table.Td>
                  <Table.Td ta="right">{money(l.value)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Card>
      ))}
    </Stack>
  );
}
