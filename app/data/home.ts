// Site-wide content (header, hero, reviews, footer). Products & collections live in catalog.ts.

export const contact = {
  phones: ["0300-4133448", "0323-4133445"],
  whatsapp: "923234133445",
  email: "info@shopeefast.com.pk",
  supportHours: "Available 24/7",
};

// Social links — replace "#" with the real page URLs.
export const socials = [
  { name: "Facebook", url: "#" },
  { name: "Instagram", url: "#" },
  { name: "TikTok", url: "#" },
  { name: "YouTube", url: "#" },
];

export const announcement =
  "CUSTOM PRINTING • BULK ORDERS • WHOLESALE RATES • NATIONWIDE DELIVERY - CONTACT +92 323 4133445";

type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

export const navMenu: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Products",
    href: "/collections/customized-gifts-products",
    children: [
      { label: "Drinkware & Essentials", href: "/collections/drinkware-collection" },
      { label: "Apparel & Bags", href: "/collections/custom-apparel-bags" },
      { label: "Corporate Stationery", href: "/collections/corporate-stationery" },
      { label: "Home & Office Decor", href: "/collections/custom-home-office-decor" },
      { label: "Keychains", href: "/collections/custom-corporate-keychains" },
      { label: "Corporate Gifting", href: "/collections/corporate-gift-boxes" },
      { label: "Heat Press Machines", href: "/collections/printing-machinery-material" },
    ],
  },
  {
    label: "About Us",
    href: "#",
    children: [
      { label: "Our CEO's Message", href: "#" },
      { label: "Mission", href: "#" },
      { label: "Vision", href: "#" },
      { label: "The Legacy", href: "#" },
    ],
  },
  { label: "Our Clients", href: "/#clients" },
  { label: "Contact", href: "#contact" },
];

export const heroSlides = [
  {
    title: "Corporate Gift Boxes",
    subtitle: "Polo shirts, drinkware, caps, mugs & stationery — branded with your logo.",
    cta: "Shop Gift Boxes",
    href: "/collections/corporate-gift-boxes",
    bg: "from-blue-900 via-blue-700 to-sky-500",
    icon: "🎁",
  },
  {
    title: "Custom Branded Apparel",
    subtitle: "Polo shirts & caps printed for your team, event or brand.",
    cta: "Shop Apparel",
    href: "/collections/custom-apparel-bags",
    bg: "from-indigo-900 via-indigo-700 to-blue-500",
    icon: "👕",
  },
  {
    title: "Promotional Products",
    subtitle: "Thermos bottles, notebooks, pens and keychains at wholesale rates.",
    cta: "Explore Products",
    href: "/collections/customized-gifts-products",
    bg: "from-slate-900 via-blue-800 to-cyan-500",
    icon: "🖊️",
  },
  {
    title: "Printing Machines",
    subtitle: "UV printers, heat presses & sublimation machines — start your own business.",
    cta: "View Machines",
    href: "/collections/printing-machinery-material",
    bg: "from-sky-900 via-sky-700 to-teal-500",
    icon: "🖨️",
  },
  {
    title: "Bulk Branding",
    subtitle: "Custom merchandise in bulk with nationwide delivery.",
    cta: "Get a Quote",
    href: "#contact",
    bg: "from-blue-950 via-blue-800 to-indigo-500",
    icon: "📦",
  },
];

export const trending = [
  { label: "Diary", href: "/collections/corporate-stationery" },
  { label: "Water Bottle", href: "/collections/drinkware-collection" },
  { label: "Gift Box", href: "/collections/corporate-gift-boxes" },
  { label: "Mug", href: "/collections/drinkware-collection" },
  { label: "Keychain", href: "/collections/custom-corporate-keychains" },
  { label: "Tumbler", href: "/collections/drinkware-collection" },
];

export const reviews = [
  { name: "Ch. M. Usman", text: "Excellent print quality and the branding came out exactly as we wanted. Highly recommended!" },
  { name: "Muhammad Hassan", text: "Ordered corporate gift boxes in bulk — delivered on time and packed beautifully." },
  { name: "Sarah Khan", text: "Very professional team. The custom mugs and diaries impressed our clients." },
  { name: "Bilal Khan", text: "Best wholesale rates for bulk orders. Will definitely order again." },
];

export const clients = [
  "Huawei", "vivo", "Telenor", "Punjab Colleges", "Client 5", "Client 6",
  "Client 7", "Client 8", "Client 9", "Client 10", "Client 11", "Client 12",
];

// Default invoice / company details (first-time setup; editable in the dashboard).
export const defaultBillSettings = {
  companyName: "ShopeeFast Print Solutions",
  tagline: "Custom Printing • Corporate Gifts • Bulk Orders",
  address: "Head Office: Chauburji, Lahore",
  phone: "0300-4133448 | 0323-4133445",
  email: "info@shopeefast.com.pk",
  terms: "Goods once printed with custom branding cannot be returned. Delivery time starts after design approval.",
  footer: "Thank you for your business!",
};

export const branches = [
  { name: "Head Office", address: "Chauburji, Lahore" },
  { name: "Lahore Branch", address: "Nisbat Road, Lahore" },
  { name: "Rawalpindi Branch", address: "Satellite Town, Rawalpindi" },
];
