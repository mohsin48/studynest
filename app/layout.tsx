import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StudyNest | Your Student Workspace",
  description: "A simple all-in-one workspace for students.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}