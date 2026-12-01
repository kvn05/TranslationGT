import type { Metadata } from 'next';
import {
  JetBrains_Mono,
  Noto_Sans_Gujarati,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-sans-ui',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const notoSansGujarati = Noto_Sans_Gujarati({
  variable: '--font-gujarati',
  subsets: ['gujarati', 'latin'],
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono-ui',
  subsets: ['latin'],
  weight: ['400', '500'],
});

export const metadata: Metadata = {
  title: 'Anuvad — Gujarati Translation Reviewer & Enhancer',
  description:
    'Minimalist side-by-side Gujarati translation reviewer with AI proofreading, word-level diffing, multi-page organization, and .docx export.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${notoSansGujarati.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8F9FA] text-[#111827] font-sans selection:bg-slate-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
