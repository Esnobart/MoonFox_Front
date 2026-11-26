import * as Popover from '@radix-ui/react-popover';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { fetchNotifications, readNotification, readAllNotifications } from '../../../../redux/notifications/operations.js';
import { formatDate, relationId, submissionPath } from '../../../../redux/submissions/utils.js';
import css from './NotificationInbox.module.css';

export default function NotificationInbox() {
  const dispatch = useDispatch();
  const inbox = useSelector((state) => state.notifications);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    let request;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      request?.abort();
      request = dispatch(fetchNotifications({ page, limit: 10 }));
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      request?.abort();
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [dispatch, page, retry]);

  const mark = async (notification) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (notification) await dispatch(readNotification(notification._id)).unwrap();
      else await dispatch(readAllNotifications()).unwrap();
      setRetry((value) => value + 1);
    } catch (error) {
      toast.error(error.message || 'Could not mark notifications as read.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <>
      <header className={css.header}>
        <Popover.Title>Notifications</Popover.Title>
        <div className={css.headerActions}>
          <button type="button" className={css.textButton} disabled={busy || !inbox.unreadCount} onClick={() => mark()}>
            Mark all as read
          </button>
          <Popover.Close asChild>
            <button type="button" className={css.close} aria-label="Close notifications">
              <span aria-hidden="true">&times;</span>
            </button>
          </Popover.Close>
        </div>
      </header>
      <div className={css.body} aria-busy={inbox.loading}>
        {inbox.loading ? (
          <p className={css.state} role="status">Loading notifications...</p>
        ) : inbox.error ? (
          <div className={css.state} role="alert">
            <p>{inbox.error.message}</p>
            <button type="button" className={css.textButton} onClick={() => setRetry((value) => value + 1)}>Try again</button>
          </div>
        ) : inbox.items.length ? (
          <ul className={css.list}>
            {inbox.items.map((item) => (
              <li className={`${css.item} ${!item.readAt ? css.unread : ''}`} key={item._id}>
                <Popover.Close asChild>
                  <Link
                    className={css.itemLink}
                    to={submissionPath(relationId(item.submission))}
                    onClick={() => {
                      if (!item.readAt) {
                        dispatch(readNotification(item._id)).unwrap()
                          .catch((error) => toast.error(error.message || 'Could not mark notification as read.'));
                      }
                    }}
                  >
                    <span className={css.itemTitle}>{item.title}</span>
                    <span className={css.message}>{item.message}</span>
                    <span className={css.meta}>{!item.readAt && 'Unread · '}{formatDate(item.createdAt)}</span>
                  </Link>
                </Popover.Close>
                {!item.readAt && (
                  <button type="button" className={css.readButton} disabled={busy} onClick={() => mark(item)} aria-label={`Mark ${item.title} as read`} title="Mark as read">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className={css.state}>
            <strong>No notifications yet</strong>
            <p>Updates about your submissions will appear here.</p>
            {page > 1 && <button type="button" className={css.textButton} onClick={() => setPage(1)}>Go to first page</button>}
          </div>
        )}
      </div>
      {(inbox.totalPages > 1 || page > 1) && (
        <nav className={css.pagination} aria-label="Notification pages">
          <button type="button" className={css.textButton} disabled={page <= 1 || busy || inbox.loading} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {Math.max(inbox.totalPages, page)}</span>
          <button type="button" className={css.textButton} disabled={page >= inbox.totalPages || busy || inbox.loading} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}
