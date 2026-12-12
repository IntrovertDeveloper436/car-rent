import { Suspense } from "react";
import type { Metadata } from "next";
import { InstagramPromoModal } from "@/components/InstagramPromoModal";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Turboselfdrive — DRIVE YOURSELF | Self-Drive Car Rentals in Balasore",
  description:
    "Turboselfdrive is a premium self-drive car rental brand in Balasore, Odisha. Explore our fleet, submit booking requests online, and drive your way.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#050505] font-sans text-white selection:bg-[#39FF14] selection:text-black">
        <AuthProvider>
          {children}
          <Suspense fallback={null}>
            <InstagramPromoModal />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
