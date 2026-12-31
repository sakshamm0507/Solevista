import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { SOURCE } from '@/lib/catalog.ts';
import styles from '../../editorial.module.css';

interface Doc { title: string; lede: string; sections: { heading: string; body: string[] }[] }

const SAMPLE_DOCS: Record<string, Doc> = {
  shipping: {
    title: 'Shipping',
    lede: 'Everything is dispatched from the workshop that made it, which is why times differ by style.',
    sections: [
      { heading: 'Times', body: [
        'Northampton-made styles ship within two working days. Florence and Almansa ship within five.',
        'UK delivery is free and takes one to two working days once dispatched. Europe is £18 and three to five days. Rest of world is £35 and five to ten days.',
      ]},
      { heading: 'Duties', body: [
        'Orders outside the UK may attract import duty. We do not collect it in advance and cannot estimate it — your carrier will invoice you directly.',
      ]},
      { heading: 'Made to order', body: [
        'If a size is not in stock we will say so in our reply to your enquiry, along with the next production date. We never take payment against a date we are not confident in.',
      ]},
    ],
  },
  returns: {
    title: 'Returns',
    lede: 'Thirty days, unworn, in the box and the bags they arrived in.',
    sections: [
      { heading: 'The window', body: [
        'Thirty days from delivery. Try them on a carpeted floor — a sole that has been outside is a worn shoe and we cannot accept it.',
        'Return shipping is free within the UK. Elsewhere it is at your cost unless the fault is ours.',
      ]},
      { heading: 'Exchanges', body: [
        'Message us on WhatsApp before sending anything back. Nine times out of ten an exchange is a half size or a width change, and we can reserve the replacement while your pair is in transit.',
      ]},
      { heading: 'Faults', body: [
        'Manufacturing faults are repaired or replaced at any point in the first two years, with no argument. Normal wear, water damage and heat damage are not faults — see the care notes.',
      ]},
    ],
  },
  privacy: {
    title: 'Privacy',
    lede: 'We hold a phone number, and only what you type in yourself.',
    sections: [
      { heading: 'What we store', body: [
        'Your mobile number, because it is how you sign in. Optionally your name, email address, usual size and width, if you enter them.',
        'Every enquiry you send, with the styles, sizes and any note you wrote. This is how we answer you and how your enquiry history works.',
        'Nothing else. There is no advertising pixel, no analytics vendor, and no third-party script on this site.',
      ]},
      { heading: 'WhatsApp', body: [
        'When you enquire on WhatsApp, the message is sent from your own WhatsApp account to ours. Meta processes it under their terms, not ours. We store our copy of the enquiry alongside the reference shown in the message.',
      ]},
      { heading: 'Deleting it', body: [
        'Message us and we will delete your account, your enquiry history and your number within seven days. There is no retention period we are obliged to keep them for.',
      ]},
    ],
  },
  terms: {
    title: 'Terms',
    lede: 'This site is a catalogue. It does not take payment and it does not form a contract.',
    sections: [
      { heading: 'Enquiries are not orders', body: [
        'Sending an enquiry does not reserve stock, fix a price, or create a sale. A sale exists only once we have confirmed availability and you have paid an invoice we have sent you directly.',
        'We confirm the price directly when replying to your enquiry. Special prices apply to larger sizes 11–16.',
      ]},
      { heading: 'Stock', body: [
        'Availability is confirmed when we reply to your enquiry.',
      ]},
      { heading: 'Photography', body: [
        'Leather varies. Colour on a screen is an approximation, and museum calf and shell cordovan vary pair to pair by design. If exact matching matters, tell us and we will photograph the specific pair before it ships.',
      ]},
    ],
  },
};

const REAL_DOCS: Record<string, Doc> = {
  shipping: {
    title: 'Shipping',
    lede: 'Ask us about delivery for the articles you are interested in.',
    sections: [{ heading: 'Delivery details', body: [
      'Send us your article numbers, sizes, quantities and delivery location by WhatsApp or email. We will confirm availability, delivery options and any charges when we reply.',
    ] }],
  },
  returns: {
    title: 'Returns',
    lede: 'Contact us about a return or exchange.',
    sections: [{ heading: 'Get in touch', body: [
      'Email solevista@gmail.com with your article number and the issue. We will explain the next steps for your purchase.',
    ] }],
  },
  privacy: {
    title: 'Privacy',
    lede: 'Contact Solevista with questions about your personal information.',
    sections: [{ heading: 'Your enquiries', body: [
      'If you contact us through WhatsApp or email, those services handle the message you send. For questions about information you have shared with Solevista, email solevista@gmail.com.',
    ] }],
  },
  terms: {
    title: 'Terms',
    lede: 'This site lets you enquire about footwear; it does not take payment.',
    sections: [{ heading: 'Enquiries', body: [
      'Adding an article to your cart and sending an enquiry does not place an order. We will confirm availability, pricing and delivery details when we reply.',
      'For sizes 11–16, special prices may apply. Ask us about the size and article you need.',
    ] }],
  },
};

const DOCS = SOURCE.origin === 'csv' ? REAL_DOCS : SAMPLE_DOCS;

export function generateStaticParams() {
  return Object.keys(DOCS).map((slug) => ({ slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const doc = DOCS[slug];
  return doc ? { title: doc.title, description: doc.lede } : { title: 'Not found' };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = DOCS[slug];
  if (!doc) notFound();

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: doc.title }]} />
        <h1 className="t-display-2">{doc.title}</h1>
        <p className={`t-body ${styles.lede}`}>{doc.lede}</p>
      </header>

      <div className={`${styles.body} prose`}>
        {doc.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          </section>
        ))}
      </div>
    </div>
  );
}
