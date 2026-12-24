import { Button, Modal, NumberInput, Select, Stack } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useCreatePurchaseMutation, useGetProductsQuery } from '../../services/operations/operationsApi';
import { money } from '../../utils/format';

export function AddPurchaseModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { data: products = [] } = useGetProductsQuery();
  const [create, { isLoading }] = useCreatePurchaseMutation();
  const form = useForm({
    initialValues: { date: '2026-12-08', productId: '', quantity: 1, unitCost: 0 },
    validate: {
      productId: (v) => (v ? null : 'Choose a product'),
      quantity: (v) => (v > 0 ? null : 'Must be above 0'),
      unitCost: (v) => (v > 0 ? null : 'Must be above 0'),
    },
  });

  const submit = form.onSubmit(async (v) => {
    try {
      await create({ ...v, unitCost: Math.round(v.unitCost * 100) }).unwrap();
      notifications.show({
        color: 'green',
        message: `Receipt of ${v.quantity} × ${money(v.unitCost * 100)} added, FIFO recalculated`,
      });
      form.reset();
      onClose();
    } catch {
      notifications.show({ color: 'red', message: 'Could not save the receipt' });
    }
  });

  return (
    <Modal opened={opened} onClose={onClose} title="New receipt">
      <form onSubmit={submit}>
        <Stack>
          <DateInput label="Date" valueFormat="MMM D, YYYY" {...form.getInputProps('date')} />
          <Select label="Product" data={products.map((p) => ({ value: p.id, label: p.name }))} {...form.getInputProps('productId')} />
          <NumberInput label="Quantity, units" min={1} {...form.getInputProps('quantity')} />
          <NumberInput label="Purchase price per unit, ₽" min={0} decimalScale={2} thousandSeparator=" " {...form.getInputProps('unitCost')} />
          <Button type="submit" loading={isLoading}>Add and recalculate</Button>
        </Stack>
      </form>
    </Modal>
  );
}
