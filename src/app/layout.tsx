import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { AuthModal } from "@/components/auth/AuthModal";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { MobileStickyCartBar } from "@/components/cart/MobileStickyCartBar";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MuscleBuddy | Protein-Rich Meals & Healthy Bowls Near IIT Patna",
    template: "%s | MuscleBuddy",
  },
  description:
    "Healthy, delicious, protein-rich meals and fresh bowls crafted near IIT Patna Main Gate 1, Bihar. Order online for pickup or campus delivery.",
  keywords: [
    "MuscleBuddy",
    "healthy food IIT Patna",
    "protein bowls Bihta",
    "fitness meals Bihar",
    "Choco Comfort Bowl",
  ],
  openGraph: {
    title: "MuscleBuddy | Fuel Your Body. Feed Your Goals.",
    description:
      "Healthy, delicious and protein-rich meals crafted to support your fitness journey near IIT Patna Main Gate 1.",
    type: "website",
    locale: "en_IN",
    siteName: "MuscleBuddy",
  },
  twitter: {
    card: "summary_large_image",
    title: "MuscleBuddy | Good Food. Stronger You.",
    description:
      "Fresh, protein-rich bowls and healthy meals near IIT Patna Main Gate 1.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-mb-cream text-mb-charcoal font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-mb-forest focus:text-mb-white focus:font-heading focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <CartProvider>
            {children}
            <CartDrawer />
            <MobileStickyCartBar />
            <AuthModal />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
