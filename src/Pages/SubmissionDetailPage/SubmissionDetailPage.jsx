import { ProductPrice } from "../../Components/Product/ProductDisplay.jsx";
import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import WorkspaceAccess from '../../Components/Workspace/WorkspaceAccess.jsx';
import SubmissionForm from '../../Components/Submissions/SubmissionForm/SubmissionForm.jsx';
import { fetchSubmission, actOnSubmission } from '../../../redux/submissions/operations.js';
import { clearSubmission } from '../../../redux/submissions/slice.js';
import { submissionActions, STATUS_LABELS, formatDate, relationId } from '../../../redux/submissions/utils.js';
import { userData } from '../../../redux/users/selectors.js';
import css from '../../Components/Workspace/Workspace.module.css';

function Content() {
  const dispatch = useDispatch();
  const { submissionId } = useParams();
  const user = useSelector(userData);
  const { detail, detailLoading, detailError } = useSelector((state) => state.submissions);
  const submission = detail?._id === submissionId ? detail : null;
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [error, setError] = useState(null);
  const [refreshError, setRefreshError] = useState('');
  const lock = useRef(false);
  const actions = submissionActions(submission?.status, user.role);
  const admin = user.role === 'Admin';
  useEffect(() => {
    const request = dispatch(fetchSubmission(submissionId));
    return () => { request.abort(); dispatch(clearSubmission()); };
  }, [dispatch, submissionId, retry]);
  const reload = async () => {
    setRefreshError('');
    try { await dispatch(fetchSubmission(submissionId)).unwrap(); }
    catch (err) { setRefreshError(err.message || 'Could not refresh submission.'); }
  };
  const act = async (action) => {
    if (lock.current) return;
    if (action === 'reject' && !reason.trim()) { setError({ message: 'Enter a reason for rejection.' }); return; }
    lock.current = true; setBusy(true); setError(null);
    try {
      await dispatch(actOnSubmission({ id: submissionId, action, version: submission.__v ?? 0, rejectionReason: reason.trim() })).unwrap();
      setConfirmAction(null); setReason('');
      toast.success(action === 'approve' ? 'Product approved and published.' : action === 'reject' ? 'Submission rejected.' : 'Submission withdrawn.');
      await reload();
    } catch (err) { setError(err); }
    finally { lock.current = false; setBusy(false); }
  };
  if (!submission) return <section className={css.page}><Link className={css.backLink} to={admin ? '/admin/submissions' : '/submissions'}>Back to submissions</Link><div className={css.empty} role={detailError ? 'alert' : 'status'}><h1>{detailError ? 'Submission unavailable' : 'Loading submission…'}</h1>{detailError && <><p>{detailError.message}</p><button className={css.button} onClick={() => setRetry((value) => value + 1)}>Try again</button></>}</div></section>;
  const product = submission.product || {};
  return <section className={css.page}>
    <Helmet><title>{`MoonFox | ${product.name || 'Untitled product'}`}</title></Helmet>
    <Link className={css.backLink} to={admin ? '/admin/submissions' : '/submissions'}>Back to {admin ? 'review queue' : 'my submissions'}</Link>
    <header className={css.header}><div><p className={css.eyebrow}>{admin ? 'Admin workspace' : 'Artist workspace'}</p><h1>{product.name || 'Untitled product'}</h1><p className={css.meta}><span className={css.status} data-status={submission.status}>{STATUS_LABELS[submission.status]}</span><span>Updated {formatDate(submission.updatedAt)}</span></p></div>{submission.approvedProduct && <Link className={css.primary} to={`/products/${encodeURIComponent(relationId(submission.approvedProduct))}`}>View published product</Link>}</header>
    {submission.rejectionReason && <div className={css.notice}><strong>Reason for rejection</strong><p className={css.description}>{submission.rejectionReason}</p></div>}
    {refreshError && <div className={css.notice} role="alert"><p>{refreshError}</p><button className={css.button} disabled={busy} onClick={reload}>Refresh submission</button></div>}
    {detailError && <p className={css.error} role="alert">{detailError.message}</p>}
    <div className={css.layout}>
      <div className={css.panel}>
        {actions.edit ? <SubmissionForm key={submissionId} submission={submission} onSaved={reload} onBusyChange={setFormBusy} onDirtyChange={setFormDirty} /> : <>
          <div className={css.gallery}>{(product.images || []).map((url, index) => <a key={`${index}-${url}`} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${product.name || 'Product'}, photo ${index + 1}`} /></a>)}</div>
          <h2>Product details</h2><p className={css.description}>{product.description || 'No description'}</p>
          <dl className={css.details}>{[['Price', <ProductPrice product={product} />], ['Stock', product.inStock ?? 0], ['Type', product.type || 'Other'], ['Collection', product.newCollectionName ? product.newCollectionName + ' (new collection)' : product.collectionName?.name || 'Collection unavailable'], ['Age restriction', product.ageRestriction || 'None']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </>}
      </div>
      <aside className={css.sidebar}>
        <section className={css.panel}><h2>{admin ? 'Review' : 'Submission'}</h2><dl className={css.details}><div><dt>Artist</dt><dd>{submission.creator?.username ? <Link className={css.backLink} to={`/profile/${encodeURIComponent(submission.creator.username)}`}>{submission.creator.username}</Link> : 'Artist unavailable'}</dd></div>{admin && submission.creator?.email && <div><dt>Email</dt><dd>{submission.creator.email}</dd></div>}<div><dt>Created</dt><dd>{formatDate(submission.createdAt)}</dd></div><div><dt>Submitted</dt><dd>{formatDate(submission.submittedAt)}</dd></div>{submission.reviewedAt && <div><dt>Reviewed</dt><dd>{formatDate(submission.reviewedAt)}</dd></div>}{submission.reviewedBy?.username && <div><dt>Reviewed by</dt><dd>{submission.reviewedBy.username}</dd></div>}</dl>
          <div className={css.actions} style={{ marginTop: 20 }}>{actions.review && <><button className={css.primary} disabled={busy || detailLoading} onClick={() => { setConfirmAction('approve'); setError(null); }}>Approve</button><button className={css.danger} disabled={busy || detailLoading} onClick={() => { setConfirmAction('reject'); setError(null); }}>Reject</button></>}{actions.withdraw && <button className={css.danger} disabled={busy || formBusy || detailLoading || formDirty} title={formDirty ? 'Save your edits before withdrawing.' : undefined} onClick={() => { setConfirmAction('withdraw'); setError(null); }}>Withdraw from review</button>}</div>
          {!actions.review && admin && <p className={css.muted} style={{ marginTop: 16 }}>This submission is no longer awaiting review.</p>}
          {confirmAction && <div className={css.notice} style={{ marginTop: 20 }}><strong>{confirmAction === 'approve' ? 'Publish this product?' : confirmAction === 'reject' ? 'Reject this submission?' : 'Withdraw this submission?'}</strong><p className={css.muted}>{confirmAction === 'approve' ? (product.newCollectionName ? 'The product will be published in the new collection: ' + product.newCollectionName + '. An existing collection with a matching name will be reused.' : 'The product will become visible in the catalog.') : confirmAction === 'reject' ? 'The artist will receive your reason and can edit and submit again.' : 'The administrator will no longer be able to approve it until you submit again.'}</p>{confirmAction === 'reject' && <label className={css.field}>Reason<textarea className={css.textarea} value={reason} maxLength={2000} onChange={(event) => setReason(event.target.value)} disabled={busy} /></label>}<div className={css.actions}><button className={css.primary} disabled={busy || formBusy || detailLoading || (confirmAction === 'reject' && !reason.trim()) || (confirmAction === 'withdraw' && formDirty) || error?.status === 409} onClick={() => act(confirmAction)}>{busy ? 'Saving…' : 'Confirm'}</button><button className={css.button} disabled={busy} onClick={() => { setConfirmAction(null); setError(null); }}>Cancel</button></div></div>}
          {error && <div className={css.notice} role="alert"><p className={css.error}>{error.message}</p>{error.status === 409 && <button className={css.button} disabled={busy} onClick={async () => { setConfirmAction(null); await reload(); setError(null); }}>Load latest submission</button>}</div>}
        </section>
        <section className={css.panel}><h2>History</h2>{submission.history?.length ? <ol className={css.history}>{[...submission.history].reverse().map((event, index) => <li key={`${event.version}-${index}`}><strong>{event.action}</strong><p className={css.muted}>{event.actor?.username || 'Account unavailable'} · {formatDate(event.at)}</p>{event.reason && <p className={css.description}>{event.reason}</p>}</li>)}</ol> : <p className={css.muted}>No recorded events.</p>}</section>
      </aside>
    </div>
  </section>;
}
export default function SubmissionDetailPage() { const { submissionId } = useParams(); return <WorkspaceAccess><Content key={submissionId} /></WorkspaceAccess>; }
