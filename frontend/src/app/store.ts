import { configureStore } from '@reduxjs/toolkit';
import { api } from '../services/common/api';
import { periodSlice } from '../services/period/periodSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    [periodSlice.name]: periodSlice.reducer,
  },
  middleware: (gdm) => gdm().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
