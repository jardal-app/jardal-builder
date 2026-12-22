import { createSlice } from '@reduxjs/toolkit';
import Swal from 'sweetalert2';
import client from '@/api';
import i18n from '@/i18n';

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

const storeSlice = createSlice({
  name: 'store',
  initialState: { user: readStoredUser(), loading: false },
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
    },
    clearUser(state) {
      state.user = null;
    },
    setLoading(state, action) {
      state.loading = action.payload;
    }
  }
});

export const { setUser, clearUser, setLoading } = storeSlice.actions;
export default storeSlice.reducer;

export const login = user => dispatch => {
  localStorage.setItem('user', JSON.stringify(user));
  dispatch(setUser(user));
};

export const logout = () => dispatch => {
  localStorage.removeItem('user');
  client.get('/user/logout').catch(() => {});
  dispatch(clearUser());
};

export const updateProfile = data => (dispatch, getState) => {
  dispatch(login({ ...getState().store.user, ...data }));
};

export const showSuccess =
  ({ title, message, redirect, navigate }) =>
  () =>
    Swal.fire({
      title: title ?? i18n.t('Common.Success.Title'),
      text: message,
      icon: 'success',
      confirmButtonColor: 'green',
      confirmButtonText: i18n.t('Component.Common.Ok'),
      allowOutsideClick: false
    }).then(result => {
      if (result.isConfirmed && redirect && navigate) navigate(redirect);
    });

export const showErrors = errors => () =>
  Swal.fire({
    title: i18n.t('Common.Error'),
    // Messages may echo user input, so they are never rendered as HTML.
    text: (errors || []).join('\n'),
    icon: 'error',
    confirmButtonColor: 'red',
    confirmButtonText: i18n.t('Component.Common.Ok'),
    customClass: { htmlContainer: 'whitespace-pre-line' }
  });

export function hasPermissions(user, permissions = []) {
  if (!user) return false;
  if (user.is_admin) return true;
  return permissions.every(permission => user.all_permissions?.includes(permission));
}

export function hasMenuPermissions(user, permissions = []) {
  if (!user) return false;
  if (user.is_admin) return true;
  return permissions.flat().some(permission => user.all_permissions?.includes(permission));
}
