import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CartDrawer from "../../components/cart/CartDrawer";
import { CartProvider } from "../../components/cart/CartProvider";
import Footer from "../../components/Footer";
import Header from "../../components/Header";
import { dirOf, getDict, isLang, LANGS, localizeCatalog, localizeContact } from "../../i18n";
import { LangProvider } from "../../i18n/LangProvider";
import { getCatalog, getSiteContent } from "../../lib/server/data";

// Urdu font (Nastaliq), loaded by the browser only on /ur pages.
const URDU_FONT_CSS = "https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap";

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getDict(lang);
  return { title: t.siteTitle, description: t.siteDescription };
}

// Layout for the public store pages (home, collections, products) in English or Urdu.
export default async function ShopLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  const [site, catalog] = await Promise.all([getSiteContent(), getCatalog()]);
  const contact = localizeContact(site.contact, lang);
  const links = localizeCatalog(catalog, lang).collections.map((c) => ({ slug: c.slug, name: c.name }));
  const t = getDict(lang);

  return (
    <div
      lang={lang}
      dir={dirOf(lang)}
      className={`flex min-h-full flex-1 flex-col ${lang === "ur" ? "urdu" : ""}`}
    >
      {lang === "ur" && <link rel="stylesheet" href={URDU_FONT_CSS} precedence="default" />}
      <LangProvider lang={lang}>
        <CartProvider whatsapp={contact.whatsapp}>
          <Header
            announcement={contact.announcement}
            phones={contact.phones}
            whatsapp={contact.whatsapp}
            socials={contact.socials}
            collections={links}
          />
          <main className="flex-1 bg-white">{children}</main>
          <Footer contact={contact} collections={links} lang={lang} />
          <CartDrawer />

          {/* Floating WhatsApp button */}
          <a
            href={`https://wa.me/${contact.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.chatWhatsApp}
            className="fixed bottom-5 end-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-2xl text-white shadow-xl hover:bg-green-600"
          >
            💬
          </a>
        </CartProvider>
      </LangProvider>
    </div>
  );
}
