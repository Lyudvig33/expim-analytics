import { Alert, Badge, Button, Card, Group, Stack, Table, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconRefresh, IconRestore } from '@tabler/icons-react';
import type { Marketplace } from '../../services/analytics/entities';
import {
  useGetImportBatchesQuery,
  useResetDemoMutation,
  useSyncMarketplaceMutation,
} from '../../services/operations/operationsApi';
import { date, MARKETPLACE_LABEL } from '../../utils/format';

const STATUS_COLOR = { success: 'green', failed: 'red', running: 'blue' } as const;

export function IntegrationsPage() {
  const { data: batches = [] } = useGetImportBatchesQuery();
  const [sync, { isLoading }] = useSyncMarketplaceMutation();
  const [reset, { isLoading: resetting }] = useResetDemoMutation();

  const run = async (marketplace: Marketplace) => {
    const r = await sync({ marketplace, from: '2026-12-01', to: '2026-12-31' }).unwrap();
    notifications.show({
      color: 'blue',
      title: `${MARKETPLACE_LABEL[marketplace]}: ${r.received} received`,
      message: `${r.inserted} new, ${r.updated} changed, ${r.unchanged} unchanged${r.unmapped.length ? `, unmapped: ${r.unmapped.join(', ')}` : ''}`,
    });
  };

  return (
    <Stack gap="lg">
      <Title order={2}>Integrations</Title>
      <Alert color="blue" variant="light">
        Ozon and Wildberries API responses are mocked (backend/src/core/modules/integrations/mocks). Import is idempotent:
        operations are matched by their external id, so loading again never duplicates anything. The WB mock holds a
        back-dated logistics correction for the Dec 6 sale and its return — after the sync, past days are recalculated.
      </Alert>
      <Group>
        <Button leftSection={<IconRefresh size={16} />} loading={isLoading} onClick={() => run('ozon')}>Sync Ozon</Button>
        <Button leftSection={<IconRefresh size={16} />} loading={isLoading} color="orange" onClick={() => run('wb')}>Sync WB</Button>
        <Button
          leftSection={<IconRestore size={16} />}
          variant="default"
          loading={resetting}
          onClick={async () => {
            await reset().unwrap();
            notifications.show({ message: 'Assignment test data reloaded' });
          }}
        >
          Reset to assignment data
        </Button>
      </Group>
      <Card withBorder radius="md">
        <Text fw={600} mb="sm">Import log</Text>
        {batches.length === 0 ? (
          <Text c="dimmed" size="sm">No imports yet.</Text>
        ) : (
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>When</Table.Th><Table.Th>Marketplace</Table.Th><Table.Th>Period</Table.Th><Table.Th>Status</Table.Th>
                <Table.Th ta="right">Received</Table.Th><Table.Th ta="right">New</Table.Th><Table.Th ta="right">Changed</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {batches.map((b) => (
                <Table.Tr key={b.id}>
                  <Table.Td>{new Date(b.createdAt + (b.createdAt.endsWith('Z') ? '' : 'Z')).toLocaleString('en-US')}</Table.Td>
                  <Table.Td>{MARKETPLACE_LABEL[b.marketplace]}</Table.Td>
                  <Table.Td>{date(b.periodFrom)} – {date(b.periodTo)}</Table.Td>
                  <Table.Td><Badge color={STATUS_COLOR[b.status]} variant="light">{b.status}</Badge></Table.Td>
                  <Table.Td ta="right">{b.receivedCount}</Table.Td>
                  <Table.Td ta="right">{b.insertedCount}</Table.Td>
                  <Table.Td ta="right">{b.updatedCount}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </Stack>
  );
}
