import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { configureStore } from '@reduxjs/toolkit';
import { SUBMISSION_STATUSES, submissionActions, submissionPayload, submissionDefaults, validateSubmission } from './utils.js';
import { fetchSubmissions, fetchSubmission, saveSubmission, actOnSubmission } from './operations.js';
import { submissionsReducer, clearSubmission } from './slice.js';
import { notificationsReducer } from '../notifications/slice.js';
import { fetchNotifications, fetchNotificationCount, readNotification } from '../notifications/operations.js';
import { logOut } from '../users/operations.js';
import api from '../api.js';

const adapter = api.defaults.adapter;
afterEach(() => { api.defaults.adapter = adapter; });
test('only pending submissions can be reviewed or withdrawn; approved work is immutable', () => {
  assert.deepEqual(SUBMISSION_STATUSES, ['Draft', 'Pending', 'Approved', 'Rejected', 'Withdrawn']);
  for (const status of SUBMISSION_STATUSES) {
    assert.equal(submissionActions(status, 'Admin').review, status === 'Pending');
    assert.equal(submissionActions(status, 'Creator').withdraw, status === 'Pending');
    assert.equal(submissionActions(status, 'Creator').edit, status !== 'Approved');
    assert.equal(submissionActions(status, 'Creator').submit, ['Draft', 'Rejected', 'Withdrawn'].includes(status));
    assert.deepEqual(submissionActions(status, 'User'), { edit: false, submit: false, withdraw: false, review: false });
  }
});
test('multipart metadata preserves photo order and excludes artist-controlled author/popularity', () => {
  const first = { name: 'one.png' }, second = { name: 'two.png' };
  const { data, files } = submissionPayload({ name: ' Print ', description: ' Art ', price: '12.50', inStock: '3',
    author: 'someone-else', popular: 100, collectionName: 'collection', images: [
      { file: first }, { url: 'https://example.test/saved.png' }, { file: second },
    ] }, 7);
  assert.deepEqual(data, { name: 'Print', description: 'Art', price: 12.5, inStock: 3, collectionName: 'collection',
    images: [{ fileIndex: 0 }, { url: 'https://example.test/saved.png' }, { fileIndex: 1 }], version: 7 });
  assert.deepEqual(files, [first, second]);
});
test('incomplete drafts omit empty numeric fields instead of sending invalid numbers', () => {
  assert.deepEqual(submissionPayload({ name: '', price: '', inStock: '', images: [] }).data, { name: '', images: [] });
});
test('drafts may be incomplete, while submissions require complete product data', () => {
  const values = submissionDefaults();
  assert.deepEqual(validateSubmission(values, false), {});
  const errors = validateSubmission(values, true);
  assert.deepEqual(Object.keys(errors).sort(), ['collectionName', 'description', 'name', 'price']);
  const complete = { ...values, name: 'Print', description: 'Signed print', collectionName: 'collection', price: '12.50', images: [{ url: 'photo' }] };
  assert.deepEqual(validateSubmission(complete, true), {});
  assert.deepEqual(validateSubmission({ ...complete, images: [] }, true), {});
  assert.equal(typeof validateSubmission({ ...complete, price: '12.501' }, true).price, 'string');
  assert.equal(typeof validateSubmission({ ...complete, inStock: '1.5' }, false).inStock, 'string');
  assert.equal(typeof validateSubmission({ ...complete, price: '-1' }, false).price, 'string');
});
test('stale list and detail requests cannot replace the latest navigation', () => {
  let state = submissionsReducer(undefined, fetchSubmissions.pending('old', {}));
  state = submissionsReducer(state, fetchSubmissions.pending('new', {}));
  state = submissionsReducer(state, fetchSubmissions.fulfilled({ items: [{ _id: 'stale' }] }, 'old', {}));
  assert.deepEqual(state.items, []);
  state = submissionsReducer(state, fetchSubmission.pending('detail', 'one'));
  state = submissionsReducer(state, clearSubmission());
  state = submissionsReducer(state, fetchSubmission.fulfilled({ submission: { _id: 'one' } }, 'detail', 'one'));
  assert.equal(state.detail, null);
});
test('successful review updates local status even if the subsequent refresh fails', () => {
  let state = submissionsReducer(undefined, fetchSubmission.pending('request', 'one'));
  state = submissionsReducer(state, fetchSubmission.fulfilled({ submission: { _id: 'one', status: 'Pending', __v: 2 } }, 'request', 'one'));
  state = submissionsReducer(state, actOnSubmission.fulfilled({ product: { _id: 'product' } }, 'approve', { id: 'one', action: 'approve' }));
  assert.equal(state.detail.status, 'Approved');
  assert.equal(state.detail.approvedProduct, 'product');
  assert.equal(state.detail.__v, 3);
});
test('logout clears private data and invalidates outstanding requests', () => {
  let state = submissionsReducer(undefined, fetchSubmissions.pending('request', {}));
  state = submissionsReducer(state, logOut.pending('logout'));
  state = submissionsReducer(state, fetchSubmissions.fulfilled({ items: [{ _id: 'private' }] }, 'request', {}));
  assert.deepEqual(state.items, []);
});
test('a stale inbox/count response cannot undo a read acknowledgement', () => {
  let state = notificationsReducer(undefined, fetchNotifications.pending('list', {}));
  state = notificationsReducer(state, fetchNotifications.fulfilled({ items: [{ _id: 'one', readAt: null }], unreadCount: 1 }, 'list', {}));
  state = notificationsReducer(state, fetchNotifications.pending('stale', {}));
  state = notificationsReducer(state, fetchNotificationCount.pending('count'));
  state = notificationsReducer(state, readNotification.fulfilled({ notification: { _id: 'one', readAt: 'today' } }, 'read', 'one'));
  state = notificationsReducer(state, fetchNotifications.fulfilled({ items: [], unreadCount: 1 }, 'stale', {}));
  state = notificationsReducer(state, fetchNotificationCount.fulfilled({ unreadCount: 1 }, 'count'));
  assert.equal(state.unreadCount, 0);
  assert.equal(state.items[0].readAt, 'today');
});
const storeFor = () => configureStore({ reducer: { users: () => ({ user: { _id: 'artist' } }), submissions: submissionsReducer } });
test('saving sends versioned FormData and forwards conflict status to the interface', async () => {
  api.defaults.adapter = async (config) => {
    assert.equal(config.method, 'patch');
    assert.equal(config.url, 'products-submission/submissions/one');
    assert.equal(JSON.parse(config.data.get('data')).version, 4);
    throw { response: { status: 409, data: { message: 'Submission changed' } } };
  };
  const result = await storeFor().dispatch(saveSubmission({ id: 'one', version: 4, values: { name: 'Kept edits', images: [] } }));
  assert.equal(result.payload.status, 409);
  assert.equal(result.payload.message, 'Submission changed');
});
test('review requests send only the current version and required rejection reason', async () => {
  api.defaults.adapter = async (config) => {
    assert.deepEqual(JSON.parse(config.data), { version: 5, rejectionReason: 'Incorrect description' });
    assert.equal(config.url, 'products-submission/submissions/one/reject');
    return { data: { submission: { _id: 'one', status: 'Rejected' } }, status: 200, statusText: 'OK', headers: {}, config };
  };
  const result = await storeFor().dispatch(actOnSubmission({ id: 'one', version: 5, action: 'reject', rejectionReason: 'Incorrect description' }));
  assert.equal(result.payload.submission.status, 'Rejected');
});
