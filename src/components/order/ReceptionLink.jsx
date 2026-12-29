import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { getReception } from "@/lib/server-fns-reception";

export function ReceptionLink({ orderId, code }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    getReception({ data: { order_id: orderId, code } }).then((r) => setShow(r.awaiting)).catch(() => {});
  }, [orderId, code]);
  return show ? (
    <Link to="/reception/$orderId" params={{ orderId }} search={{ code }} className="btn btn-primary w-full">
      Confirmer la réception
    </Link>
  ) : null;
}
