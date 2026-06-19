import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ParkToken 관리사무소',
  description: 'ParkToken 관리사무소 관리자 포털',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
