import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, PackageSearch } from 'lucide-react';

export default function OrderLookup() {
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!orderNumber.trim() || !email.trim()) {
      setError('Enter your order number and checkout email.');
      return;
    }

    navigate(`/order/${encodeURIComponent(orderNumber.trim())}`, {
      state: { email: email.trim() },
    });
  };

  return (
    <div className="bg-cream pb-20 pt-10">
      <div className="container-luxe">
        <Link to="/" className="inline-flex items-center gap-2 font-btn text-[11px] uppercase tracking-[0.16em] text-mint-dark/60 transition hover:text-mint-dark">
          <ArrowLeft size={14} /> Back to store
        </Link>
        <div className="mx-auto mt-7 max-w-xl rounded-4xl bg-white p-7 shadow-luxe sm:p-9">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-mint-light text-mint-dark">
            <PackageSearch size={25} strokeWidth={1.7} />
          </div>
          <h1 className="mt-5 font-heading text-3xl font-bold text-ink">Track Your Order</h1>
          <p className="mt-2 font-body text-sm leading-relaxed text-ink/60">
            Enter your order number and the email used at checkout to view the latest details.
          </p>
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="tracking-order" className="mb-1.5 block font-btn text-[10px] font-semibold uppercase tracking-[0.16em] text-mint-dark">
                Order number
              </label>
              <input
                id="tracking-order"
                type="text"
                autoComplete="off"
                value={orderNumber}
                onChange={(event) => {
                  setOrderNumber(event.target.value);
                  setError('');
                }}
                placeholder="AS-XXXXXX"
                className="input-luxe"
              />
            </div>
            <div>
              <label htmlFor="tracking-email" className="mb-1.5 block font-btn text-[10px] font-semibold uppercase tracking-[0.16em] text-mint-dark">
                Checkout email
              </label>
              <input
                id="tracking-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                placeholder="you@example.com"
                className="input-luxe"
              />
            </div>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <button type="submit" className="btn-primary w-full">
              Find order <ArrowRight size={15} />
            </button>
          </form>
          <p className="mt-5 text-center font-body text-xs text-ink/45">
            For help locating an order, email <a href="mailto:care@anisheels.com" className="underline hover:text-mint-dark">care@anisheels.com</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
