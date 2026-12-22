export const SUBMISSION_STATUSES = ['Draft', 'Pending', 'Approved', 'Rejected', 'Withdrawn'];
export const STATUS_LABELS = { Draft: 'Draft', Pending: 'Awaiting review', Approved: 'Approved', Rejected: 'Rejected', Withdrawn: 'Withdrawn' };
export const submissionActions = (status, role) => ({
  edit: role === 'Creator' && ['Draft', 'Pending', 'Rejected', 'Withdrawn'].includes(status),
  submit: role === 'Creator' && ['Draft', 'Rejected', 'Withdrawn'].includes(status),
  withdraw: role === 'Creator' && status === 'Pending',
  review: role === 'Admin' && status === 'Pending',
});
export const relationId = (value) => value?._id || value || '';
export const MAX_COLLECTION_NAME_LENGTH = 120;
export const normalizeCollectionName = (name) => name.trim().replace(/\s+/gu, ' ');
export const submissionDefaults = (submission) => {
  const product = submission?.product || {};
  return {
    name: product.name || '', description: product.description || '',
    price: product.price ?? '', discountPercent: product.discountPercent ?? 0, inStock: product.inStock ?? 0,
    collectionName: product.newCollectionName ? { newCollectionName: product.newCollectionName } : relationId(product.collectionName),
    type: product.type || 'Other', ageRestriction: product.ageRestriction || 'None',
    images: (product.images || []).map((url, index) => ({ id: `saved-${index}`, url })),
  };
};
export function submissionPayload(values, version) {
  const files = [];
  const data = {};
  for (const field of ['name', 'description', 'type', 'ageRestriction']) {
    if (values[field] !== undefined) data[field] = values[field].trim();
  }
  for (const field of ['price', 'discountPercent', 'inStock']) {
    if (values[field] !== '' && values[field] !== undefined) data[field] = Number(values[field]);
  }
  if (values.collectionName?.newCollectionName !== undefined) {
    data.newCollectionName = normalizeCollectionName(values.collectionName.newCollectionName);
  } else if (values.collectionName) data.collectionName = relationId(values.collectionName);
  else if (version !== undefined && Object.hasOwn(values, 'collectionName')) data.collectionName = null;
  data.images = (values.images || []).map((image) => image.file
    ? { fileIndex: files.push(image.file) - 1 } : { url: image.url });
  if (version !== undefined) data.version = version;
  return { data, files };
}
export function validateSubmission(values, complete) {
  const errors = {};
  if ((complete && !values.name.trim()) || values.name.length > 180) errors.name = 'Enter a name of 1–180 characters.';
  if ((complete && !values.description.trim()) || values.description.length > 10000) errors.description = 'Enter a description of 1–10,000 characters.';
  if (complete && !values.collectionName) errors.collectionName = 'Choose a collection or propose a new name.';
  if (values.collectionName?.newCollectionName !== undefined) {
    const name = normalizeCollectionName(values.collectionName.newCollectionName);
    if (!name || name.length > MAX_COLLECTION_NAME_LENGTH) errors.collectionName = 'Enter a collection name of 1-120 characters.';
  }
  const discount = Number(values.discountPercent ?? 0);
  if (!Number.isInteger(discount) || discount < 0 || discount > 99) errors.discountPercent = 'Use a whole number from 0 to 99.';
  const price = Number(values.price);
  if ((complete && values.price === '') || (values.price !== '' && (!Number.isFinite(price) || price < 0 || price > 10000000 || Math.abs(price * 100 - Math.round(price * 100)) > .000001))) errors.price = 'Enter a price from 0 to 10,000,000 with at most two decimal places.';
  const stock = Number(values.inStock);
  if ((complete && values.inStock === '') || (values.inStock !== '' && (!Number.isInteger(stock) || stock < 0 || stock > 1000000))) errors.inStock = 'Enter a whole number from 0 to 1,000,000.';
  return errors;
}
export const formatDate = (value) => value ? new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
export const submissionPath = (id) => `/submissions/${encodeURIComponent(id)}`;
