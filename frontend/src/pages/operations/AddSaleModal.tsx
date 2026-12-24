import { Button, Group, Modal, NumberInput, SegmentedControl, Select, Stack, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import type { Marketplace } from '../../services/analytics/entities';
import { useCreateSaleMutation, useGetProductsQuery } from '../../services/operations/operationsApi';

const kop = (v: number) => Math.round((v || 0) * 100);

export function AddSaleModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { data: products = [] } = useGetProductsQuery();
  const [create, { isLoading }] = useCreateSaleMutation();
  const form = useForm({
    initialValues: {
      date: '2026-12-08',
      marketplace: 'ozon' as Marketplace,
      productId: '',
      quantity: 1,
      unitPrice: 0,
      commission: 0,
      logistics: 0,
      advertising: 0,
    },
    validate: {
      productId: (v) => (v ? null : 'Choose a product'),
      quantity: (v) => (v > 0 ? null : 'Must be above 0'),
      unitPrice: (v) => (v > 0 ? null : 'Must be above 0'),
    },
  });

  const submit = form.onSubmit(async (v) => {
    try {
      await create({
        date: v.date,
        marketplace: v.marketplace,
        productId: v.productId,
        quantity: v.quantity,
        unitPrice: kop(v.unitPrice),
        commission: kop(v.commission),
        logistics: kop(v.logistics),
        advertising: kop(v.advertising),
      }).unwrap();
      notifications.show({ color: 'green', message: 'Sale added, figures recalculated' });
      form.reset();
      onClose();
    } catch {
      notifications.show({ color: 'red', message: 'Could not save the sale' });
    }
  });

  return (
    <Modal opened={opened} onClose={onClose} title="New sale" size="lg">
      <form onSubmit={submit}>
        <Stack>
          <Group grow>
            <DateInput label="Date" valueFormat="MMM D, YYYY" {...form.getInputProps('date')} />
            <Stack gap={4}>
              <Text size="sm" fw={500}>Marketplace</Text>
              <SegmentedControl data={[{ value: 'ozon', label: 'Ozon' }, { value: 'wb', label: 'WB' }]} {...form.getInputProps('marketplace')} />
            </Stack>
          </Group>
          <Select label="Product" data={products.map((p) => ({ value: p.id, label: p.name }))} {...form.getInputProps('productId')} />
          <Group grow>
            <NumberInput label="Quantity, units" min={1} {...form.getInputProps('quantity')} />
            <NumberInput label="Price per unit, ₽" min={0} decimalScale={2} thousandSeparator=" " {...form.getInputProps('unitPrice')} />
          </Group>
          <Text size="sm" c="dimmed">Marketplace fees for this sale</Text>
          <Group grow>
            <NumberInput label="Commission, ₽" min={0} decimalScale={2} {...form.getInputProps('commission')} />
            <NumberInput label="Logistics, ₽" min={0} decimalScale={2} {...form.getInputProps('logistics')} />
            <NumberInput label="Advertising, ₽" min={0} decimalScale={2} {...form.getInputProps('advertising')} />
          </Group>
          <Button type="submit" loading={isLoading}>Add and recalculate</Button>
        </Stack>
      </form>
    </Modal>
  );
}
