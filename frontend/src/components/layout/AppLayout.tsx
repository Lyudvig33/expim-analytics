import { AppShell, Badge, Group, NavLink, Stack, Text, Title } from '@mantine/core';
import { IconBuildingWarehouse, IconChartBar, IconPlugConnected, IconReceipt } from '@tabler/icons-react';
import { NavLink as RouterLink, Outlet, useLocation } from 'react-router-dom';

const NAV = [
  { to: '/', label: 'Overview', icon: IconChartBar },
  { to: '/operations', label: 'Operations', icon: IconReceipt },
  { to: '/inventory', label: 'Inventory', icon: IconBuildingWarehouse },
  { to: '/integrations', label: 'Integrations', icon: IconPlugConnected },
];

export function AppLayout() {
  const { pathname } = useLocation();
  return (
    <AppShell navbar={{ width: 220, breakpoint: 'sm' }} padding="lg">
      <AppShell.Navbar p="md">
        <Stack gap={4} mb="lg">
          <Group gap="xs">
            <Title order={4}>EXPIM</Title>
            <Badge size="xs" variant="light">prototype</Badge>
          </Group>
          <Text size="xs" c="dimmed">Management analytics</Text>
        </Stack>
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            component={RouterLink}
            to={n.to}
            label={n.label}
            leftSection={<n.icon size={18} stroke={1.6} />}
            active={n.to === '/' ? pathname === '/' : pathname.startsWith(n.to)}
          />
        ))}
      </AppShell.Navbar>
      <AppShell.Main bg="gray.0">
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
