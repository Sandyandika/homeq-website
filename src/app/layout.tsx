import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HomeQ — Find Your Place | by Times Property",
  description:
    "Portal properti terintegrasi HomeQ by Times Property untuk pencarian properti dijual dan disewa, simulasi KPR, kalkulator DP, serta program HOMEQ REWARDS.",
  icons: {
    icon: "/homeq-logo.png",
    shortcut: "/homeq-logo.png",
    apple: "/homeq-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={poppins.variable}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
