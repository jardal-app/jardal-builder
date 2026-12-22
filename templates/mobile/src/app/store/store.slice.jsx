import { createSlice } from '@reduxjs/toolkit';
import Swal from 'sweetalert2';
import client from '@/api';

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

const dialog = options => Swal.fire({ heightAuto: false, confirmButtonText: '__T_accept__', ...options });

export const showSuccess = ({ message }) => () => dialog({ text: message, icon: 'success' });

export const showErrors = errors => () => dialog({ title: '__T_error__', text: errors.join(' '), icon: 'error' });

export function hasPermissions(user, permissions = []) {
  if (!user) return false;
  if (user.is_admin) return true;
  return permissions.every(permission => user.all_permissions?.includes(permission));
}
