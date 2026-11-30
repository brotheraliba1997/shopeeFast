import bcrypt from "bcryptjs";
import { defaultBanners, defaultBills, defaultCatalog, defaultContact } from "../defaults";
import { AdminModel, BannerModel, CollectionModel, ProductModel, SettingsModel } from "./models";

// Runs once per server start (from connectDb):
// 1. A brand-new database (no settings document yet) is filled with the default catalog,
//    banners and contact details. Existing data is never overwritten.
// 2. If there is no admin user yet, one is created from ADMIN_EMAIL / ADMIN_PASSWORD.
export async function ensureSetup() {
  const existing = await SettingsModel.exists({ _id: "site" });
  if (!existing) {
    // Safe to run again or in parallel (several server instances / build workers):
    // records that already exist (same slug / id) are skipped. The settings document
    // is written last and marks setup as done, so deleted items are never re-added later.
    const fill = (model: { insertMany(d: unknown[], o: object): Promise<unknown> }, docs: unknown[]) =>
      model.insertMany(docs, { ordered: false }).catch(ignoreDuplicates);
    await Promise.all([
      fill(ProductModel, defaultCatalog.products.map((p, i) => ({ ...p, order: i }))),
      fill(CollectionModel, defaultCatalog.collections.map((c, i) => ({ ...c, order: i }))),
      fill(BannerModel, defaultBanners().map((b, i) => ({ ...b, order: i }))),
    ]);
    await SettingsModel.updateOne(
      { _id: "site" },
      { $setOnInsert: { contact: defaultContact(), billSettings: defaultBills() } },
      { upsert: true },
    ).catch(ignoreDuplicates);
    console.log("[setup] Database filled with default store data.");
  }

  if ((await AdminModel.estimatedDocumentCount()) === 0) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) {
      console.warn("[setup] No admin user exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local and restart.");
      return;
    }
    if (password.length < 8) {
      console.warn("[setup] ADMIN_PASSWORD must be at least 8 characters — admin not created.");
      return;
    }
    const created = await AdminModel.create({ email, passwordHash: await bcrypt.hash(password, 12), name: "Admin" })
      .then(() => true)
      .catch((e) => (ignoreDuplicates(e), false));
    if (created) console.log(`[setup] Admin user created: ${email}`);
  }
}

// Duplicate-key errors (E11000) just mean another instance already inserted the record.
function ignoreDuplicates(err: unknown) {
  const e = err as { code?: number; writeErrors?: { code?: number; err?: { code?: number } }[] };
  const dupOnly =
    e?.code === 11000 ||
    (Array.isArray(e?.writeErrors) && e.writeErrors.every((w) => (w.code ?? w.err?.code) === 11000));
  if (!dupOnly) throw err;
}
