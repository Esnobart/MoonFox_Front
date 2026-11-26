import { createSlice } from '@reduxjs/toolkit';
import { signIn, logOut, refreshUser } from '../users/operations.js';
import { fetchSubmissions, fetchSubmission, saveSubmission, actOnSubmission } from './operations.js';

export const emptySubmissions = () => ({ items: [], total: 0, totalPages: 0, page: 1, detail: null,
  loading: false, detailLoading: false, error: null, detailError: null, listRequest: null, detailRequest: null });
const slice = createSlice({
  name: 'submissions', initialState: emptySubmissions(),
  reducers: { clearSubmission: (state) => { state.detail = null; state.detailError = null; state.detailRequest = null; state.detailLoading = false; } },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubmissions.pending, (state, action) => { state.loading = true; state.error = null; state.listRequest = action.meta.requestId; })
      .addCase(fetchSubmissions.fulfilled, (state, action) => {
        if (state.listRequest !== action.meta.requestId) return;
        Object.assign(state, action.payload, { loading: false, listRequest: null });
      })
      .addCase(fetchSubmissions.rejected, (state, action) => {
        if (state.listRequest !== action.meta.requestId) return;
        state.loading = false; state.listRequest = null;
        if (!action.meta.aborted) state.error = action.payload || { message: 'Could not load submissions.' };
      })
      .addCase(fetchSubmission.pending, (state, action) => {
        state.detailLoading = true; state.detailError = null; state.detailRequest = action.meta.requestId;
        if (state.detail?._id !== action.meta.arg) state.detail = null;
      })
      .addCase(fetchSubmission.fulfilled, (state, action) => {
        if (state.detailRequest !== action.meta.requestId) return;
        state.detail = action.payload.submission; state.detailLoading = false; state.detailRequest = null;
      })
      .addCase(fetchSubmission.rejected, (state, action) => {
        if (state.detailRequest !== action.meta.requestId) return;
        state.detailLoading = false; state.detailRequest = null;
        if (!action.meta.aborted) state.detailError = action.payload || { message: 'Could not load submission.' };
      })
      .addCase(saveSubmission.fulfilled, (state, action) => {
        if (state.detail?._id === action.payload.submission._id) state.detail = action.payload.submission;
        state.detailRequest = null; state.detailLoading = false;
        state.listRequest = null; state.loading = false;
      })
      .addCase(actOnSubmission.fulfilled, (state, action) => {
        if (state.detail?._id === action.meta.arg.id) {
          if (action.payload.submission) state.detail = action.payload.submission;
          else if (action.payload.product) {
            state.detail.status = 'Approved';
            state.detail.approvedProduct = action.payload.product._id;
            if (action.payload.product.collectionName) {
              state.detail.product = {
                ...state.detail.product,
                collectionName: action.payload.product.collectionName,
              };
              delete state.detail.product.newCollectionName;
            }
            state.detail.__v = (state.detail.__v ?? 0) + 1;
          }
        }
        state.detailRequest = null; state.detailLoading = false;
        state.listRequest = null; state.loading = false;
      })
      .addCase(logOut.pending, () => emptySubmissions())
      .addCase(logOut.fulfilled, () => emptySubmissions())
      .addCase(logOut.rejected, () => emptySubmissions())
      .addCase(signIn.pending, () => emptySubmissions())
      .addCase(refreshUser.rejected, () => emptySubmissions());
  },
});
export const { clearSubmission } = slice.actions;
export const submissionsReducer = slice.reducer;
