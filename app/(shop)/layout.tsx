import CartDrawer from "../components/cart/CartDrawer";
import { CartProvider } from "../components/cart/CartProvider";
import Footer from "../components/Footer";
import Header from "../components/Header";
import { getCatalog, getSiteContent } from "../lib/server/data";

// Layout for the public store pages (home, collections, products).
export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [{ contact }, { collections }] = await Promise.all([getSiteContent(), getCatalog()]);

  return (
    <CartProvider whatsapp={contact.whatsapp}>
      <Header
        announcement={contact.announcement}
        phones={contact.phones}
        collections={collections.map((c) => ({ slug: c.slug, name: c.name }))}
      />
      <main className="flex-1 bg-white">{children}</main>
      <Footer contact={contact} />
      <CartDrawer />

      {/* Floating WhatsApp button */}
      <a
        href={`https://wa.me/${contact.whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-2xl text-white shadow-xl hover:bg-green-600"
      >
        💬
      </a>
    </CartProvider>
  );
}
