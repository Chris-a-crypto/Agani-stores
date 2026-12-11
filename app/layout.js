import './globals.css';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/Navbar';

export const metadata = {
  title: 'Agani Stores | Skincare & Wellness',
  description: 'Shop authentic skincare and wellness products with fast delivery across Kenya.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen animate-blue-bg text-slate-900 antialiased">
        <CartProvider>
          <Navbar />
          <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
        </CartProvider>
      </body>
    </html>
  );
}
