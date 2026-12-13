export const RATS_LOGO_SRC = "/rats-mascot.png"
export const SITE_NAME = "RATS Finance"
export const COMPANY_NAME = "RATS Finance LLC"
export const X_HANDLE = "@RATSBNB"
export const CONTACT_EMAIL = "team@rats.finance"
export const SOCIAL_LINKS = { x: "https://x.com/RATSBNB", telegram: "https://t.me/RATSBNB" } as const

// The picture shown when a link to the site is pasted into a chat or a post, one per language (public/og).
export const SHARE_BANNER = { width: 1200, height: 630, pathFor: (locale: string) => `/og/${locale}.png` } as const

// The page background (--background in globals.css) as hex, for the phone's status bar and browser chrome.
export const PAGE_BACKGROUND = { light: "#f7fbfe", dark: "#08162a" } as const

export const WALLET_MODAL_ACCENT = {
  light: { accentColor: "#1a78d6", accentColorForeground: "#ffffff" },
  dark: { accentColor: "#4da3ff", accentColorForeground: "#0e1b2e" },
} as const
