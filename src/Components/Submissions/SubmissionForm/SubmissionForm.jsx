import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { fetchSubmission, saveSubmission, actOnSubmission } from '../../../../redux/submissions/operations.js';
import { submissionActions, submissionDefaults, validateSubmission } from '../../../../redux/submissions/utils.js';
import { PRODUCT_TYPES } from '../../../../redux/products/selectors.js';
import ImageUploadField from '../../ImageUploadField/ImageUploadField.jsx';
import { ensureProductImage } from '../../../utils/generateProductImage.js';
import CollectionSelect from '../CollectionSelect/CollectionSelect.jsx';
import css from '../../Workspace/Workspace.module.css';

export default function SubmissionForm({ submission, onSaved, onDirtyChange, onBusyChange }) {
  const dispatch = useDispatch();
  const version = useRef(submission?.__v ?? 0);
  const [conflict, setConflict] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const lock = useRef(false);
  const { control, register, getValues, setError, clearErrors, reset, formState: { errors, isDirty, dirtyFields } } = useForm({ defaultValues: submissionDefaults(submission) });
  const actions = submissionActions(submission?.status, 'Creator');
  const canSubmit = !submission || actions.submit;
  useEffect(() => {
    if (submission && !isDirty && !busy && !conflict) {
      version.current = submission.__v ?? 0;
      reset(submissionDefaults(submission));
    }
  }, [submission, isDirty, busy, conflict, reset]);
  useEffect(() => { onDirtyChange?.(isDirty); }, [isDirty, onDirtyChange]);
  useEffect(() => { onBusyChange?.(busy); }, [busy, onBusyChange]);
  // Subscribe to dirtyFields so conflict reloads can preserve the artist's edits.
  const hasEdits = Object.keys(dirtyFields).length > 0;
  useEffect(() => {
    const warn = (event) => { if (hasEdits || busy) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasEdits, busy]);

  const save = async (sendForReview) => {
    if (lock.current) return;
    const values = getValues();
    const complete = sendForReview || submission?.status === 'Pending';
    clearErrors();
    const validation = validateSubmission(values, complete);
    for (const [field, message] of Object.entries(validation)) setError(field, { type: 'validate', message });
    if (Object.keys(validation).length) return;
    lock.current = true; setBusy(true); setServerError('');
    try {
      const prepared = complete ? await ensureProductImage(values) : values;
      const result = await dispatch(saveSubmission({ id: submission?._id, values: prepared, version: version.current, draft: !sendForReview })).unwrap();
      let saved = result.submission;
      // Retain the saved draft if the separate transition fails; retrying saves
      // the same submission instead of accidentally creating a duplicate.
      version.current = saved.__v ?? 0;
      reset(submissionDefaults(saved));
      if (sendForReview && submission) {
        try { saved = (await dispatch(actOnSubmission({ id: saved._id, action: 'resubmit', version: saved.__v ?? 0 })).unwrap()).submission; }
        catch (error) { await onSaved?.(saved, { partial: true }); throw error; }
      }
      version.current = saved.__v ?? 0;
      toast.success(sendForReview ? 'Product sent for review.' : 'Changes saved.');
      await onSaved?.(saved);
    } catch (error) {
      setServerError(error.message || 'Could not save this submission.');
      if (error.status === 409) setConflict(true);
    } finally { lock.current = false; setBusy(false); }
  };
  const reload = async () => {
    setReloading(true);
    try {
      const { submission: latest } = await dispatch(fetchSubmission(submission._id)).unwrap();
      reset(submissionDefaults(latest), { keepDirtyValues: true });
      version.current = latest.__v ?? 0; setConflict(false); setServerError('');
      toast.info('Latest version loaded. Your unsaved edits have been kept.');
    } catch (error) { setServerError(error.message); }
    finally { setReloading(false); }
  };
  const field = (name, label, props = {}) => <label className={css.field}>
    {label}<input className={css.input} {...props} {...register(name)} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `submission-${name}-error` : undefined} />
    {errors[name] && <span id={`submission-${name}-error`} className={css.error} role="alert">{errors[name].message}</span>}
  </label>;
  return <form className={css.form} onSubmit={(event) => { event.preventDefault(); save(false); }} noValidate aria-busy={busy}>
    {conflict && <div className={css.notice} role="alert"><p>This submission changed. Load the latest version before saving again.</p><button type="button" className={css.button} disabled={reloading || busy} onClick={reload}>{reloading ? 'Loading…' : 'Load latest and keep my edits'}</button></div>}
    <fieldset className={css.fields} disabled={busy || reloading || (submission && !actions.edit)}>
      {field('name', 'Product name', { maxLength: 180 })}
      {field('discountPercent', 'Discount (%)', { type: 'number', min: 0, max: 99, step: 1, placeholder: '0' })}
      <label className={css.field}>Description<textarea className={css.textarea} rows={6} maxLength={10000} {...register('description')} aria-invalid={!!errors.description} />{errors.description && <span className={css.error} role="alert">{errors.description.message}</span>}</label>
      <div className={css.row}>{field('price', 'Price (€)', { type: 'number', min: 0, max: 10000000, step: '.01' })}{field('inStock', 'Stock', { type: 'number', min: 0, max: 1000000, step: 1 })}</div>
      <div className={css.row}>
        <label className={css.field}>Product type<select className={css.select} {...register('type')}>{PRODUCT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
        <label className={css.field}>Age restriction<select className={css.select} {...register('ageRestriction')}>{['None', '18+', '21+'].map((age) => <option key={age}>{age}</option>)}</select></label>
      </div>
      <Controller
        control={control}
        name="collectionName"
        render={({ field: collectionField, fieldState }) => (
          <CollectionSelect
            value={collectionField.value}
            onChange={collectionField.onChange}
            onBlur={collectionField.onBlur}
            inputRef={collectionField.ref}
            initialCollection={submission?.product?.collectionName}
            disabled={busy || reloading || Boolean(submission && !actions.edit)}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller control={control} name="images" render={({ field: imageField }) => <ImageUploadField images={imageField.value} onChange={(images) => { imageField.onChange(images); clearErrors('images'); }} />} />
      {errors.images && <p className={css.error} role="alert">{errors.images.message}</p>}
    </fieldset>
    <div className={css.formFooter}>
      {serverError ? <p className={css.error} role="alert">{serverError}</p> : <p className={css.muted}>Drafts are private. Submitted products appear in the catalog after approval.</p>}
      <div className={css.actions}><button type="submit" className={css.button} disabled={busy || reloading || conflict || (submission && !actions.edit)}>{busy ? 'Saving…' : submission ? 'Save changes' : 'Save draft'}</button>{canSubmit && <button type="button" className={css.primary} disabled={busy || reloading || conflict} onClick={() => save(true)}>Send for review</button>}</div>
    </div>
  </form>;
}
