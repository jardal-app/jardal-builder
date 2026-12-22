import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { list__Module__ } from '../api';
import { setLoading } from '@/app/store/store.slice';

const createInitialPagination = () => ({
  page: 1,
  limit: 10,
  sort: {},
  search: {},
  total: 0,
  maxPage: 1
});

const initialState = {
  list: [],
  pagination: createInitialPagination(),
  status: 'idle',
  error: null,
  lastUpdated: null
};

const resolveParams = (current, overrides = {}) => {
  const limit = Number(
    overrides.limit ?? current.limit ?? initialState.pagination.limit ?? 10
  );
  const page = Number(
    overrides.page ?? current.page ?? initialState.pagination.page ?? 1
  );
  const sort = overrides.sort ?? current.sort ?? {};
  const search = overrides.search ?? current.search ?? {};

  return {
    limit: Number.isNaN(limit) || limit <= 0 ? 10 : limit,
    page: Number.isNaN(page) || page <= 0 ? 1 : page,
    sort,
    search
  };
};

export const fetch__Module__List = createAsyncThunk(
  '__module__/fetchList',
  async (
    { page, limit, sort, search, count = false, populate = [], select = [] } = {},
    thunkAPI
  ) => {
    const { getState, dispatch, rejectWithValue } = thunkAPI;
    const state = getState();
    const current = state?.__module__?.pagination ?? createInitialPagination();
    const params = resolveParams(current, { page, limit, sort, search });
    const shouldCount = Boolean(count);

    dispatch(setLoading(true));
    try {
      const { list, count: totalCount } = await list__Module__({
        page: params.page,
        limit: params.limit,
        search: params.search,
        sort: params.sort,
        populate,
        select,
        count: shouldCount
      });

      let total = state?.__module__?.pagination?.total ?? initialState.pagination.total;
      let maxPage = state?.__module__?.pagination?.maxPage ?? initialState.pagination.maxPage;
      let safePage = params.page;
      let data = Array.isArray(list) ? list : [];

      if (shouldCount && typeof totalCount === 'number') {
        total = totalCount;
        maxPage = Math.max(1, Math.ceil(totalCount / params.limit));
        if (safePage > maxPage) {
          safePage = maxPage;
          const refetch = await list__Module__({
            page: safePage,
            limit: params.limit,
            search: params.search,
            sort: params.sort,
            populate,
            select,
            count: false
          });
          data = Array.isArray(refetch.list) ? refetch.list : [];
        }
      }

      return {
        list: data,
        pagination: {
          ...params,
          page: safePage,
          total,
          maxPage
        }
      };
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || '__T_loadFailed__';
      return rejectWithValue(message);
    } finally {
      dispatch(setLoading(false));
    }
  }
);

const slice = createSlice({
  name: '__module__',
  initialState,
  reducers: {
    reset__Module__List() {
      return { ...initialState };
    },
    set__Module__ListState(state, action) {
      state.pagination = {
        ...state.pagination,
        ...action.payload
      };
    }
  },
  extraReducers: builder => {
    builder
      .addCase(fetch__Module__List.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        const params = resolveParams(state.pagination, action.meta.arg);
        state.pagination.page = params.page;
        state.pagination.limit = params.limit;
        state.pagination.sort = params.sort;
        state.pagination.search = params.search;
      })
      .addCase(fetch__Module__List.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.error = null;
        state.list = action.payload.list;
        state.pagination = {
          ...state.pagination,
          ...action.payload.pagination
        };
        state.lastUpdated = Date.now();
      })
      .addCase(fetch__Module__List.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || action.error?.message || '__T_unknownError__';
      });
  }
});

export const { reset__Module__List, set__Module__ListState } = slice.actions;
export default slice.reducer;

export const select__Module__State = state => state.__module__;
export const select__Module__List = state => state.__module__.list;
export const select__Module__ListState = state => state.__module__.pagination;
export const select__Module__ListStatus = state => state.__module__.status;
export const select__Module__ListError = state => state.__module__.error;
