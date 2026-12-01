import "./globals.css";

export const metadata = {
  title: "Sahalak — Find trusted help for every shift",
  description: "Connect market businesses with nearby workers for short shifts and longer roles.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
