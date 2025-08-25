import type { Metadata } from "next";
import "./globals.css";
import React from "react";
import { ReactQueryProvider } from "@/components/providers/react-query-provider";

export const metadata: Metadata = {
  title: "Interview Insights — AI-ish feedback demo",
  description: "Upload an interview recording or transcript and get instant, structured feedback for both sides."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ReactQueryProvider>
          {children}
        </ReactQueryProvider>
      </body>
    </html>
  );
}
