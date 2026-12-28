import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api, type Order } from '@/lib/api';

const MAX_ORDERS = 3;

/** What the customer "says" by picking an order. Naming the item saves a question. */
function describe({ orderNumber, items }: Order) {
  return items.length === 1
    ? `${orderNumber} (${items[0].productName}, ${items[0].size})`
    : orderNumber;
}

/**
 * The signed-in customer's latest orders, to pick from instead of typing a number.
 * They come from the store. The support service only gets the one that is picked.
 */
export default function OrderPicker({ onPick }: { onPick: (order: string) => void }) {
  const { user } = useAuth();
  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.orders(),
    enabled: Boolean(user),
  });
  const listRef = useRef<HTMLDivElement>(null);

  // The list can load after the chat has scrolled to the assistant's question.
  useEffect(() => {
    listRef.current?.scrollIntoView({ block: 'nearest' });
  }, [orders]);

  // Guests, and customers whose orders can't be loaded, type the number.
  if (!user || !orders?.length) return null;

  return (
    <div ref={listRef} role="group" aria-label="Your recent orders" className="scroll-mb-4 space-y-2">
      {orders.slice(0, MAX_ORDERS).map((order) => (
        <button
          key={order.id}
          type="button"
          onClick={() => onPick(describe(order))}
          className="block w-full rounded-xl border border-blood/40 px-3.5 py-2.5 text-left font-inter transition-colors hover:bg-blood/15"
        >
          <span className="flex justify-between gap-3 text-sm text-ghost">
            {order.orderNumber}
            <span className="text-xs leading-5 text-mist">{new Date(order.createdAt).toLocaleDateString()}</span>
          </span>
          <span className="block truncate text-xs text-mist">
            {order.items.map((i) => i.productName).join(', ')}
          </span>
        </button>
      ))}
      <p className="font-inter text-xs text-mist">Not listed? Type the order number below.</p>
    </div>
  );
}
