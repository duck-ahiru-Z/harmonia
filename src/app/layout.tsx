import { Suspense } from "react";
import AhiruAnalytics from "./AhiruAnalytics";
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Harmonia MVP',
  description: 'Harmonia Frontend MVP - Architectural Minimalism',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="font-sans bg-[#F9F9F9] text-[#1A1A1A] antialiased min-h-screen flex flex-col">
        {children}
        <Suspense fallback={null}><AhiruAnalytics /></Suspense>
      </body>
    </html>
  );
}
