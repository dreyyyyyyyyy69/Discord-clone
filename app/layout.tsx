import type {Metadata} from 'next';
import './globals.css'; // Global styles
import FirebaseSetup from '@/components/FirebaseSetup';

export const metadata: Metadata = {
  title: 'My Google AI Studio App',
  description: 'My Google AI Studio App',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        {children}
        <FirebaseSetup />
      </body>
    </html>
  );
}
