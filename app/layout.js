import "./globals.css";

export const metadata = {
  title: "Uncle's Health, Beauty & Gadgets Store",
  description: "Fast delivery from Nairobi CBD & Thika",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
