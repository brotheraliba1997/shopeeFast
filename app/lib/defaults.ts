import { defaultCatalog } from "../data/catalog";
import { announcement, branches, contact, defaultBillSettings, heroSlides, socials } from "../data/home";
import type { Banner, BillSettings, ContactSettings, SiteContent } from "./types";

// Default content: used to fill a brand-new database, and when no database is configured.

export const defaultBanners = (): Banner[] => heroSlides.map((s, i) => ({ ...s, id: `b${i + 1}`, active: true }));

export const defaultContact = (): ContactSettings => ({
  phones: [...contact.phones],
  whatsapp: contact.whatsapp,
  email: contact.email,
  supportHours: contact.supportHours,
  announcement,
  branches: branches.map((b, i) => ({ id: `br${i + 1}`, ...b })),
  socials: socials.map((s) => ({ ...s })),
});

export const defaultBills = (): BillSettings => ({ ...defaultBillSettings });

export const defaultSiteContent = (): SiteContent => ({ banners: defaultBanners(), contact: defaultContact() });

export { defaultCatalog };
