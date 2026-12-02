"use client";

import { createContext, useContext, useMemo } from "react";
import { getDict, localePath, type Dict, type Lang } from "./index";

type LangValue = { lang: Lang; t: Dict; lp: (path: string) => string; rtl: boolean };

const LangContext = createContext<LangValue>({
  lang: "en",
  t: getDict("en"),
  lp: (p) => p,
  rtl: false,
});

// Gives client components the store language: text (t), link helper (lp) and direction.
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const value = useMemo<LangValue>(
    () => ({ lang, t: getDict(lang), lp: (p) => localePath(lang, p), rtl: lang === "ur" }),
    [lang],
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
