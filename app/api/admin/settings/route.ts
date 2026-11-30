import { adminRoute, fail, json, readJson } from "../../../lib/server/api";
import { connectDb } from "../../../lib/server/db";
import { TAGS } from "../../../lib/server/data";
import { SettingsModel } from "../../../lib/server/models";
import { refresh } from "../../../lib/server/resources";
import * as v from "../../../lib/server/validate";

// PUT /api/admin/settings  { contact: {...} }  or  { billSettings: {...} }
export const PUT = adminRoute(async (req) => {
  const body = (await readJson(req)) as { contact?: unknown; billSettings?: unknown };
  await connectDb();

  if (body.contact !== undefined) {
    const contact = v.contact(body.contact);
    await SettingsModel.updateOne({ _id: "site" }, { $set: { contact } }, { upsert: true });
    refresh(TAGS.site);
    return json(contact);
  }
  if (body.billSettings !== undefined) {
    const billSettings = v.billSettings(body.billSettings);
    await SettingsModel.updateOne({ _id: "site" }, { $set: { billSettings } }, { upsert: true });
    return json(billSettings);
  }
  return fail("Nothing to update", 400);
});
