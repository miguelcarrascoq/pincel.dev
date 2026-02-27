import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "pincel.dev",
  description: "Just draw it!",
  openGraph: {
    title: "pincel.dev",
    description: "Just draw it!",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "pincel.dev",
    description: "Just draw it!",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <Script
          id="excalidraw-asset-path"
          strategy="beforeInteractive"
        >
          {`window["EXCALIDRAW_ASSET_PATH"] = typeof location !== "undefined" ? location.origin : "/";`}
        </Script>
      </head>
      <body>{children}</body>
    </html>
  );
}
