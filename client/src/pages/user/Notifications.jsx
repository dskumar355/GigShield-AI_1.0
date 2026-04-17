import { useEffect, useState } from 'react';

import { notificationsApi } from '../../api/client';
import { toTitle } from '../../lib/format';

export default function UserNotifications() {
  const [rows, setRows] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = async () => {
    const { data } = await notificationsApi.list();
    setRows(data.notifications);
    setUnread(data.unread_count);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 12000);
    return () => clearInterval(timer);
  }, []);

  const markRead = async (id) => {
    await notificationsApi.markRead(id);
    load();
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h1 className="text-2xl font-semibold">In-App Notifications</h1>
        <p className="text-sm text-slate-300">Unread: {unread}</p>
      </div>

      <div className="space-y-3">
        {rows.map((notification) => (
          <article key={notification.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">{notification.title}</h2>
                <p className="mt-1 text-sm text-slate-300">{notification.message}</p>
                <p className="mt-1 text-xs text-slate-400">{toTitle(notification.event_type)} | {new Date(notification.created_at).toLocaleString()}</p>
              </div>
              {!notification.is_read ? (
                <button type="button" onClick={() => markRead(notification.id)} className="rounded-lg bg-sky px-3 py-1 text-xs font-semibold text-ink">
                  Mark read
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
