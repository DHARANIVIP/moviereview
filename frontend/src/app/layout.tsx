import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { ReviewProvider } from "@/context/ReviewContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "CineMood — Editorial Movie Review Sentiment Intelligence",
  description:
    "A cinematic editorial analytics platform for exploring, analyzing, and auditing movie review sentiment.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('cinemood-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = (stored === 'dark' || stored === 'light') ? stored : (prefersDark ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <style>{`:root{--font-inter:'Inter',system-ui,-apple-system,sans-serif;--font-playfair:'Playfair Display',Georgia,serif;}`}</style>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#EAB54A]/30 selection:text-[#151719] dark:selection:text-[#F5F3EE]">
        <ThemeProvider>
          <ReviewProvider>
            <AppShell>{children}</AppShell>
          </ReviewProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
