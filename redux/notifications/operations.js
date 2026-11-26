import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api.js';
import { scopedRequest } from '../submissions/operations.js';

export const fetchNotifications = createAsyncThunk('notifications/list', (params, state) =>
  scopedRequest(state, (signal) => api.get('notifications', { params, signal })));
export const fetchNotificationCount = createAsyncThunk('notifications/count', (_, state) =>
  scopedRequest(state, (signal) => api.get('notifications', { params: { limit: 1 }, signal })));
export const readNotification = createAsyncThunk('notifications/read', (id, state) =>
  scopedRequest(state, (signal) => api.post(`notifications/${encodeURIComponent(id)}/read`, {}, { signal })));
export const readAllNotifications = createAsyncThunk('notifications/readAll', (_, state) =>
  scopedRequest(state, (signal) => api.post('notifications/read-all', {}, { signal })));
