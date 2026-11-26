import { createSlice } from '@reduxjs/toolkit';
import { logOut, signIn, refreshUser } from '../users/operations.js';
import { fetchNotifications, fetchNotificationCount, readNotification, readAllNotifications } from './operations.js';
const initial = () => ({ items: [], total: 0, totalPages: 0, page: 1, unreadCount: 0, loading: false, error: null, requestId: null, countRequest: null });
const slice = createSlice({
  name: 'notifications', initialState: initial(),
  reducers: {},
  extraReducers: (builder) => builder
    .addCase(fetchNotificationCount.pending, (state, action) => { state.countRequest = action.meta.requestId; })
    .addCase(fetchNotificationCount.fulfilled, (state, action) => {
      if (state.countRequest !== action.meta.requestId) return;
      state.unreadCount = action.payload.unreadCount; state.countRequest = null;
    })
    .addCase(fetchNotifications.pending, (state, action) => { state.loading = true; state.error = null; state.requestId = action.meta.requestId; })
    .addCase(fetchNotifications.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      Object.assign(state, action.payload, { loading: false, requestId: null });
    })
    .addCase(fetchNotifications.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false; state.requestId = null;
      if (!action.meta.aborted) state.error = action.payload || { message: 'Could not load notifications.' };
    })
    .addCase(readNotification.fulfilled, (state, action) => {
      const index = state.items.findIndex((item) => item._id === action.payload.notification._id);
      if (index >= 0) {
        if (!state.items[index].readAt) state.unreadCount = Math.max(0, state.unreadCount - 1);
        state.items[index] = action.payload.notification;
      }
      state.requestId = null; state.countRequest = null; state.loading = false;
    })
    .addCase(readAllNotifications.fulfilled, (state) => {
      state.items.forEach((item) => { item.readAt ||= new Date().toISOString(); });
      state.unreadCount = 0; state.requestId = null; state.countRequest = null; state.loading = false;
    })
    .addCase(logOut.pending, () => initial())
    .addCase(logOut.fulfilled, () => initial())
    .addCase(logOut.rejected, () => initial())
    .addCase(signIn.pending, () => initial())
    .addCase(refreshUser.rejected, () => initial()),
});
export const notificationsReducer = slice.reducer;
