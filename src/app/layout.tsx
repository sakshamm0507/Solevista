import type { Metadata, Viewport } from 'next';
import { Inter, Newsreader } from 'next/font/google';
import { EnquiryProvider } from '@/components/EnquiryProvider.tsx';
import { EnquiryDrawer } from '@/components/EnquiryDrawer.tsx';
import { Footer } from '@/components/Footer.tsx';
import { Masthead } from '@/components/Masthead.tsx';
import { Toast } from '@/components/Toast.tsx';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/tailwind.css';

/* Two families, two weights, latin subset, woff2, swap. Four files total —
   the whole font budget from section 13. next/font preloads both. */
const display = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal'],
  variable: '--font-display',
  display: 'swap',
});

const ui = Inter({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-ui',
  display: 'swap',
});

const BRAND = process.env.BRAND_NAME || 'Solevista';
const FOUNDED = process.env.BRAND_FOUNDED || '1936';

export const metadata: Metadata = {
  title: {
    default: `${BRAND} — leather footwear, made to be resoled`,
    template: `%s · ${BRAND}`,
  },
  description:
    'Goodyear-welted, Blake-stitched and hand-sewn leather footwear from Northampton, Florence and Almansa. Browse the catalogue and enquire by WhatsApp or email.',
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  openGraph: { type: 'website', siteName: BRAND },
};

export const viewport: Viewport = {
  themeColor: '#451322',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable}`}>
      <body>
        <EnquiryProvider>
          <a href="#main" className="skip-link">Skip to content</a>
          <Masthead brand={BRAND} />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer brand={BRAND} founded={FOUNDED} />
          <EnquiryDrawer brand={BRAND} />
          <Toast />
        </EnquiryProvider>
      </body>
    </html>
  );
}
