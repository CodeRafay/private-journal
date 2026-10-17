import type { Metadata } from 'next';
import { Geist, Newsreader, Literata, JetBrains_Mono, Patrick_Hand, Kalam, Caveat, Noto_Nastaliq_Urdu } from 'next/font/google';
import { applyPrefsScript } from '@/lib/prefs';
import './globals.css';

// Only the two theme defaults preload; the others download when a user picks them.
const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const newsreader = Newsreader({ subsets: ['latin'], variable: '--font-newsreader' });
const literata = Literata({ subsets: ['latin'], variable: '--font-literata', preload: false });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', preload: false });
const patrick = Patrick_Hand({ subsets: ['latin'], weight: '400', variable: '--font-patrick', preload: false });
const kalam = Kalam({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-kalam', preload: false });
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat', preload: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ['arabic'], variable: '--font-nastaliq', preload: false });

const fontVars = [geist, newsreader, literata, jetbrains, patrick, kalam, caveat, nastaliq].map((f) => f.variable).join(' ');

export const metadata: Metadata = {
  title: 'Raazdaan — Private Journal',
  applicationName: 'Raazdaan',
  description: 'Raazdaan (راز دان, "keeper of secrets") is a PIN-locked private journal. Write private entries and share selected ones with a read-only viewer.',
  // Each deployment is someone's personal journal: keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme/data-font are set by the inline script before hydration, hence suppressHydrationWarning.
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyPrefsScript }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
