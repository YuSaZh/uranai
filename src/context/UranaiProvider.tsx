"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type {
  AiConfig,
  ClothDetailSettings,
  DeckDefinition,
  DeckId,
  DeckPoolConfig,
  Locale,
  ReadingRecord,
  ThemeId,
  ThemePreset,
  UserPreferences,
} from "@/types/tarot";
import { sanitizeDeckPool } from "@/lib/deck-pool";
import { DEFAULT_THEME_ID, getAllThemes, getThemeById } from "@/data/themes";
import { DEFAULT_DECK_ID, getAllDecks, getDeckById } from "@/data/decks";
import {
  getCustomClothById,
  getCustomCloths,
  getCustomDeckById,
  getCustomDecks,
  hydrateCustomAssets,
  subscribeCustomAssets,
} from "@/lib/custom-assets";
import {
  LOCALE_META,
  detectBrowserLocale,
  getQueryLocale,
  localizeDeck,
  localizeTheme,
  tr,
} from "@/lib/i18n";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_AI_CONFIG,
  DEFAULT_PREFS,
  deleteReadingFromCloud,
  getLocalDateKey,
  loadLocalAiConfig,
  loadLocalPrefs,
  loadLocalReadings,
  mergeReadingsLists,
  pushPrefsToCloud,
  pushReadingToCloud,
  saveLocalAiConfig,
  saveLocalPrefs,
  saveLocalReadings,
  sortReadingsDesc,
  syncFromCloud,
} from "@/lib/storage";

export type SyncState = "local" | "syncing" | "synced" | "error";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsConfirmation?: boolean;
}

export interface UranaiContextValue {
  locale: Locale;
  prefs: UserPreferences;
  theme: ThemePreset;
  deck: DeckDefinition;
  customDecks: DeckDefinition[];
  customCloths: ThemePreset[];
  allDecks: DeckDefinition[];
  allThemes: ThemePreset[];
  refreshCustomAssets: () => Promise<void>;
  aiConfig: AiConfig;
  readings: ReadingRecord[];
  hydrated: boolean;
  user: User | null;
  supabaseEnabled: boolean;
  syncState: SyncState;
  syncError: string | null;
  setLocale: (locale: Locale) => void;
  setThemeId: (themeId: ThemeId) => void;
  setDeckId: (deckId: DeckId) => void;
  updatePrefs: (patch: Partial<UserPreferences>) => void;
  updateClothDetail: (patch: Partial<ClothDetailSettings>) => void;
  updateDeckPool: (next: DeckPoolConfig) => void;
  setAiConfig: (next: AiConfig) => void;
  addReading: (record: ReadingRecord) => void;
  updateReading: (id: string, patch: Partial<ReadingRecord>) => void;
  deleteReading: (id: string) => void;
  importReadings: (incoming: ReadingRecord[]) => number;
  getTodayDailyReading: () => ReadingRecord | undefined;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const UranaiContext = createContext<UranaiContextValue | null>(null);

const DOCUMENT_TITLES: Record<Locale, string> = {
  zh: "Uranai · 星穹塔罗占卜殿",
  en: "Uranai · Celestial Tarot Sanctuary",
  ja: "Uranai · 星穹タロット神殿",
};

function getAccentContrast(theme: ThemePreset): string {
  if (
    theme.id === "parchment-linen" ||
    theme.id === "lunar-ink" ||
    (theme.isCustom && theme.isLight)
  ) {
    return "#faf6f0";
  }
  return "#120e07";
}

function localizeDeckWithCustom(
  rawDeck: DeckDefinition,
  locale: Locale
): DeckDefinition {
  if (!rawDeck.isCustom) {
    return localizeDeck(rawDeck, locale);
  }
  if (locale === "en" && rawDeck.nameEn) {
    return { ...rawDeck, nameZh: rawDeck.nameEn };
  }
  if (locale === "ja" && rawDeck.nameJa) {
    return { ...rawDeck, nameZh: rawDeck.nameJa };
  }
  return rawDeck;
}

function applyThemeToDocument(theme: ThemePreset): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", theme.id);
  root.setAttribute("data-light", theme.isLight ? "true" : "false");

  for (const [key, value] of Object.entries(theme.cssVars)) {
    root.style.setProperty(key, value);
  }
  root.style.setProperty("--accent-contrast", getAccentContrast(theme));

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta && theme.cssVars["--bg-base"]) {
    themeColorMeta.setAttribute("content", theme.cssVars["--bg-base"]);
  }
}

