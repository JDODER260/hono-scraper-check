"use strict";
/** For Hono on Node.js, Bun and Deno: app.use(scraperCheck({ ... })). All rules are in the package scraper-check. */
const { ScraperCheck, toResponse, webVisitOf } = require("scraper-check");

/** The address of the connection. Each server has its own place for it. */
function addressOf(c) {
  const env = c.env ?? {};
  const node = env.incoming?.socket ?? env.server?.incoming?.socket;
  if (node) return node.remoteAddress ?? "";
  if (env.remoteAddr) return env.remoteAddr.hostname ?? ""; // Deno
  const bun = env.server ?? env;
  if (typeof bun.requestIP === "function") return bun.requestIP(c.req.raw)?.address ?? "";
  return undefined;
}

exports.scraperCheck = function scraperCheck(options) {
  const check = typeof options?.check === "function" ? options : new ScraperCheck(options);
  let told = false;
  const middleware = async (c, next) => {
    const remote = addressOf(c);
    if (remote === undefined) {
      // Then a visitor could type any address in the header.
      if (!told) check.settings.log.warn("scraper-check: this server doesn't tell the visitor's address, so nobody is asked anything");
      told = true;
      return next();
    }
    const encrypted = c.env?.incoming?.socket?.encrypted;
    const visit = webVisitOf(c.req.raw, { remote, native: c });
    const answer = await check.check(encrypted === undefined ? visit : { ...visit, https: encrypted });
    return answer ? toResponse(answer) : next();
  };
  return Object.assign(middleware, { check });
};
