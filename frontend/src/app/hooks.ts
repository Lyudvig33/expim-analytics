import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './store';
import type { AnalyticsFilter } from '../services/analytics/entities';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** The global filter as API params. */
export const useFilter = (): AnalyticsFilter => {
  const { from, to, marketplace } = useAppSelector((s) => s.filter);
  return {
    from: from ?? undefined,
    to: to ?? undefined,
    marketplace: marketplace ?? undefined,
  };
};
