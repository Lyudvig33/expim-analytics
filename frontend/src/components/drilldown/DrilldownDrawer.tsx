import { Alert, Badge, Card, Drawer, Group, Loader, Stack, Table, Text } from '@mantine/core';
import { useGetDrilldownQuery } from '../../services/analytics/analyticsApi';
import type { AnalyticsFilter, Metric } from '../../services/analytics/entities';
import { date, EXPENSE_LABEL, MARKETPLACE_LABEL, METRIC_LABEL, money, percent } from '../../utils/format';

export interface DrilldownTarget extends AnalyticsFilter {
  metric: Metric;
  title?: string;
}

/**
 * "Where does this number come from": the formula with totals, then every sale
 * with its FIFO lots and marketplace costs. The totals equal the dashboard figures.
 */
export function DrilldownDrawer({ target, onClose }: { target: DrilldownTarget | null; onClose: () => void }) {
  const { data, isFetching } = useGetDrilldownQuery(target ?? {}, { skip: !target });
  const metric = target?.metric ?? 'profit';

  return (
    <Drawer
      opened={!!target}
      onClose={onClose}
      position="right"
      size="xl"
      title={<Text fw={700}>{target?.title ?? METRIC_LABEL[metric]} — what it is made of</Text>}
    >
      {isFetching || !data ? (
        <Loader />
      ) : (
        <Stack>
          <Card withBorder bg="gray.0">
            <Text size="sm" c="dimmed">Formula</Text>
            <Text fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {money(data.totals.revenue)} revenue − {money(data.totals.cogs)} cost of goods −{' '}
              {money(data.totals.expenses)} fees = {money(data.totals.profit)} profit
            </Text>
            <Text size="sm" c="dimmed">Margin {percent(data.totals.margin)} · {data.totals.units} units sold</Text>
          </Card>

          {data.sales.length === 0 && <Alert color="gray">No sales in the selected period.</Alert>}

          {data.sales.map((s) => (
            <Card key={s.saleId} withBorder padding="sm">
              <Group justify="space-between">
                <Group gap="xs">
                  <Text fw={600}>{date(s.date)}</Text>
                  <Badge variant="light" color={s.marketplace === 'ozon' ? 'blue' : 'orange'}>{MARKETPLACE_LABEL[s.marketplace]}</Badge>
                  <Text>{s.productName}</Text>
                </Group>
                <Text fw={700} c={s.profit < 0 ? 'red.7' : undefined}>profit {money(s.profit)}</Text>
              </Group>
              <Table mt="xs" withRowBorders={false} verticalSpacing={2} fz="sm">
                <Table.Tbody>
                  <Table.Tr bg={metric === 'revenue' ? 'blue.0' : undefined}>
                    <Table.Td>Revenue</Table.Td>
                    <Table.Td c="dimmed">
                      {s.quantity - s.returned} × {money(s.unitPrice)}
                      {s.returned > 0 && ` (sold ${s.quantity}, returned ${s.returned})`}
                    </Table.Td>
                    <Table.Td ta="right">{money(s.revenue)}</Table.Td>
                  </Table.Tr>
                  {s.lots.map((l) => (
                    <Table.Tr key={l.purchaseId} bg={metric === 'cogs' ? 'blue.0' : undefined}>
                      <Table.Td>− Cost of goods</Table.Td>
                      <Table.Td c="dimmed">FIFO: lot of {date(l.purchaseDate)}, {l.quantity} × {money(l.unitCost)}</Table.Td>
                      <Table.Td ta="right">{money(l.total)}</Table.Td>
                    </Table.Tr>
                  ))}
                  {s.lots.length === 0 && s.quantity - s.returned > 0 && (
                    <Table.Tr>
                      <Table.Td colSpan={3}><Text size="sm" c="orange.8">No stock lot to take from — cost unknown</Text></Table.Td>
                    </Table.Tr>
                  )}
                  {s.costs.map((c) => (
                    <Table.Tr key={c.id} bg={metric === 'expenses' ? 'blue.0' : undefined}>
                      <Table.Td>− {EXPENSE_LABEL[c.type]}</Table.Td>
                      <Table.Td c="dimmed">marketplace fee</Table.Td>
                      <Table.Td ta="right">{money(c.amount)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Card>
          ))}

          {data.otherExpenses.length > 0 && (
            <Card withBorder padding="sm">
              <Text fw={600} mb="xs">Fees not tied to sales of the period</Text>
              <Table fz="sm">
                <Table.Tbody>
                  {data.otherExpenses.map((e) => (
                    <Table.Tr key={e.id}>
                      <Table.Td>{date(e.date)}</Table.Td>
                      <Table.Td>{MARKETPLACE_LABEL[e.marketplace]}</Table.Td>
                      <Table.Td>{e.productName ?? '—'}</Table.Td>
                      <Table.Td>{EXPENSE_LABEL[e.type]}</Table.Td>
                      <Table.Td ta="right">{money(e.amount)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Card>
          )}
        </Stack>
      )}
    </Drawer>
  );
}
