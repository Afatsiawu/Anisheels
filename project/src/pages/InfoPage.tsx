import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';

type InfoSection = {
  heading: string;
  text: string;
};

type InfoTopic = {
  title: string;
  intro: string;
  sections: InfoSection[];
};

const topics: Record<string, InfoTopic> = {
  returns: {
    title: 'Returns & Exchanges',
    intro: 'We want every pair to feel right. Unworn styles can be returned in their original packaging within 30 days of delivery.',
    sections: [
      { heading: 'Start a return', text: 'Email care@anisheels.com with your order number, the style you wish to return, and your reason. Keep the shoes unworn and the original box intact.' },
      { heading: 'Exchanges', text: 'If your size is not quite right, tell us the size you need. Exchanges are subject to stock availability.' },
      { heading: 'Refunds', text: 'Once the return is received and inspected, approved refunds are issued to the original payment method. This storefront currently runs as a demo and does not process live payments.' },
    ],
  },
  shipping: {
    title: 'Shipping & Delivery',
    intro: 'Orders are prepared with care and shipped with tracking. Delivery estimates begin after dispatch, not immediately after checkout.',
    sections: [
      { heading: 'Ghana delivery', text: 'Standard delivery is free on orders of GHS 300 or more. Orders below that threshold carry a GHS 30 shipping fee.' },
      { heading: 'International delivery', text: 'International availability and timing are confirmed by the care team before dispatch. Any applicable customs charges are communicated in advance.' },
      { heading: 'Tracking', text: 'Use the Track Order link in the footer with your order number and checkout email to view the latest order status.' },
    ],
  },
  'size-guide': {
    title: 'Size Guide',
    intro: 'ANISHEELS styles use EU sizing. If you are between sizes, choose the larger size for a more relaxed fit.',
    sections: [
      { heading: 'EU 35–37', text: 'Best for foot lengths 22.5–24.0 cm.' },
      { heading: 'EU 38–40', text: 'Best for foot lengths 24.5–25.5 cm.' },
      { heading: 'EU 41', text: 'Best for foot lengths 26.0 cm and above.' },
      { heading: 'Fit notes', text: 'Pointed styles can feel snug across the toes. Block heels and styles with memory-foam insoles are recommended for longer wear.' },
    ],
  },
  faqs: {
    title: 'Frequently Asked Questions',
    intro: 'Quick answers about ordering, delivery, and finding your perfect pair.',
    sections: [
      { heading: 'How do I track an order?', text: 'Select Track Order in the footer, then enter your order number and the email used at checkout.' },
      { heading: 'Can I change my delivery address?', text: 'Contact the care team as soon as possible. Changes can be made before the order is dispatched.' },
      { heading: 'Which payment methods are shown?', text: 'The demo checkout displays card, mobile money, and pay-on-delivery options. No live payment is processed.' },
      { heading: 'How should I care for my heels?', text: 'Store them in a dust bag away from direct sunlight. Use a soft dry cloth and avoid soaking satin or crystal finishes.' },
    ],
  },
  sustainability: {
    title: 'Sustainability',
    intro: 'Thoughtful design starts with considering what we make, how it is used, and how long it can last.',
    sections: [
      { heading: 'Designed for longevity', text: 'Timeless silhouettes, durable materials, and repairable construction are at the center of the collection.' },
      { heading: 'Mindful packaging', text: 'Protective packaging is used to reduce damage in transit and unnecessary single-use materials.' },
      { heading: 'Care and repair', text: 'Contact the care team for guidance on cleaning, maintenance, and repair options for your pair.' },
    ],
  },
  press: {
    title: 'Press & Media',
    intro: 'For collection notes, images, interviews, and collaboration requests, contact the ANISHEELS care team.',
    sections: [
      { heading: 'Media enquiries', text: 'Email care@anisheels.com with your publication, deadline, and the type of assets or information you need.' },
      { heading: 'Brand assets', text: 'Approved logos and collection images are shared on request. Please credit ANISHEELS Collection when using supplied materials.' },
    ],
  },
  careers: {
    title: 'Careers',
    intro: 'We are always interested in hearing from people who care about craft, hospitality, and thoughtful design.',
    sections: [
      { heading: 'Open opportunities', text: 'Current opportunities are shared through the official ANISHEELS channels. Send a short introduction and portfolio to care@anisheels.com.' },
      { heading: 'What we value', text: 'Attention to detail, clear communication, curiosity, and respect for the people behind every pair.' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro: 'This demo storefront uses only the information needed to demonstrate checkout, order lookup, and administration.',
    sections: [
      { heading: 'Information collected', text: 'Checkout collects contact and delivery details. Order lookup requires the order number and checkout email. Cart and wishlist data are stored locally in your browser.' },
      { heading: 'How information is used', text: 'Order details are used to create and display demo orders. No marketing emails or live payment processing are performed by this application.' },
      { heading: 'Questions', text: 'For privacy questions, contact care@anisheels.com.' },
    ],
  },
  terms: {
    title: 'Terms of Service',
    intro: 'ANISHEELS Collection is presented here as a demonstration storefront. Product availability, payments, and fulfilment are simulated.',
    sections: [
      { heading: 'Demo orders', text: 'Placing an order demonstrates the checkout workflow. No live charge is made and no physical shipment is created by the demo.' },
      { heading: 'Product information', text: 'Prices, descriptions, ratings, and delivery estimates are demonstration content and may not represent a live commercial offer.' },
      { heading: 'Acceptable use', text: 'Do not attempt to access another customer’s order, alter administrative data without authorization, or disrupt the service.' },
    ],
  },
  'gift-cards': {
    title: 'Gift Cards',
    intro: 'Give someone the freedom to choose their next pair. Digital gift-card fulfilment is not enabled in this demo.',
    sections: [
      { heading: 'Request a gift card', text: 'Email care@anisheels.com with the requested value and recipient details for assistance.' },
      { heading: 'Demo availability', text: 'Gift cards are informational only in this version and cannot be purchased or redeemed at checkout.' },
    ],
  },
};

export default function InfoPage() {
  const { topic = '' } = useParams();
  const page = topics[topic];

  if (!page) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="font-heading text-3xl font-bold text-ink">Information not found</h1>
        <Link to="/shop" className="btn-primary">Back to Shop</Link>
      </div>
    );
  }

  return (
    <div className="bg-cream pb-20 pt-10">
      <section className="bg-mint-light py-14 sm:py-18">
        <div className="container-luxe">
          <Link to="/" className="inline-flex items-center gap-2 font-btn text-[11px] uppercase tracking-[0.16em] text-mint-dark/60 transition hover:text-mint-dark">
            <ArrowLeft size={14} /> Back to store
          </Link>
          <h1 className="mt-6 font-heading text-4xl font-bold text-mint-dark sm:text-5xl">{page.title}</h1>
          <p className="mt-4 max-w-2xl font-body text-sm leading-relaxed text-mint-dark/75">{page.intro}</p>
        </div>
      </section>
      <div className="container-luxe mt-10 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          {page.sections.map((section) => (
            <section key={section.heading} className="rounded-4xl bg-white p-6 shadow-luxe-sm sm:p-7">
              <h2 className="font-heading text-xl font-semibold text-ink">{section.heading}</h2>
              <p className="mt-3 font-body text-sm leading-relaxed text-ink/65">{section.text}</p>
            </section>
          ))}
        </div>
        <aside className="h-fit rounded-4xl bg-mint-dark p-6 text-white lg:sticky lg:top-28">
          <Mail size={24} className="text-gold" />
          <h2 className="mt-4 font-heading text-xl font-semibold">Need more help?</h2>
          <p className="mt-2 font-body text-sm text-white/70">Our care team can help with orders, sizing, and product questions.</p>
          <a href="mailto:care@anisheels.com" className="btn-gold mt-5 w-full">Email Care</a>
        </aside>
      </div>
    </div>
  );
}
