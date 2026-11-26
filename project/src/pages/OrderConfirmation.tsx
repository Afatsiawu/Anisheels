import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Package,
  Truck,
  Mail,
  ArrowRight,
  Loader2,
  AlertCircle,
  Download,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { fetchOrder, type LoadedOrder } from '../lib/orders';

export default function OrderConfirmation() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const passedEmail = (location.state as { email?: string } | null)?.email;
  let storedEmail: string | null = null;
  if (orderNumber) {
    try {
      storedEmail = sessionStorage.getItem(`anisheels-order-email:${orderNumber}`);
    } catch {
      storedEmail = null;
    }
  }
  const initialEmail = passedEmail ?? storedEmail ?? '';

  const cardRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<LoadedOrder | null>(null);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(Boolean(initialEmail));
  const [lookingUp, setLookingUp] = useState(false);
  const [error, setError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    setDownloadError('');
    if (!orderNumber) {
      setError('No order number provided.');
      setLoading(false);
      return;
    }
    if (!initialEmail) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchOrder(orderNumber, initialEmail)
      .then((result) => {
        if (!active) return;
        if (!result) {
          setError("We couldn't find an order matching that email.");
          return;
        }
        setData(result);
      })
      .catch((e) => {
        if (active) {
          setError(e instanceof Error ? e.message : 'Failed to load order.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderNumber, initialEmail]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber || !email.trim()) return;
    setLookingUp(true);
    setError('');
    try {
      const result = await fetchOrder(orderNumber, email.trim());
      if (!result) {
        setError("We couldn't find an order matching that email.");
        return;
      }
      try {
        sessionStorage.setItem(`anisheels-order-email:${orderNumber}`, email.trim());
      } catch {
        // The order remains viewable when browser storage is unavailable.
      }
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load order.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `order-${orderNumber}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error('Failed to download card:', e);
      setDownloadError('Failed to download order card. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4">
        <Loader2 size={32} className="animate-spin text-mint-dark" />
        <p className="font-body text-sm text-ink/60">Loading your order…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-6 text-center">
        <AlertCircle size={40} className="text-gold" />
        <div>
          <h1 className="font-heading text-3xl font-bold text-ink">
            {error || 'Verify your order'}
          </h1>
          <p className="mt-2 font-body text-sm text-ink/55">
            {error || 'Enter the email used at checkout to view this order.'}
          </p>
        </div>
        {orderNumber && (
          <form onSubmit={handleLookup} className="flex w-full max-w-sm flex-col gap-3">
            <label htmlFor="order-email" className="text-left font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
              Email Address
            </label>
            <input
              id="order-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-mint/30 bg-white px-4 py-3 font-body text-sm text-ink outline-none focus:border-mint-dark"
              placeholder="you@example.com"
            />
            <button type="submit" disabled={lookingUp} className="btn-primary w-full disabled:opacity-60">
              {lookingUp ? 'Loading…' : 'View Order'}
            </button>
          </form>
        )}
        <Link to="/shop" className="btn-primary">
          Back to Shop
        </Link>
      </div>
    );
  }

  const { order, items } = data;
  const estimated = new Date(order.created_at);
  estimated.setDate(estimated.getDate() + 4);

  const allStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'] as const;
  const isCancelled = order.status === 'cancelled';

  // Map display labels to statuses
  const statusSteps = [
    { key: 'pending', Icon: CheckCircle2, label: 'Pending' },
    { key: 'confirmed', Icon: CheckCircle2, label: 'Confirmed' },
    { key: 'processing', Icon: Package, label: 'Processing' },
    { key: 'shipped', Icon: Truck, label: 'Shipped' },
    { key: 'delivered', Icon: Mail, label: 'Delivered' },
  ];

  // Get the current step index based on actual order status
  const currentStatusIndex = allStatuses.includes(order.status as (typeof allStatuses)[number])
    ? allStatuses.indexOf(order.status as (typeof allStatuses)[number])
    : 0;

  const formatStatus = (value: string) =>
    value
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  return (
    <div className="bg-cream pb-20 pt-10">
      {/* Hero */}
      <section className="relative overflow-hidden bg-mint-gradient py-16 sm:py-20">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-gold/25 blur-3xl" />
        <div className="container-luxe relative text-center">
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 18, stiffness: 200 }}
            className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white text-mint-dark shadow-luxe"
          >
            <CheckCircle2 size={44} strokeWidth={1.6} />
          </motion.div>
          <motion.h1
            className="mt-6 font-heading text-4xl font-bold text-mint-dark sm:text-5xl"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            {isCancelled
              ? 'Order Cancelled'
              : `Thank You${order.full_name ? `, ${order.full_name.split(' ')[0]}` : ''}!`}
          </motion.h1>
          <motion.p
            className="mx-auto mt-3 max-w-md font-body text-sm text-mint-dark/80"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            {isCancelled
              ? 'This order has been cancelled and no longer active for delivery.'
              : `Your order is ${formatStatus(order.status)}. Save your order number for tracking.`}
          </motion.p>
          <motion.div
            className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full bg-white/70 px-5 py-2.5 font-btn text-xs font-semibold uppercase tracking-[0.18em] text-mint-dark backdrop-blur"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            Order #{order.order_number}
          </motion.div>
        </div>
      </section>

      <div className="container-luxe mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_400px]">
        {/* Items + timeline */}
        <div className="flex flex-col gap-6">
          {/* Status timeline */}
          <section className="rounded-4xl bg-white p-6 shadow-luxe-sm sm:p-7">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Order Status
            </h2>
            <div className="mt-5 flex items-center gap-2 sm:gap-4">
              {statusSteps.map((step, i, arr) => {
                const isActive = isCancelled ? false : i <= currentStatusIndex;
                const isCurrent = !isCancelled && i === currentStatusIndex;
                return (
                  <div key={step.key} className="flex flex-1 items-center gap-2 sm:gap-4">
                    <div className="flex flex-col items-center gap-2">
                      <div
                        className={`grid h-11 w-11 place-items-center rounded-full transition ${
                          isActive
                            ? isCurrent
                              ? 'bg-mint-dark text-white shadow-luxe-sm'
                              : 'bg-mint text-white'
                            : 'bg-fog text-ink/40'
                        }`}
                      >
                        <step.Icon size={18} strokeWidth={1.7} />
                      </div>
                      <span className="font-btn text-[10px] uppercase tracking-[0.14em] text-ink/60">
                        {step.label}
                      </span>
                    </div>
                    {i < arr.length - 1 && (
                      <div className="h-px flex-1 bg-mint/25">
                        <motion.div
                          className="h-full bg-mint-dark"
                          initial={{ width: isActive ? '100%' : '0%' }}
                          animate={{ width: isActive ? '100%' : '0%' }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {isCancelled ? (
              <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-body text-xs text-red-600">
                This order has been cancelled. No further delivery updates will be sent.
              </p>
            ) : (
              <p className="mt-5 rounded-2xl bg-mint-light px-4 py-3 font-body text-xs text-mint-dark">
                Current status:{' '}
                <span className="font-semibold">{formatStatus(order.status)}</span>
                {' · '}Estimated delivery:{' '}
                <span className="font-semibold">
                  {estimated.toLocaleDateString('en-GB', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </span>
              </p>
            )}
          </section>

          {/* Items */}
          <section className="rounded-4xl bg-white p-6 shadow-luxe-sm sm:p-7">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Items in Your Order
            </h2>
            <ul className="mt-5 flex flex-col gap-4">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4">
                  <img
                    src={item.image ?? ''}
                    alt={item.name}
                    loading="lazy"
                    className="h-20 w-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col">
                    <p className="font-heading text-base font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="font-body text-xs text-ink/50">
                      Size {item.size} · Qty {item.quantity}
                    </p>
                    <p className="mt-auto font-body text-sm font-semibold text-mint-dark">
                      GHS {(Number(item.price) * item.quantity).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div ref={cardRef} className="rounded-4xl bg-white p-6 shadow-luxe-sm sm:p-7">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Order Details
            </h2>

            <button
              type="button"
              onClick={handleDownloadCard}
              disabled={downloading}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-mint/30 bg-mint-light/50 px-4 py-2.5 font-body text-sm font-semibold text-mint-dark transition hover:bg-mint-light disabled:opacity-50"
            >
              <Download size={16} strokeWidth={2} />
              {downloading ? 'Downloading…' : 'Download as PNG'}
            </button>
            {downloadError && (
              <p className="mt-2 font-body text-xs text-red-500">{downloadError}</p>
            )}

            <div className="mt-5 space-y-2 font-body text-sm">
              <Row label="Order number" value={order.order_number} />
              <Row label="Date" value={new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} />
              <Row label="Email" value={order.email} />
              <Row
                label="Status"
                value={isCancelled ? 'Cancelled' : formatStatus(order.status)}
                valueClass={isCancelled ? 'text-red-600 font-semibold' : 'text-mint-dark font-semibold'}
              />
              <Row
                label="Payment"
                value={
                  order.payment_method === 'card'
                    ? 'Card (demo)'
                    : order.payment_method === 'mobile_money'
                      ? 'Mobile Money (demo)'
                      : 'Pay on Delivery'
                }
              />
            </div>

            <div className="my-5 h-px bg-mint/15" />

            <div className="rounded-2xl bg-mint-light/50 p-4">
              <p className="font-btn text-[10px] uppercase tracking-[0.18em] text-ink/60">
                Ship to
              </p>
              <p className="mt-2 font-body text-sm font-semibold text-ink">
                {order.full_name}
              </p>
              <p className="font-body text-sm text-ink/70">{order.address}</p>
              <p className="font-body text-sm text-ink/70">
                {order.city}
                {order.region ? `, ${order.region}` : ''}, {order.country}
              </p>
              <p className="mt-1 font-body text-sm text-ink/70">{order.phone}</p>
            </div>

            <div className="my-5 h-px bg-mint/15" />

            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt className="font-body text-sm text-ink/70">Subtotal</dt>
                <dd className="font-body text-sm font-semibold text-ink">
                  GHS {Number(order.subtotal).toLocaleString()}
                </dd>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-gold">
                  <dt className="font-body text-sm">Discount</dt>
                  <dd className="font-body text-sm font-semibold">
                    − GHS {Number(order.discount).toLocaleString()}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="font-body text-sm text-ink/70">Shipping</dt>
                <dd className="font-body text-sm font-semibold text-ink">
                  {Number(order.shipping) === 0 ? 'FREE' : `GHS ${Number(order.shipping)}`}
                </dd>
              </div>
            </dl>

            <div className="my-5 h-px bg-mint/15" />

            <div className="flex items-baseline justify-between">
              <span className="font-btn text-xs uppercase tracking-[0.18em] text-ink/70">
                Order Total
              </span>
              <span className="font-heading text-3xl font-bold text-mint-dark">
                GHS {Number(order.total).toLocaleString()}
              </span>
            </div>

            <Link to="/shop" className="btn-primary mt-6 w-full">
              Continue Shopping <ArrowRight size={16} strokeWidth={2.2} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  valueClass = '',
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-ink/55">{label}</span>
      <span className={`text-right text-ink break-words ${valueClass}`}>{value}</span>
    </div>
  );
}
