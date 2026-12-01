

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from 'react-hot-toast';
import { AppContextProvider } from "@/context/contextProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Survey Map",
  description: "Interactive mapping application for field survey data",
  icons: {
    icon: [
      // Basic favicon
      { url: "/favicon.ico" },
      // 32x32 PNG
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      // 16x16 PNG
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    // Apple touch icon
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
    // Android Chrome icons
    other: [
      {
        rel: "android-chrome-192x192",
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
      },
      {
        rel: "android-chrome-512x512",
        url: "/android-chrome-512x512.png",
        sizes: "512x512",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AppContextProvider>
          {children}
          <Toaster position="top-right" containerClassName="app-toaster" />
        </AppContextProvider>
      </body>
    </html>
  );
}