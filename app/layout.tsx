import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

export const metadata = {
  title: 'ContractGuardian',
  description: 'AI-Powered Contract Analyzer',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
    <html lang="en">
    <body>{children}</body>
    </html>
    </ClerkProvider>
  );
}
