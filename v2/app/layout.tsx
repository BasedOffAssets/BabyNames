import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Locker — Avatar Studio",
  description: "Build a look. Make it yours.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/mark.svg", apple: "/icon-192.png" },
};
export const viewport = { themeColor: "#101011", viewportFit: "cover" };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
