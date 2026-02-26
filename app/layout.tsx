import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "pincel.dev",
  description: "Excalidraw - pincel.dev",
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
