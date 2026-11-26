import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api.js';
import { submissionPayload } from './utils.js';

export const apiError = (error) => ({ message: error.response?.data?.message || error.message || 'Request failed.', status: error.response?.status || 0 });
export const scopedRequest = async (thunkAPI, request) => {
  const userId = thunkAPI.getState().users.user._id;
  try {
    const response = await request(thunkAPI.signal);
    if (thunkAPI.getState().users.user._id !== userId) return thunkAPI.rejectWithValue({ status: 401, message: 'Account changed. Please try again.' });
    return response.data;
  } catch (error) { return thunkAPI.rejectWithValue(apiError(error)); }
};
const prefix = 'products-submission';
export const fetchSubmissions = createAsyncThunk('submissions/list', ({ admin = false, ...params }, apiState) =>
  scopedRequest(apiState, (signal) => api.get(`${prefix}/${admin ? 'submissions' : 'mine'}`, { params, signal })));
export const fetchSubmission = createAsyncThunk('submissions/detail', (id, apiState) =>
  scopedRequest(apiState, (signal) => api.get(`${prefix}/submissions/${encodeURIComponent(id)}`, { signal })));
export const fetchSubmissionCollections = createAsyncThunk('submissions/collections', (params, apiState) =>
  scopedRequest(apiState, (signal) => api.get(`${prefix}/collections`, { params, signal })));
export const saveSubmission = createAsyncThunk('submissions/save', ({ id, values, version, draft = false }, apiState) =>
  scopedRequest(apiState, (signal) => {
    const { data, files } = submissionPayload(values, id ? version : undefined);
    const body = new FormData();
    body.append('data', JSON.stringify(data));
    files.forEach((file) => body.append('newImages', file, file.name));
    return id ? api.patch(`${prefix}/submissions/${encodeURIComponent(id)}`, body, { signal })
      : api.post(`${prefix}/${draft ? 'drafts' : 'submit'}`, body, { signal });
  }));
export const actOnSubmission = createAsyncThunk('submissions/action', ({ id, action, version, rejectionReason }, apiState) =>
  scopedRequest(apiState, (signal) => api.post(`${prefix}/submissions/${encodeURIComponent(id)}/${action}`,
    { version, ...(action === 'reject' ? { rejectionReason } : {}) }, { signal })));
