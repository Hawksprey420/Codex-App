import type {Metadata} from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';

// Choose the authentication provider at request time, before legacy pages render.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Codex | Organizational Inventory',
  description: 'A modern inventory management system for organizations.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {process.env.CODEX_AUTH_MODE === 'workspace' ? children : (
            <FirebaseClientProvider>{children}</FirebaseClientProvider>
          )}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
