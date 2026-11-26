import * as Popover from '@radix-ui/react-popover';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { fetchNotificationCount } from '../../../../redux/notifications/operations.js';
import HeaderIcon from '../../Header/HeaderIcon.jsx';
import NotificationInbox from './NotificationInbox.jsx';
import iconCss from '../../Header/HeaderIconButton.module.css';
import css from './NotificationsPopover.module.css';

export default function NotificationsPopover() {
  const dispatch = useDispatch();
  const location = useLocation();
  const count = useSelector((state) => state.notifications.unreadCount);
  const [openedAt, setOpenedAt] = useState(null);
  const open = openedAt === location.key;

  useEffect(() => {
    if (open) return;
    let request;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      request?.abort();
      request = dispatch(fetchNotificationCount());
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); request?.abort(); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [dispatch, open]);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(nextOpen) => setOpenedAt(nextOpen ? location.key : null)}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`${iconCss.button} ${css.button}`}
          aria-label={`Notifications, ${count} unread`}
          title="Notifications"
        >
          <HeaderIcon name="notifications" />
          {count > 0 && <span className={css.badge} aria-hidden="true">{count > 99 ? '99+' : count}</span>}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className={css.panel}
          align="end"
          sideOffset={12}
          collisionPadding={16}
        >
          <NotificationInbox />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
