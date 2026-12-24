import { Card, Group, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: string;
  hint?: ReactNode;
  onClick?: () => void;
  accent?: boolean;
}

/** A headline number; clicking it opens the operations it is made of. */
export function KpiCard({ label, value, hint, onClick, accent }: Props) {
  const body = (
    <Card withBorder radius="md" padding="md" h="100%" style={accent ? { borderColor: '#257de0' } : undefined}>
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" c="dimmed">{label}</Text>
        {onClick && <IconChevronRight size={14} color="gray" />}
      </Group>
      <Text fz={26} fw={700} mt={4} style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</Text>
      {hint && <Text size="xs" c="dimmed" mt={4}>{hint}</Text>}
    </Card>
  );
  return onClick ? (
    <UnstyledButton onClick={onClick} h="100%" aria-label={`${label}: breakdown`}>{body}</UnstyledButton>
  ) : body;
}
