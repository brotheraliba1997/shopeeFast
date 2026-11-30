// MongoDB connection (Mongoose). Reads settings from .env.local:
//   MONGODB_URI   — connection string (switch to the client's DB by changing only this)
//   MONGODB_DB    — database name (default "shopeefast")

import mongoose from "mongoose";
import { ensureSetup } from "./setup";

export const isDbConfigured = () => Boolean(process.env.MONGODB_URI);

type Cache = { conn: Promise<typeof mongoose> | null; setup: Promise<void> | null };
const g = globalThis as typeof globalThis & { _mongo?: Cache };
const cache: Cache = (g._mongo ??= { conn: null, setup: null });

export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new DbNotConfiguredError();

  if (!cache.conn) {
    cache.conn = mongoose
      .connect(uri, {
        // MONGODB_DB overrides the database name in the URI; without either, "shopeefast" is used.
        dbName: process.env.MONGODB_DB || dbNameFromUri(uri) || "shopeefast",
        serverSelectionTimeoutMS: 10000,
      })
      .catch((err) => {
        cache.conn = null; // allow retry on next request
        throw err;
      });
  }
  const conn = await cache.conn;

  // First-time setup (default data + first admin) runs once per server process.
  if (!cache.setup) {
    cache.setup = ensureSetup().catch((err) => {
      cache.setup = null;
      throw err;
    });
  }
  await cache.setup;
  return conn;
}

function dbNameFromUri(uri: string) {
  const m = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/);
  return m ? decodeURIComponent(m[1]) : undefined;
}

export class DbNotConfiguredError extends Error {
  constructor() {
    super("Database is not configured. Add MONGODB_URI to .env.local and restart the server.");
  }
}
