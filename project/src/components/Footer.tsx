import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowRight } from 'lucide-react';

const columns = [
  {
    title: 'Shop',
    links: [
      { label: 'New Arrivals', to: '/shop?filter=new' },
      { label: 'Best Sellers', to: '/shop?filter=best' },
      { label: 'Classic Heels', to: `/shop?category=${encodeURIComponent('Classic Heels')}` },
      { label: 'Wedding Heels', to: `/shop?category=${encodeURIComponent('Wedding Heels')}` },
      { label: 'Limited Edition', to: `/shop?category=${encodeURIComponent('Limited Edition')}` },
    ],
  },
  {
    title: 'Collections',
    links: [
      { label: 'Luxury Collection', to: `/shop?category=${encodeURIComponent('Luxury Collection')}` },
      { label: 'Party Heels', to: `/shop?category=${encodeURIComponent('Party Heels')}` },
      { label: 'Office Heels', to: `/shop?category=${encodeURIComponent('Office Heels')}` },
      { label: 'Wedding Boutique', to: `/shop?category=${encodeURIComponent('Wedding Heels')}` },
      { label: 'Gift Cards', to: '/info/gift-cards' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'Returns', to: '/info/returns' },
      { label: 'Shipping Info', to: '/info/shipping' },
      { label: 'Size Guide', to: '/info/size-guide' },
      { label: 'FAQs', to: '/info/faqs' },
      { label: 'Track Order', to: '/track-order' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', to: '/#about' },
      { label: 'Sustainability', to: '/info/sustainability' },
      { label: 'Press', to: '/info/press' },
      { label: 'Careers', to: '/info/careers' },
      { label: 'Privacy Policy', to: '/info/privacy' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-mint-dark text-white">
      {/* Top */}
      <div className="container-luxe py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand block */}
          <div className="lg:col-span-4">
            <Link to="/" className="font-heading text-2xl font-bold tracking-tight">
              ANISHEELS
              <span className="block text-[9px] font-medium uppercase tracking-[0.45em] text-gold">
                Collection
              </span>
            </Link>
            <p className="mt-5 max-w-sm font-body text-sm leading-relaxed text-white/70">
              Premium handcrafted heels designed for the woman who steps with
              intention. Born in Accra, worn across the world.
            </p>

            <div className="mt-6 space-y-3 font-body text-sm text-white/75">
              <a
                href="mailto:care@anisheels.com"
                className="flex items-center gap-3 transition-colors hover:text-gold"
              >
                <Mail size={16} strokeWidth={1.7} /> care@anisheels.com
              </a>
              <a
                href="tel:+233200000000"
                className="flex items-center gap-3 transition-colors hover:text-gold"
              >
                <Phone size={16} strokeWidth={1.7} /> +233 20 000 0000
              </a>
              <p className="flex items-center gap-3">
                <MapPin size={16} strokeWidth={1.7} /> Kasoa, Accra — Ghana
              </p>
            </div>

          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {columns.map((col) => (
              <div key={col.title}>
                <h4 className="font-btn text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
                  {col.title}
                </h4>
                <ul className="mt-5 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="group inline-flex items-center gap-1 font-body text-sm text-white/70 transition-colors hover:text-white"
                      >
                        <span>{link.label}</span>
                        <ArrowRight
                          size={12}
                          className="opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="gold-divider" />

      {/* Bottom */}
      <div className="container-luxe flex flex-col items-center justify-between gap-4 py-6 sm:flex-row">
        <p className="font-body text-xs text-white/60">
          © {new Date().getFullYear()} ANISHEELS Collection. All rights reserved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 font-body text-xs text-white/60">
          <Link to="/info/privacy" className="transition-colors hover:text-gold">
            Privacy Policy
          </Link>
          <span className="text-white/30">·</span>
          <Link to="/info/terms" className="transition-colors hover:text-gold">
            Terms
          </Link>
          <span className="text-white/30">·</span>
          <Link to="/admin" className="transition-colors hover:text-gold">
            Admin
          </Link>
          <span className="text-white/30">·</span>
          <span>Designed with care in Accra</span>
        </div>
      </div>
    </footer>
  );
}
