import Link from "next/link";
import { ALL_PRODUCTS_SLUG } from "../data/catalog";
import { getDict, localePath, type Dict, type Lang } from "../i18n";
import type { ContactSettings } from "../lib/types";
import { BoxIcon, HeadsetIcon, MailIcon, PhoneIcon, PinIcon, ShieldIcon, TruckIcon } from "./icons";

const usefulLinks = (t: Dict, lang: Lang) => [
  { label: t.home, href: localePath(lang, "/") },
  { label: t.allProducts, href: localePath(lang, `/collections/${ALL_PRODUCTS_SLUG}`) },
  { label: t.ourClients, href: localePath(lang, "/#clients") },
  { label: t.contactUs, href: "#contact" },
  { label: t.myAccount, href: "/login" },
];

function FeatureStrip({ t }: { t: Dict }) {
  const icons = [TruckIcon, BoxIcon, HeadsetIcon, ShieldIcon];
  const features = t.features.map((f, i) => ({ ...f, Icon: icons[i] }));
  return (
    <div className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-6 lg:grid-cols-4">
        {features.map(({ Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3">
            <Icon className="h-9 w-9 shrink-0 text-slate-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-900">{title}</p>
              <p className="text-xs text-slate-500">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Footer({
  contact,
  collections,
  lang,
}: {
  contact: ContactSettings;
  collections: { slug: string; name: string }[];
  lang: Lang;
}) {
  const t = getDict(lang);
  const { branches } = contact;
  const socials = contact.socials.filter((s) => s.url.trim() && s.url !== "#");
  const firstAddress = branches[0]?.address;

  return (
    <footer id="contact">
      <FeatureStrip t={t} />

      <div className="bg-brand-800 text-brand-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-2xl font-extrabold" dir="ltr">
              <span className="text-white">KTM</span>{" "}
              <span className="text-orange-400">Traders</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-brand-100">
              {t.footerAbout}
            </p>
            <ul className="mt-5 space-y-2.5 text-sm">
              {contact.phones.length > 0 && (
                <li className="flex items-start gap-2.5">
                  <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span dir="ltr">{contact.phones.join(", ")}</span>
                </li>
              )}
              {contact.email && (
                <li className="flex items-start gap-2.5">
                  <MailIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <a href={`mailto:${contact.email}`} className="hover:text-white hover:underline">{contact.email}</a>
                </li>
              )}
              {firstAddress && (
                <li className="flex items-start gap-2.5">
                  <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  {firstAddress}
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {socials.map((s) => (
                  <a
                    key={s.name}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded bg-white/10 px-2.5 py-1 font-semibold hover:bg-white hover:text-brand-800"
                  >
                    {s.name}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold text-white">{t.usefulLinks}</h3>
            <ul className="space-y-2 text-sm">
              {usefulLinks(t, lang).map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="hover:text-white hover:underline">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold text-white">{t.topCategories}</h3>
            <ul className="space-y-2 text-sm">
              {collections
                .filter((c) => c.slug !== ALL_PRODUCTS_SLUG)
                .slice(0, 8)
                .map((c) => (
                  <li key={c.slug}>
                    <Link href={localePath(lang, `/collections/${c.slug}`)} className="hover:text-white hover:underline">{c.name}</Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold text-white">{t.ourLocations}</h3>
            <ul className="space-y-3 text-sm">
              {branches.map((b) => (
                <li key={b.id}>
                  <p className="font-semibold text-white">{b.name}</p>
                  <p className="text-brand-100">
                    {b.mapUrl ? (
                      <a href={b.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
                        {b.address}
                      </a>
                    ) : (
                      b.address
                    )}
                  </p>
                  {b.phone && <p className="text-brand-100"><span dir="ltr">{b.phone}</span></p>}
                </li>
              ))}
              {contact.supportHours && <li className="font-semibold text-orange-300">{contact.supportHours}</li>}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-brand-100 sm:flex-row">
            <p>{t.rights}</p>
            <div className="flex gap-2 font-bold">
              <span className="rounded bg-white px-2 py-0.5 text-blue-900">VISA</span>
              <span className="rounded bg-white px-2 py-0.5 text-red-600">Mastercard</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
