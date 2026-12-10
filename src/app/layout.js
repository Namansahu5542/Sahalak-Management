import "./globals.css";

export const metadata = {
  title: "Sahalak — Find trusted help for every shift",
  description: "Connect market businesses with nearby workers for short shifts and longer roles.",
  icons: { icon: "/brand/sahalak-logo-v2.svg", apple: "/brand/sahalak-logo-v2.svg" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
