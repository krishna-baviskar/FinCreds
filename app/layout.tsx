import "./globals.css";
import { config } from "@/lib/config";
export const dynamic = "force-dynamic";
export const metadata = {
  title: config.name + " | " + config.description,
  description: "Explore educational credit scenarios in India with FinCreds.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        <footer className="text-center py-6 text-sm text-teal-900">
          {config.name} · {config.description}
        </footer>
      </body>
    </html>
  );
}
