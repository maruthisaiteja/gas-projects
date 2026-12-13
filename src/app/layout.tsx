import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Newsreader } from 'next/font/google';
import gsaData from '@/data/gsa.json';
import './globals.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
  display: 'swap',
});

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
});

const SITE_TITLE = 'GSA PROJECTS | Civil Construction, Highways, PEB & Heavy Machinery — Andhra Pradesh';
const SITE_DESC =
  'GSA PROJECTS — An ISO 9001:2015, 14001:2015, 45001:2018 Certified Company. Civil engineering, earthwork, national highways & bridges, industrial PEB steel, and heavy equipment across Vijayawada and Challapalli.';

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESC,
  metadataBase: new URL('https://gsaprojects.in'),
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESC,
    type: 'website',
    locale: 'en_IN',
    siteName: 'GSA PROJECTS',
    images: [
      {
        url: '/posters/c1-first.jpg',
        width: 1920,
        height: 1080,
        alt: 'GSA PROJECTS — Engineering Excellence. Structuring the Future.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESC,
    images: ['/posters/c1-first.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#0F6A31',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness', 'GeneralContractor'],
    name: gsaData.company.name,
    description: `${gsaData.company.certificationLine}. ${gsaData.company.tagline}`,
    url: 'https://gsaprojects.in',
    logo: 'https://gsaprojects.in/logo.png',
    foundingDate: String(gsaData.company.establishedYear),
    telephone: gsaData.company.contact.phones.map((p) => p.tel),
    email: gsaData.company.contact.emails[0],
    sameAs: [gsaData.company.social.instagram, gsaData.company.social.maps],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:30',
        closes: '19:30',
      },
    ],
    address: gsaData.company.contact.offices.map((office) => ({
      '@type': 'PostalAddress',
      streetAddress: office.address,
      addressRegion: 'Andhra Pradesh',
      addressCountry: 'IN',
    })),
  };

  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${geist.variable} ${geistMono.variable}`}
    >
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-[#14532D] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
