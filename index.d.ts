import type { ScraperCheck, Settings } from "scraper-check";
import type { Context, MiddlewareHandler } from "hono";

/** Every setting of scraper-check. The functions are given the context. */
export type Options = Partial<Omit<Settings, "signedIn" | "onAsked" | "onPassed">> & {
  /** true for people who are never asked. */
  signedIn?: (about: Context) => boolean | Promise<boolean>;
  onAsked?: (about: Context, why: string) => unknown;
  onPassed?: (about: Context, why: string) => unknown;
};

/** Goes after your static files and your sign-in, and before your pages and secureHeaders(). */
export function scraperCheck(options: Options | ScraperCheck): MiddlewareHandler & { check: ScraperCheck };
