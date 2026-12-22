import test from "node:test";
import assert from "node:assert/strict";
import {
  NAV_GROUPS,
  ROUTES,
  readSeed,
  routeHref,
  routeIndex,
} from "../app/routes.mjs";

test("all 16 routes resolve cleanly in both directions", () => {
  assert.equal(ROUTES.length, 16);
  const paths = new Set(ROUTES.map((r) => r.path));
  assert.equal(paths.size, 16);
  ROUTES.forEach((route, i) => {
    assert.equal(routeIndex(route.path), i);
    if (route.path !== "/") assert.equal(routeIndex(route.path + "/"), i);
  });
  assert.equal(routeIndex("/unknown"), 0);
  const grouped = NAV_GROUPS.flat().sort((a, b) => a - b);
  assert.deepEqual(
    grouped,
    Array.from({ length: 16 }, (_, i) => i),
  );
});

test("routeHref and readSeed preserve deep-link parameters", () => {
  assert.equal(routeHref(2, "listen"), "/pinyin?tab=listen");
  assert.equal(
    readSeed(2, new URLSearchParams("tab=listen")),
    "listen",
  );
  assert.equal(routeHref(6, "你好"), "/writing?word=%E4%BD%A0%E5%A5%BD");
  assert.equal(
    readSeed(6, new URLSearchParams("word=%E4%BD%A0%E5%A5%BD")),
    "你好",
  );
  assert.equal(routeHref(9, "好"), "/hanzi?char=%E5%A5%BD");
  assert.equal(readSeed(9, new URLSearchParams("char=%E5%A5%BD")), "好");
  assert.equal(routeHref(3, "ignored"), "/vocab");
  assert.equal(readSeed(3, new URLSearchParams("word=abc")), "");
});
