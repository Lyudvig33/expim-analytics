import { Button, Group, SegmentedControl } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { periodActions } from '../../services/period/periodSlice';
import type { Marketplace } from '../../services/analytics/entities';

const PRESETS = [
  { label: 'December 2026', from: '2026-12-01', to: '2026-12-31' },
  { label: 'Dec 1–7', from: '2026-12-01', to: '2026-12-07' },
  { label: 'All time', from: null, to: null },
];

/** One row of filters above the content; drives every widget on the page. */
export function PeriodFilter({ withMarketplace = true }: { withMarketplace?: boolean }) {
  const dispatch = useAppDispatch();
  const { from, to, marketplace } = useAppSelector((s) => s.filter);

  return (
    <Group gap="sm" wrap="wrap">
      <DatePickerInput
        type="range"
        valueFormat="MMM D, YYYY"
        placeholder="All time"
        leftSection={<IconCalendar size={16} />}
        value={[from, to]}
        onChange={([f, t]) => {
          if ((f && t) || (!f && !t)) dispatch(periodActions.setPeriod({ from: f, to: t }));
        }}
        clearable
        w={250}
      />
      {PRESETS.map((p) => (
        <Button
          key={p.label}
          size="xs"
          variant={from === p.from && to === p.to ? 'filled' : 'default'}
          onClick={() => dispatch(periodActions.setPeriod({ from: p.from, to: p.to }))}
        >
          {p.label}
        </Button>
      ))}
      {withMarketplace && (
        <SegmentedControl
          size="xs"
          value={marketplace ?? 'all'}
          onChange={(v) => dispatch(periodActions.setMarketplace(v === 'all' ? null : (v as Marketplace)))}
          data={[
            { value: 'all', label: 'All marketplaces' },
            { value: 'ozon', label: 'Ozon' },
            { value: 'wb', label: 'WB' },
          ]}
        />
      )}
    </Group>
  );
}
