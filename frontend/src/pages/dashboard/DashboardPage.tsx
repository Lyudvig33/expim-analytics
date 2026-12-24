import { Alert, Badge, Card, Group, Progress, SimpleGrid, Stack, Table, Text, Title, Tooltip } from '@mantine/core';
import { BarChart } from '@mantine/charts';
import { IconAlertTriangle } from '@tabler/icons-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFilter } from '../../app/hooks';
import { PeriodFilter } from '../../components/filters/PeriodFilter';
import { KpiCard } from '../../components/kpi/KpiCard';
import { DrilldownDrawer, DrilldownTarget } from '../../components/drilldown/DrilldownDrawer';
import {
  useGetByMarketplaceQuery,
  useGetByProductQuery,
  useGetExpensesBreakdownQuery,
  useGetPnlQuery,
  useGetSummaryQuery,
} from '../../services/analytics/analyticsApi';
import type { ExpenseType } from '../../services/analytics/entities';
import {
  date,
  EXPENSE_LABEL,
  MARKETPLACE_COLOR,
  MARKETPLACE_LABEL,
  money,
  percent,
  SERIES_COLOR,
} from '../../utils/format';

const rub = (k: number) => Math.round(k) / 100;
const chartMoney = (v: number) => `${v.toLocaleString('en-US')} ₽`;