export function UranaiProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [detectedLocale, setDetectedLocale] = useState<Locale>("zh");
  const [queryOverrideLocale, setQueryOverrideLocale] = useState<
    Locale | undefined
  >(undefined);
  const [aiConfig, setAiConfigState] = useState<AiConfig>(DEFAULT_AI_CONFIG);
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [customVersion, setCustomVersion] = useState<number>(0);
  const [customAssetsReady, setCustomAssetsReady] = useState<boolean>(false);

  const [user, setUser] = useState<User | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("local");
  const [syncError, setSyncError] = useState<string | null>(null);

  const supabaseEnabled = isSupabaseConfigured();

  const locale: Locale = queryOverrideLocale ?? prefs.locale ?? detectedLocale;

  const prefsRef = useRef<UserPreferences>(prefs);
  const readingsRef = useRef<ReadingRecord[]>(readings);
  const userRef = useRef<User | null>(user);
  const localeRef = useRef<Locale>(locale);

  prefsRef.current = prefs;
  readingsRef.current = readings;
  userRef.current = user;
  localeRef.current = locale;

  const customDecks = useMemo(
    () => getCustomDecks().map((d) => localizeDeckWithCustom(d, locale)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customVersion, locale]
  );
  const customCloths = useMemo(
    () => getCustomCloths(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customVersion]
  );
  const allDecks = useMemo(
    () => getAllDecks().map((d) => localizeDeckWithCustom(d, locale)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customVersion, locale]
  );
  const allThemes = useMemo(
    () => getAllThemes().map((t) => localizeTheme(t, locale)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customVersion, locale]
  );

  const theme = useMemo(
    () => localizeTheme(getThemeById(prefs.themeId), locale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefs.themeId, locale, customVersion]
  );
  const deck = useMemo(
    () => localizeDeckWithCustom(getDeckById(prefs.deckId), locale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefs.deckId, locale, customVersion]
  );

  const refreshCustomAssets = useCallback(async (): Promise<void> => {
    await hydrateCustomAssets();
    setCustomAssetsReady(true);
    setCustomVersion((v) => v + 1);
  }, []);

  // Hydrate browser IndexedDB custom decks & custom cloths and subscribe to updates
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeCustomAssets(() => {
      if (!active) return;
      setCustomVersion((v) => v + 1);
    });

    void hydrateCustomAssets().finally(() => {
      if (!active) return;
      setCustomAssetsReady(true);
      setCustomVersion((v) => v + 1);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Apply CSS custom properties whenever theme changes
  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Keep <html lang> and document.title synced with active locale across streaming metadata & route changes
  useEffect(() => {
    if (typeof document === "undefined") return;

    const syncDocumentLocale = () => {
      const activeLocale = localeRef.current;
      const expectedLang = LOCALE_META[activeLocale].htmlLang;
      const expectedTitle = DOCUMENT_TITLES[activeLocale];
      if (document.documentElement.lang !== expectedLang) {
        document.documentElement.lang = expectedLang;
      }
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };

    syncDocumentLocale();
    const rafId = window.requestAnimationFrame(syncDocumentLocale);

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined" && document.head) {
      observer = new MutationObserver(() => {
        syncDocumentLocale();
      });
      observer.observe(document.head, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [locale, pathname]);

  const performCloudSync = useCallback(async (targetUser: User) => {
    setSyncState("syncing");
    setSyncError(null);
    try {
      const merged = await syncFromCloud(
        targetUser.id,
        prefsRef.current,
        readingsRef.current
      );
      setPrefs(merged.prefs);
      saveLocalPrefs(merged.prefs);
      setReadings(merged.readings);
      saveLocalReadings(merged.readings);
      setSyncState("synced");
    } catch (err) {
      setSyncState("error");
      setSyncError(
        err instanceof Error
          ? err.message
          : tr(
              localeRef.current,
              "云端同步失败，请稍后重试。",
              "Cloud sync failed. Please try again shortly.",
              "クラウド同期に失敗しました。しばらくしてからもう一度お試しください。"
            )
      );
    }
  }, []);

  // Hydrate local storage, resolve browser/query locale, and initialize Supabase auth session
  useEffect(() => {
    const initialPrefs = loadLocalPrefs();
    const initialAi = loadLocalAiConfig();
    const initialReadings = loadLocalReadings();

    const queryLocale = getQueryLocale();
    const browserLocale = detectBrowserLocale();

    prefsRef.current = initialPrefs;
    readingsRef.current = initialReadings;

    setDetectedLocale(browserLocale);
    setQueryOverrideLocale(queryLocale);
    setPrefs(initialPrefs);
    setAiConfigState(initialAi);
    setReadings(initialReadings);
    setHydrated(true);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setSyncState("local");
      return;
    }

    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      userRef.current = sessionUser;
      if (sessionUser) {
        void performCloudSync(sessionUser);
      } else {
        setSyncState("local");
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        userRef.current = nextUser;
        if (nextUser) {
          void performCloudSync(nextUser);
        } else {
          setSyncState("local");
          setSyncError(null);
        }
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [performCloudSync]);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next: UserPreferences = { ...prev, ...patch };
      prefsRef.current = next;
      saveLocalPrefs(next);

      const currentUser = userRef.current;
      if (currentUser) {
        setSyncState("syncing");
        void pushPrefsToCloud(currentUser.id, next).then((ok) => {
          setSyncState(ok ? "synced" : "error");
        });
      }
      return next;
    });
  }, []);

  // Gracefully fall back if a previously active custom deck or custom cloth was deleted
  useEffect(() => {
    if (!hydrated || !customAssetsReady) return;
    const patch: Partial<UserPreferences> = {};
    if (
      prefs.themeId.startsWith("custom-cloth-") &&
      !getCustomClothById(prefs.themeId)
    ) {
      patch.themeId = DEFAULT_THEME_ID;
    }
    if (
      prefs.deckId.startsWith("custom-deck-") &&
      !getCustomDeckById(prefs.deckId)
    ) {
      patch.deckId = DEFAULT_DECK_ID;
    }
    if (patch.themeId || patch.deckId) {
      updatePrefs(patch);
    }
  }, [
    hydrated,
    customAssetsReady,
    customVersion,
    prefs.themeId,
    prefs.deckId,
    updatePrefs,
  ]);

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      setQueryOverrideLocale(undefined);
      updatePrefs({ locale: nextLocale });
    },
    [updatePrefs]
  );

  const updateClothDetail = useCallback(
    (patch: Partial<ClothDetailSettings>) => {
      setPrefs((prev) => {
        const next: UserPreferences = {
          ...prev,
          clothDetail: {
            ...prev.clothDetail,
            ...patch,
          },
        };
        prefsRef.current = next;
        saveLocalPrefs(next);
        return next;
      });
    },
    []
  );

  const updateDeckPool = useCallback((nextPool: DeckPoolConfig) => {
    const sanitized = sanitizeDeckPool(nextPool);
    setPrefs((prev) => {
      const next: UserPreferences = {
        ...prev,
        deckPool: sanitized,
      };
      prefsRef.current = next;
      saveLocalPrefs(next);
      return next;
    });
  }, []);

  const setThemeId = useCallback(
    (themeId: ThemeId) => {
      updatePrefs({ themeId });
    },
    [updatePrefs]
  );

  const setDeckId = useCallback(
    (deckId: DeckId) => {
      updatePrefs({ deckId });
    },
    [updatePrefs]
  );

  const setAiConfig = useCallback((next: AiConfig) => {
    setAiConfigState(next);
    saveLocalAiConfig(next);
  }, []);

  const addReading = useCallback((record: ReadingRecord) => {
    const normalized: ReadingRecord = {
      ...record,
      dateKey: record.dateKey || getLocalDateKey(new Date(record.createdAt)),
      updatedAt: record.updatedAt || record.createdAt,
    };

    setReadings((prev) => {
      const next = sortReadingsDesc([
        normalized,
        ...prev.filter((r) => r.id !== normalized.id),
      ]);
      readingsRef.current = next;
      saveLocalReadings(next);
      return next;
    });

    const currentUser = userRef.current;
    if (currentUser) {
      setSyncState("syncing");
      void pushReadingToCloud(currentUser.id, normalized).then((ok) => {
        setSyncState(ok ? "synced" : "error");
      });
    }
  }, []);

  const updateReading = useCallback(
    (id: string, patch: Partial<ReadingRecord>) => {
      let updatedRecord: ReadingRecord | null = null;

      setReadings((prev) => {
        const next = prev.map((record) => {
          if (record.id !== id) return record;
          updatedRecord = {
            ...record,
            ...patch,
            id: record.id,
            updatedAt: new Date().toISOString(),
          };
          return updatedRecord;
        });
        const sorted = sortReadingsDesc(next);
        readingsRef.current = sorted;
        saveLocalReadings(sorted);
        return sorted;
      });

      const currentUser = userRef.current;
      if (currentUser && updatedRecord) {
        const recordToPush: ReadingRecord = updatedRecord;
        setSyncState("syncing");
        void pushReadingToCloud(currentUser.id, recordToPush).then((ok) => {
          setSyncState(ok ? "synced" : "error");
        });
      }
    },
    []
  );

  const deleteReading = useCallback((id: string) => {
    setReadings((prev) => {
      const next = prev.filter((record) => record.id !== id);
      readingsRef.current = next;
      saveLocalReadings(next);
      return next;
    });

    const currentUser = userRef.current;
    if (currentUser) {
      setSyncState("syncing");
      void deleteReadingFromCloud(currentUser.id, id).then((ok) => {
        setSyncState(ok ? "synced" : "error");
      });
    }
  }, []);

  const importReadings = useCallback((incoming: ReadingRecord[]): number => {
    const existingIds = new Set(readingsRef.current.map((r) => r.id));
    const addedCount = incoming.filter((r) => !existingIds.has(r.id)).length;
    const merged = mergeReadingsLists(readingsRef.current, incoming);

    readingsRef.current = merged;
    setReadings(merged);
    saveLocalReadings(merged);

    const currentUser = userRef.current;
    if (currentUser) {
      setSyncState("syncing");
      void Promise.all(
        incoming.map((record) => pushReadingToCloud(currentUser.id, record))
      ).then((results) => {
        setSyncState(results.every(Boolean) ? "synced" : "error");
      });
    }

    return addedCount > 0 ? addedCount : incoming.length;
  }, []);

  const getTodayDailyReading = useCallback((): ReadingRecord | undefined => {
    const todayKey = getLocalDateKey();
    return readings.find(
      (record) =>
        record.mode === "daily" &&
        (record.dateKey === todayKey ||
          getLocalDateKey(new Date(record.createdAt)) === todayKey)
    );
  }, [readings]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return {
          ok: false,
          error: tr(
            localeRef.current,
            "当前站点尚未配置 Supabase 云端同步环境变量。",
            "Supabase cloud sync is not configured for this site.",
            "このサイトでは Supabase クラウド同期がまだ設定されていません。"
          ),
        };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      return { ok: true };
    },
    []
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return {
          ok: false,
          error: tr(
            localeRef.current,
            "当前站点尚未配置 Supabase 云端同步环境变量。",
            "Supabase cloud sync is not configured for this site.",
            "このサイトでは Supabase クラウド同期がまだ設定されていません。"
          ),
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      return {
        ok: true,
        needsConfirmation: !data.session,
      };
    },
    []
  );

  const signOut = useCallback(async (): Promise<void> => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    userRef.current = null;
    setSyncState("local");
    setSyncError(null);
  }, []);

  const syncNow = useCallback(async (): Promise<void> => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    await performCloudSync(currentUser);
  }, [performCloudSync]);

  const value = useMemo<UranaiContextValue>(
    () => ({
      locale,
      prefs,
      theme,
      deck,
      customDecks,
      customCloths,
      allDecks,
      allThemes,
      refreshCustomAssets,
      aiConfig,
      readings,
      hydrated,
      user,
      supabaseEnabled,
      syncState,
      syncError,
      setLocale,
      setThemeId,
      setDeckId,
      updatePrefs,
      updateClothDetail,
      updateDeckPool,
      setAiConfig,
      addReading,
      updateReading,
      deleteReading,
      importReadings,
      getTodayDailyReading,
      signIn,
      signUp,
      signOut,
      syncNow,
    }),
    [
      locale,
      prefs,
      theme,
      deck,
      customDecks,
      customCloths,
      allDecks,
      allThemes,
      refreshCustomAssets,
      aiConfig,
      readings,
      hydrated,
      user,
      supabaseEnabled,
      syncState,
      syncError,
      setLocale,
      setThemeId,
      setDeckId,
      updatePrefs,
      updateClothDetail,
      updateDeckPool,
      setAiConfig,
      addReading,
      updateReading,
      deleteReading,
      importReadings,
      getTodayDailyReading,
      signIn,
      signUp,
      signOut,
      syncNow,
    ]
  );

  return (
    <UranaiContext.Provider value={value}>{children}</UranaiContext.Provider>
  );
}

export function useUranai(): UranaiContextValue {
  const ctx = useContext(UranaiContext);
  if (!ctx) {
    throw new Error("useUranai must be used inside <UranaiProvider>.");
  }
  return ctx;
}
