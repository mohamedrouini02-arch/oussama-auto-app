import AuthGuard from "@/components/AuthGuard";
import ServiceWorkerUnregister from "@/components/ServiceWorkerUnregister";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from '@/context/LanguageContext';
import type { Metadata, Viewport } from "next";
import { Alexandria, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const heading = Alexandria({ subsets: ["arabic", "latin"], variable: "--font-heading" });
const body = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-text",
});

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
  themeColor: '#17191c',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`} suppressHydrationWarning>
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
