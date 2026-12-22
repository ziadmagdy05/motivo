import type { Metadata } from "next";
import "./globals.css";
import "./motivo-final.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "MOTIVO | Drive on your terms",
  description: "Discover your next premium rental vehicle.",
  applicationName: "MOTIVO",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Navbar />

        {children}

        <footer className="footer">
          <strong>MOTIVO.</strong>
          <span>CAR RENTAL, REDEFINED.</span>
          
        </footer>
      </body>
    </html>
  );
}

