import { Hono } from "hono";
import { scraperCheck } from "hono-scraper-check";
const guard = scraperCheck({ siteKey: "a", signedIn: (c) => c.req.path === "/" });
new Hono().use(guard);
void guard.check.updateLists();
