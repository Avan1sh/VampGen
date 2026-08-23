import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { LogOut, Package, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AddressBook from '@/components/AddressBook';
import { api } from '@/lib/api';
import { formatPrice } from '@/types/product';

export default function AccountPage() {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.orders(),
    enabled: Boolean(user),
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (!isLoading && !user) navigate('/login', { state: { from: '/account' } });
  }, [isLoading, user, navigate]);

  if (isLoading || !user) {
    return (
      <section className="min-h-screen bg-void flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-blood/30 border-t-blood animate-spin" />
      </section>
    );
  }

  const doLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <section className="relative min-h-screen bg-void pt-32 pb-24 px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10"
        >
          <h1 className="font-cinzel text-ghost" style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)' }}>
            My Account
          </h1>
          <div className="mt-3 flex items-center gap-4">
            <div className="h-px w-16 bg-blood/50" />
            <span className="font-inter text-xs uppercase tracking-[0.3em] text-mist">
              Welcome, {user.name}
            </span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Profile */}
          <div className="bg-crypt border border-white/5 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <UserIcon className="w-5 h-5 text-ember" />
              <h2 className="font-cinzel text-xl text-ghost">Profile</h2>
            </div>
            <dl className="space-y-3 font-inter text-sm">
              <div className="flex justify-between">
                <dt className="text-smoke">Name</dt>
                <dd className="text-ghost">{user.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-smoke">Email</dt>
                <dd className="text-ghost">{user.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-smoke">Membership</dt>
                <dd className="text-ghost capitalize">{user.role.toLowerCase()}</dd>
              </div>
            </dl>
          </div>

          {/* Orders (wired in B5) */}
          <div className="bg-crypt border border-white/5 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <Package className="w-5 h-5 text-ember" />
              <h2 className="font-cinzel text-xl text-ghost">Orders</h2>
            </div>
            {orders && orders.length > 0 ? (
              <div className="space-y-3">
                {orders.map((o) => (
                  <Link
                    key={o.id}
                    to={`/order/${o.id}`}
                    className="flex items-center justify-between p-3 rounded-md border border-white/5 hover:border-blood/30 transition-colors"
                  >
                    <div>
                      <p className="font-inter text-sm text-ghost">{o.orderNumber}</p>
                      <p className="font-inter text-xs text-smoke">
                        {new Date(o.createdAt).toLocaleDateString()} ·{' '}
                        {o.items.reduce((n, i) => n + i.quantity, 0)} items
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-inter text-sm text-ghost tabular-nums">{formatPrice(o.total)}</p>
                      <p className="font-inter text-[10px] uppercase tracking-[0.15em] text-ember">{o.status}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <>
                <p className="font-inter text-sm text-mist">
                  Your order history will appear here once you place an order.
                </p>
                <Link
                  to="/shop"
                  className="inline-block mt-4 font-inter text-xs uppercase tracking-[0.15em] text-ember hover:text-blood transition-colors"
                >
                  Start shopping &rarr;
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mt-10">
          <AddressBook />
        </div>

        <button
          onClick={doLogout}
          className="mt-8 inline-flex items-center gap-2 border border-white/15 text-mist px-6 py-3 rounded-full font-inter text-xs uppercase tracking-[0.15em] hover:border-blood/50 hover:text-blood transition-all"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </section>
  );
}
