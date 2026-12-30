import { createSlice } from '@reduxjs/toolkit';

const DEFAULT_USER = 'Demo User';

function getInitialUser() {
  if (typeof window === 'undefined') return DEFAULT_USER;
  if (localStorage.getItem('nexthop_logged_out') === '1') return null;
  return localStorage.getItem('nexthop_user') || DEFAULT_USER;
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    user: getInitialUser(),
  },
  reducers: {
    logout(state) {
      localStorage.setItem('nexthop_logged_out', '1');
      state.user = null;
    },
    login(state) {
      localStorage.removeItem('nexthop_logged_out');
      const name = localStorage.getItem('nexthop_user') || DEFAULT_USER;
      localStorage.setItem('nexthop_user', name);
      state.user = name;
    },
  },
});

export const { logout, login } = uiSlice.actions;
export default uiSlice.reducer;