import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import notifications from '../../services/notificationService.js';

export default function NotificationBell() {
  const panelId = useId();
  const root = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (saving) return;
    const controller = new AbortController();
    const { signal } = controller;
    let busy = false;

    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const unread = await notifications.unreadCount(signal);
        if (signal.aborted) return;
        setCount(unread);
        if (open) {
          const rows = await notifications.list(signal);
          if (signal.aborted) return;
          setItems(rows);
        }
        setLoadError(false);
      } catch {
        if (!signal.aborted && open) setLoadError(true);
      } finally {
        busy = false;
      }
    }

    refresh();
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [open, saving, reload]);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    function dismissOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [open]);

  async function markRead(id) {
    if (saving) return;
    setSaving(true);
    setSaveError(false);
    try {
      if (id === undefined) await notifications.markAllRead();
      else await notifications.markRead(id);
      setItems((current) => current?.map((item) => (
        id === undefined || item.id === id ? { ...item, is_read: true } : item
      )) ?? null);
      setCount((current) => id === undefined ? 0 : Math.max(0, current - 1));
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="notification-bell" ref={root}>
      <button
        className="btn btn-dark notification-trigger" type="button" ref={trigger}
        aria-label={count ? `Notifications (${count} unread)` : 'Notifications'}
        aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">🔔</span>
        {count > 0 && <span className="notification-badge" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
      </button>
      <section id={panelId} className="notification-panel" aria-label="Notifications" hidden={!open}>
        <div className="notification-heading">
          <strong>Notifications</strong>
          {count > 0 && (
            <button className="btn btn-secondary btn-sm" type="button" disabled={saving} onClick={() => markRead()}>
              Mark all as read
            </button>
          )}
        </div>
        {loadError && (
          <p role="status">Could not load notifications.{' '}
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => setReload(reload + 1)}>Retry</button>
          </p>
        )}
        {saveError && <p role="status">Could not mark notifications as read. Please try again.</p>}
        {!items && !loadError && <p role="status">Loading notifications…</p>}
        {items?.length === 0 && !loadError && <p>No notifications yet.</p>}
        {items?.length > 0 && (
          <ul className="notification-list">
            {items.map((item) => {
              const hasLink = item.link && /^\/(?![\\/])/.test(item.link);
              return (
                <li key={item.id} className={item.is_read ? undefined : 'notification-unread'}>
                  {hasLink ? (
                    <Link to={item.link} onClick={() => {
                      if (!item.is_read) markRead(item.id);
                      setOpen(false);
                      trigger.current?.focus();
                    }}>{item.title}</Link>
                  ) : <strong>{item.title}</strong>}
                  {item.body && <p>{item.body}</p>}
                  {!item.is_read && (
                    <button className="btn btn-secondary btn-sm" type="button" disabled={saving} onClick={() => markRead(item.id)}>
                      Mark as read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
