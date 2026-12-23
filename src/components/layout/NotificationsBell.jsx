import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/lib/AuthContext";
import { listMyOrders } from "@/lib/server-fns";
import { ORDER_STATUS } from "@/lib/order-status";

/**
 * Notifications du client connecté : état de ses commandes en cours, avec un
 * compteur pour celles qui sont prêtes à être retirées.
 */
export function NotificationsBell() {
  const { isAuthenticated } = useAuth();
  const fetchOrders = useServerFn(listMyOrders);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      return undefined;
    }
    let alive = true;
    fetchOrders()
      .then((result) => {
        if (alive) setOrders((result?.orders || []).slice(0, 6));
      })
      .catch(() => {
        /* la cloche reste vide si le suivi est indisponible */
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const ready = orders.filter((order) => order.status === "prete").length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="btn btn-quiet relative px-[var(--s2)]"
          aria-label={`Notifications${ready ? `, ${ready} commande prête` : ""}`}
        >
          <i className="fa-regular fa-bell" aria-hidden="true" />
          {ready > 0 ? (
            <span className="absolute right-0 top-[8px] inline-flex h-[18px] min-w-[18px] items-center justify-center bg-[var(--braise)] px-[var(--s1)] text-[0.7rem] font-bold text-[var(--blanc)]">
              {ready}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[300px] border-[var(--filet)] bg-[var(--surface)] p-[var(--s3)]"
      >
        <p className="font-titre text-[1rem] font-bold">Notifications</p>
        {orders.length ? (
          <ul className="mt-[var(--s2)] divide-y divide-[var(--filet)]">
            {orders.map((order) => (
              <li key={order.id} className="py-[var(--s2)]">
                <Link
                  to="/commandes/$orderId"
                  params={{ orderId: order.id }}
                  search={{ code: order.access_code }}
                  className="block"
                >
                  <span className="block text-[0.9rem] font-semibold">
                    Commande {order.reference}
                  </span>
                  <span className="block text-[0.8rem] text-[var(--gris)]">
                    {ORDER_STATUS[order.status]?.label || order.status} · {order.vendor_name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
            Aucune commande en cours pour le moment.
          </p>
        )}
        <Link to="/compte" className="btn btn-outline mt-[var(--s3)] w-full text-[0.85rem]">
          Mes commandes
        </Link>
      </PopoverContent>
    </Popover>
  );
}