export function DashboardPage() {
  const filter = useFilter();
  const navigate = useNavigate();
  const [drill, setDrill] = useState<DrilldownTarget | null>(null);

  const { data: summary } = useGetSummaryQuery(filter);
  const { data: byProduct = [] } = useGetByProductQuery(filter);
  const { data: byMarketplace = [] } = useGetByMarketplaceQuery(filter);
  const { data: expenses = [] } = useGetExpensesBreakdownQuery(filter);
  const { data: pnl = [] } = useGetPnlQuery(filter);

  const open = (t: DrilldownTarget) => setDrill({ ...filter, ...t });

  // Expenses by type, one stacked segment per marketplace.
  const types = [...new Set(expenses.map((e) => e.type))] as ExpenseType[];
  const expenseChart = types
    .map((type) => ({
      type: EXPENSE_LABEL[type],
      Ozon: rub(expenses.filter((e) => e.type === type && e.marketplace === 'ozon').reduce((s, e) => s + e.amount, 0)),
      Wildberries: rub(expenses.filter((e) => e.type === type && e.marketplace === 'wb').reduce((s, e) => s + e.amount, 0)),
    }))
    .sort((a, b) => b.Ozon + b.Wildberries - (a.Ozon + a.Wildberries));
  const expenseSeries = (['ozon', 'wb'] as const)
    .filter((m) => expenses.some((e) => e.marketplace === m))
    .map((m) => ({ name: MARKETPLACE_LABEL[m], color: MARKETPLACE_COLOR[m] }));

  const s = summary;
  const expenseShare = s && s.revenue ? Math.round((s.expenses / s.revenue) * 1000) / 10 : 0;

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2}>Overview</Title>
          <Text c="dimmed" size="sm">Click any figure to see the operations it is made of</Text>
        </div>
        <PeriodFilter />
      </Group>

      {s && s.warnings.length > 0 && (
        <Alert color="orange" icon={<IconAlertTriangle />} title="Not enough receipts to compute the cost of goods">
          {s.warnings.map((w) => (
            <div key={w.saleId}>
              {date(w.date)} · {MARKETPLACE_LABEL[w.marketplace]} · {w.productName}: {w.uncovered} unit(s) with no stock lot —
              profit on them is overstated until a receipt is entered.
            </div>
          ))}
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2, md: 5 }}>
        <KpiCard
          label="Profit"
          value={s ? money(s.profit) : '…'}
          hint={s && `margin ${percent(s.margin)}`}
          accent
          onClick={() => open({ metric: 'profit' })}
        />
        <KpiCard
          label="Revenue"
          value={s ? money(s.revenue) : '…'}
          hint={s && `${s.units} units sold`}
          onClick={() => open({ metric: 'revenue' })}
        />
        <KpiCard
          label="Cost of goods (FIFO)"
          value={s ? money(s.cogs) : '…'}
          hint="at the purchase cost of the lots"
          onClick={() => open({ metric: 'cogs' })}
        />
        <KpiCard
          label="Marketplace fees"
          value={s ? money(s.expenses) : '…'}
          hint={s && `${percent(expenseShare)} of revenue`}
          onClick={() => open({ metric: 'expenses' })}
        />
        <KpiCard
          label="Money in stock"
          value={s ? money(s.inventory.value) : '…'}
          hint={s && `${s.inventory.quantity} units at period end`}
          onClick={() => navigate('/inventory')}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <Card withBorder radius="md">
          <Text fw={600}>Which products make money</Text>
          <Text size="xs" c="dimmed" mb="md">Profit after cost of goods and marketplace fees, ₽</Text>
          <BarChart
            h={240}
            data={byProduct.map((p) => ({ product: p.productName, Profit: rub(p.profit) }))}
            dataKey="product"
            series={[{ name: 'Profit', color: SERIES_COLOR }]}
            valueFormatter={chartMoney}
            withBarValueLabel
            barProps={{ radius: [4, 4, 0, 0] }}
            maxBarWidth={56}
            gridAxis="y"
          />
        </Card>
        <Card withBorder radius="md">
          <Text fw={600}>Where the fees are highest</Text>
          <Text size="xs" c="dimmed" mb="md">Fees by type and marketplace, ₽</Text>
          <BarChart
            h={240}
            data={expenseChart}
            dataKey="type"
            type="stacked"
            series={expenseSeries}
            valueFormatter={chartMoney}
            withLegend
            legendProps={{ verticalAlign: 'top', height: 30 }}
            maxBarWidth={56}
            gridAxis="y"
          />
        </Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        {byMarketplace.map((m) => (
          <Card key={m.marketplace} withBorder radius="md">
            <Group justify="space-between">
              <Group gap="xs">
                <span style={{ width: 10, height: 10, borderRadius: 2, background: MARKETPLACE_COLOR[m.marketplace] }} />
                <Text fw={600}>{MARKETPLACE_LABEL[m.marketplace]}</Text>
              </Group>
              <Text
                fw={700}
                style={{ cursor: 'pointer' }}
                onClick={() => open({ metric: 'profit', marketplace: m.marketplace, title: `${MARKETPLACE_LABEL[m.marketplace]} profit` })}
              >
                {money(m.profit)} · {percent(m.margin)}
              </Text>
            </Group>
            <Text size="xs" c="dimmed" mt="xs">Where revenue of {money(m.revenue)} goes</Text>
            <Tooltip.Group>
              <Progress.Root size={18} mt={4}>
                {[
                  { label: 'Cost of goods', v: m.cogs, c: 'gray.6' },
                  { label: 'Fees', v: m.expenses, c: 'gray.4' },
                  { label: 'Profit', v: Math.max(m.profit, 0), c: MARKETPLACE_COLOR[m.marketplace] },
                ].map((p) => (
                  <Tooltip key={p.label} label={`${p.label}: ${money(p.v)}`}>
                    <Progress.Section value={m.revenue ? (p.v / m.revenue) * 100 : 0} color={p.c}>
                      <Progress.Label>{p.label}</Progress.Label>
                    </Progress.Section>
                  </Tooltip>
                ))}
              </Progress.Root>
            </Tooltip.Group>
          </Card>
        ))}
      </SimpleGrid>

      <Card withBorder radius="md">
        <Text fw={600} mb="sm">Profit by product and marketplace</Text>
        <Table highlightOnHover striped style={{ fontVariantNumeric: 'tabular-nums' }}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Product</Table.Th>
              <Table.Th>Marketplace</Table.Th>
              <Table.Th ta="right">Units</Table.Th>
              <Table.Th ta="right">Revenue</Table.Th>
              <Table.Th ta="right">Cost of goods</Table.Th>
              <Table.Th ta="right">Fees</Table.Th>
              <Table.Th ta="right">Profit</Table.Th>
              <Table.Th ta="right">Margin</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {[...pnl].sort((a, b) => b.profit - a.profit).map((r) => (
              <Table.Tr
                key={`${r.productId}-${r.marketplace}`}
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  open({
                    metric: 'profit',
                    productId: r.productId ?? undefined,
                    marketplace: r.marketplace,
                    title: `${r.productName} · ${MARKETPLACE_LABEL[r.marketplace]}`,
                  })
                }
              >
                <Table.Td>{r.productName ?? 'No product'}</Table.Td>
                <Table.Td><Badge variant="light" color={r.marketplace === 'ozon' ? 'blue' : 'orange'}>{MARKETPLACE_LABEL[r.marketplace]}</Badge></Table.Td>
                <Table.Td ta="right">{r.units}</Table.Td>
                <Table.Td ta="right">{money(r.revenue)}</Table.Td>
                <Table.Td ta="right">{money(r.cogs)}</Table.Td>
                <Table.Td ta="right">{money(r.expenses)}</Table.Td>
                <Table.Td ta="right" fw={700} c={r.profit < 0 ? 'red.7' : undefined}>{money(r.profit)}</Table.Td>
                <Table.Td ta="right">{percent(r.margin)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
          {s && (
            <Table.Tfoot>
              <Table.Tr fw={700}>
                <Table.Td colSpan={2}>Total</Table.Td>
                <Table.Td ta="right">{s.units}</Table.Td>
                <Table.Td ta="right">{money(s.revenue)}</Table.Td>
                <Table.Td ta="right">{money(s.cogs)}</Table.Td>
                <Table.Td ta="right">{money(s.expenses)}</Table.Td>
                <Table.Td ta="right">{money(s.profit)}</Table.Td>
                <Table.Td ta="right">{percent(s.margin)}</Table.Td>
              </Table.Tr>
            </Table.Tfoot>
          )}
        </Table>
      </Card>

      <DrilldownDrawer target={drill} onClose={() => setDrill(null)} />
    </Stack>
  );
}
