import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchSubmissions } from '../../../../redux/submissions/operations.js';
import { STATUS_LABELS, SUBMISSION_STATUSES, formatDate, submissionPath } from '../../../../redux/submissions/utils.js';
import { userData } from '../../../../redux/users/selectors.js';
import ProductSubmissionModal from '../../Modals/ProductSubmission/ProductSubmissionModal.jsx';
import css from '../../Workspace/Workspace.module.css';

export default function SubmissionList({ admin = false }) {
  const dispatch = useDispatch();
  const user = useSelector(userData);
  const [params, setParams] = useSearchParams();
  const { items, loading, error, total, totalPages } = useSelector((state) => state.submissions);
  const requestedStatus = params.get('status');
  const statuses = SUBMISSION_STATUSES.filter((status) => !admin || status !== 'Draft');
  const status = [...statuses, 'All'].includes(requestedStatus) ? requestedStatus : admin ? 'Pending' : 'All';
  const requestedPage = Number(params.get('page'));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100000 ? requestedPage : 1;
  const sort = ['newest', 'oldest', 'updated'].includes(params.get('sort')) ? params.get('sort') : 'newest';
  const search = (params.get('search') || '').slice(0, 100);
  const creator = admin && /^[a-f\d]{24}$/i.test(params.get('creator') || '') ? params.get('creator') : '';
  const [retry, setRetry] = useState(0);
  const title = admin ? 'Product review' : 'My submissions';
  const update = (values) => setParams((old) => {
    const next = new URLSearchParams(old);
    next.set('page', '1');
    for (const [name, value] of Object.entries(values)) value ? next.set(name, value) : next.delete(name);
    return next;
  });
  useEffect(() => {
    const request = dispatch(fetchSubmissions({ admin, status, page, sort, search, ...(creator ? { creator } : {}) }));
    return () => request.abort();
  }, [dispatch, admin, status, page, sort, search, creator, retry]);
  return <section className={css.page}>
    <Helmet><title>{`MoonFox | ${title}`}</title></Helmet>
    <Link className={css.backLink} to={`/profile/${encodeURIComponent(user.username)}`}>Back to profile</Link>
    <header className={css.header}><div><p className={css.eyebrow}>{admin ? 'Admin workspace' : 'Artist workspace'}</p><h1>{title}</h1><p className={css.muted}>{admin ? 'Review submissions before publishing them in the catalog.' : 'Save ideas, submit your work and follow its review.'}</p></div><div className={css.actions}><button className={css.button} type="button" disabled={loading} onClick={() => setRetry((value) => value + 1)}>Refresh</button>{!admin && <ProductSubmissionModal />}</div></header>
    <form className={css.filters} onSubmit={(event) => { event.preventDefault(); update({ search: new FormData(event.currentTarget).get('search').trim() }); }}>
      <label>Search<input key={search} className={css.input} name="search" type="search" defaultValue={search} maxLength={100} placeholder={admin ? 'Product or artist…' : 'Product name or description…'} /></label>
      <label>Status<select className={css.select} value={status} onChange={(event) => update({ status: event.target.value })}><option value="All">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}</select></label>
      <label>Sort<select className={css.select} value={sort} onChange={(event) => update({ sort: event.target.value })}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="updated">Recently updated</option></select></label>
      <button className={css.button}>Search</button>
    </form>
    {creator && <div className={css.notice}><p>Showing submissions from one artist.</p><button className={css.button} onClick={() => update({ creator: '' })}>Clear artist filter</button></div>}
    {loading ? <p className={css.empty} role="status">Loading submissions…</p> : error ? <div className={css.empty} role="alert"><p>{error.message}</p><button className={css.button} onClick={() => setRetry((value) => value + 1)}>Try again</button></div> : <>
      <p className={css.muted} role="status" style={{ marginBottom: 16 }}>{total} {total === 1 ? 'submission' : 'submissions'}</p>
      {items.length ? <ul className={css.list}>{items.map((item) => <li className={css.card} key={item._id}><Link className={css.cardLink} to={submissionPath(item._id)}><img className={css.thumbnail} src={item.product?.images?.[0] || '/images/product-placeholder.svg'} alt="" /><div className={css.cardBody}><h2>{item.product?.name || 'Untitled product'}</h2><p className={css.meta}>{admin && <span>{item.creator?.username || 'Artist unavailable'}</span>}<span>{item.product?.newCollectionName ? item.product.newCollectionName + ' (new collection)' : item.product?.collectionName?.name || 'No collection'}</span><span>{formatDate(item.updatedAt || item.createdAt)}</span></p>{item.rejectionReason && <p className={css.muted}>{item.rejectionReason.slice(0, 160)}</p>}</div><span className={css.status} data-status={item.status}>{STATUS_LABELS[item.status] || item.status}</span></Link></li>)}</ul> : <div className={css.empty}><h2>No submissions found</h2><p>{admin ? 'There are no submissions matching these filters.' : 'Create a draft or change your filters to find a submission.'}</p>{page > 1 && <button className={css.button} onClick={() => update({ page: '1' })}>Go to first page</button>}</div>}
      {totalPages > 1 && <nav className={css.pagination} aria-label="Submission pages"><button className={css.button} disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button><span>Page {page} of {totalPages}</span><button className={css.button} disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })}>Next</button></nav>}
    </>}
  </section>;
}
