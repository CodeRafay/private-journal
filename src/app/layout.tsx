import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Raazdaan — Private Journal',
  applicationName: 'Raazdaan',
  description: 'Raazdaan (راز دان, "keeper of secrets") is a PIN-locked private journal. Write private entries and share selected ones with a read-only viewer.',
  // Each deployment is someone's personal journal: keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}
