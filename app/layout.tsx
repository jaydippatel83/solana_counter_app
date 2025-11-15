import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solana Counter App",
  description: "Interact with a Solana counter program",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

