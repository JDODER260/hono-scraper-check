import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { serve } from "@hono/node-server";
import { Hono as Hono5 } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { Hono as Hono4 } from "hono4";

import { scraperCheck } from "hono-scraper-check";
import { BROWSER, CLOUD, common, HOME, make, testSettings } from "./common.mjs";

const listen = (app) => new Promise((done) => {
  const server = serve({ fetch: app.fetch, port: 0, hostname: "127.0.0.1" }, ({ port }) => done({ url: `http://127.0.0.1:${port}`, close: () => server.close() }));
});

function pages(app) {
  for (const path of ["/item/:n", "/api/thing"]) app.get(path, (c) => c.text("the page"));
  app.post("/item/:n", (c) => c.text("posted"));
  return app;
}

for (const [name, Hono] of [["Hono 5", Hono5], ["Hono 4", Hono4]]) {
  describe(name, () => {
    common(scraperCheck, (check, { policy }) => {
      const app = new Hono();
      app.use(scraperCheck(check));
      if (policy) app.use(secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'self'"] } }));
      return listen(pages(app));
    });
  });
}

test("the ways servers tell the address", async () => {
  const app = pages(new Hono5().use(scraperCheck(await make())));
  const from = async (address, env) => (await app.fetch(new Request("https://shop.example/item/1", { headers: { ...BROWSER, "X-Real-IP": HOME } }), env(address))).status;
  for (const env of [
    (address) => ({ incoming: { socket: { remoteAddress: address } } }), // Node.js
    (address) => ({ remoteAddr: { hostname: address } }), // Deno
    (address) => ({ requestIP: () => ({ address }) }), // Bun
    (address) => ({ server: { requestIP: () => ({ address }) } }),
  ]) assert.deepEqual([await from(HOME, env), await from(CLOUD, env), await from("127.0.0.1", env)], [200, 403, 200]);
});

test("a server that doesn't tell the address", async () => {
  const said = [];
  const app = pages(new Hono5().use(scraperCheck(await testSettings({ log: { warn: (text) => said.push(text), error() {} } }))));
  for (let i = 0; i < 2; i++) assert.equal((await app.fetch(new Request("https://shop.example/item/1", { headers: { "X-Real-IP": CLOUD } }))).status, 200);
  assert.equal(said.length, 1);
});

test("a mistake in the settings", () => assert.throws(() => scraperCheck({ exemptPath: [] }), /exemptPath/));
