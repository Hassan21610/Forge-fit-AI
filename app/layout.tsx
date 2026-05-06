import type { Metadata } from "next";
import { AppDataSync } from "@/components/AppDataSync";
import "./globals.css";

export const metadata: Metadata = {
  title: "ForgeFit AI | Real-Time AI Form Correction",
  description:
    "A webcam-powered AI fitness coach for pose detection, form correction, rep counting, and progress tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppDataSync />
        {children}
      </body>
    </html>
  );
}
