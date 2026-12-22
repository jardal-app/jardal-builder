import { configureStore } from '@reduxjs/toolkit';
import storeReducer from './store.slice';
import { moduleReducers } from './modules.generated';

export const store = configureStore({
  reducer: {
    store: storeReducer,
    ...moduleReducers
  },
  devTools: import.meta.env.MODE !== 'production'
});

export default store;
