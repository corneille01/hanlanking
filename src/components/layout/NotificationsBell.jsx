import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/lib/AuthContext";
import { listNotifications, markNotificationsRead } from "@/lib/server-fns";
import { NOTIFICATION_KIND } from "@/lib/notification-kinds";

/** Centre de notifications du compte : messages opérationnels, jamais marketing par défaut. */
export function NotificationsBell() {
  const { isAuthenticated } = useAuth();
  const fetchAll = useServerFn(listNotifications);
  const markRead = useServerFn(markNotificationsRead);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
      setUnread(0);
      return undefined;
    }
    let alive = true;
    fetchAll()
      .then((result) => {
        if (!alive) return;
        setItems(result?.items || []);
        setUnread(result?.unread || 0);
      })
      .catch(() => {
        /* la cloche reste vide si les notifications sont indisponibles */
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const onOpenChange = async (next) => {
    setOpen(next);
    if (!next || !unread) return;
    await markRead().catch(() => null);
    setUnread(0);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="btn btn-quiet relative px-[var(--s2)]"
          aria-label={`Notifications${unread ? `, ${unread} non lue` : ""}`}
        >
          <span className="relative">
            <i className="fa-regular fa-bell" aria-hidden="true" />
            {unread > 0 ? (
              <span className="absolute -right-[7px] -top-[7px] inline-flex h-[17px] min-w-[17px] items-center justify-center bg-[var(--kpete)] px-[3px] text-[0.65rem] font-bold text-[var(--sur-kpete)]">
                {unread > 99 ? "99+" : unread}
              </span>
            ) : null}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[300px] border-[var(--filet)] bg-[var(--surface)] p-[var(--s3)]"
      >
        <p className="font-titre text-[1rem] font-bold">Notifications</p>
        {items.length ? (
          <ul className="mt-[var(--s2)] max-h-[320px] divide-y divide-[var(--filet)] overflow-y-auto">
            {items.map((item) => {
              const kind = NOTIFICATION_KIND[item.kind] || NOTIFICATION_KIND.commande;
              const content = (
                <>
                  <span className="block text-[0.85rem] font-semibold">
                    <i className={`fa-solid ${kind.icon} mr-[var(--s2)]`} aria-hidden="true" />
                    {item.title}
                  </span>
                  {item.body ? (
                    <span className="mt-[2px] block text-[0.8rem] text-[var(--gris)]">
                      {item.body}
                    </span>
                  ) : null}
                </>
              );
              return (
                <li key={item.id} className="py-[var(--s2)]">
                  {item.action_url ? (
                    <a href={item.action_url} className="block">
                      {content}
                    </a>
                  ) : (
                    <div>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
            Aucune notification pour le moment.
          </p>
        )}
        <Link to="/compte" className="btn btn-outline mt-[var(--s3)] w-full text-[0.85rem]">
          Mes commandes
        </Link>
      </PopoverContent>
    </Popover>
  );
}