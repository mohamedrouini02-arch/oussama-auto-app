import AuthGuard from "@/components/AuthGuard";
import ServiceWorkerUnregister from "@/components/ServiceWorkerUnregister";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from '@/context/LanguageContext';
import type { Metadata, Viewport } from "next";
import { Archivo, Readex_Pro } from "next/font/google";
import "./globals.css";

const text = Readex_Pro({ subsets: ["arabic", "latin", "latin-ext"], variable: "--font-text" });
const wide = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-wide" });

export const metadata: Metadata = {
  title: 'Oussama Auto',
  description: 'Leads, sold cars, stock and shipments',
  icons: {
    icon: '/favicon.png',
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Oussama Auto',
  },
};

export const viewport: Viewport = {
  themeColor: '#f3f5f6',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${text.variable} ${wide.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <LanguageProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem={false}
            disableTransitionOnChange
          >
            <ServiceWorkerUnregister />
            <AuthGuard>
              {children}
            </AuthGuard>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
