import { test } from 'node:test';
import assert from 'node:assert/strict';
import { submissionDefaults, submissionPayload, validateSubmission } from './utils.js';
import { configureStore } from '@reduxjs/toolkit';
import { saveSubmission, fetchSubmission, actOnSubmission } from './operations.js';
import { submissionsReducer } from './slice.js';
import api from '../api.js';

test('proposed collection names survive loading and serialization', () => {
  const values = submissionDefaults({ product: { newCollectionName: 'Moonlight Art' } });
  assert.deepEqual(values.collectionName, { newCollectionName: 'Moonlight Art' });
  const { data } = submissionPayload({ ...values, collectionName: { newCollectionName: '  Moonlight   Art  ' } });
  assert.equal(data.newCollectionName, 'Moonlight Art');
  assert.equal('collectionName' in data, false);
});

test('existing selections send only their ID and clearing an edit sends null', () => {
  const values = submissionDefaults({ product: { newCollectionName: 'New' } });
  const { data } = submissionPayload({ ...values, collectionName: '000000000000000000000005' }, 3);
  assert.equal(data.collectionName, '000000000000000000000005');
  assert.equal('newCollectionName' in data, false);
  assert.equal(submissionPayload({ ...values, collectionName: '' }, 3).data.collectionName, null);
});

test('proposed names use the backend length limits', () => {
  const values = { ...submissionDefaults(), name: 'Print', description: 'Signed print', price: 10,
    images: [{ url: 'https://example.test/photo.png' }], collectionName: { newCollectionName: 'Valid name' } };
  assert.deepEqual(validateSubmission(values, true), {});
  for (const name of [' ', 'x'.repeat(121)]) {
    assert.equal(typeof validateSubmission({ ...values, collectionName: { newCollectionName: name } }, true).collectionName, 'string');
  }
});

test('normalized names are validated at the limit and missing PATCH fields are preserved', () => {
  const name = 'x'.repeat(120);
  const values = { ...submissionDefaults(), collectionName: { newCollectionName: `  ${name}  ` } };
  assert.deepEqual(validateSubmission(values, false), {});
  assert.equal(submissionPayload(values, 2).data.newCollectionName, name);
  assert.equal('collectionName' in submissionPayload({ name: 'Updated title', images: [] }, 2).data, false);
  assert.equal(validateSubmission({ ...values, collectionName: '' }, true).collectionName, 'Choose a collection or propose a new name.');
});

test('saving a proposal sends one normalized choice inside versioned multipart data', async (t) => {
  const previousAdapter = api.defaults.adapter;
  t.after(() => { api.defaults.adapter = previousAdapter; });
  api.defaults.adapter = async (config) => {
    const data = JSON.parse(config.data.get('data'));
    assert.equal(config.url, 'products-submission/submissions/draft');
    assert.equal(data.newCollectionName, 'Moonlight Art');
    assert.equal(data.version, 3);
    assert.equal('collectionName' in data, false);
    return { data: { submission: { _id: 'draft', product: { newCollectionName: data.newCollectionName } } },
      status: 200, statusText: 'OK', headers: {}, config };
  };
  const store = configureStore({ reducer: {
    users: () => ({ user: { _id: 'artist' } }), submissions: submissionsReducer,
  } });
  const result = await store.dispatch(saveSubmission({ id: 'draft', version: 3,
    values: { ...submissionDefaults(), collectionName: { newCollectionName: ' Moonlight   Art ' } } }));
  assert.equal(result.payload.submission.product.newCollectionName, 'Moonlight Art');
});

test('approval replaces the proposal with the resolved collection before refreshing details', () => {
  let state = submissionsReducer(undefined, fetchSubmission.pending('request', 'submission'));
  state = submissionsReducer(state, fetchSubmission.fulfilled({ submission: {
    _id: 'submission', status: 'Pending', __v: 4, product: { newCollectionName: 'moonlight art' },
  } }, 'request', 'submission'));
  const collection = { _id: 'collection', name: 'Moonlight Art', coverImg: null };
  state = submissionsReducer(state, actOnSubmission.fulfilled({ product: { _id: 'published', collectionName: collection } },
    'approval', { id: 'submission', action: 'approve' }));
  assert.equal(state.detail.status, 'Approved');
  assert.deepEqual(state.detail.product.collectionName, collection);
  assert.equal('newCollectionName' in state.detail.product, false);
});
