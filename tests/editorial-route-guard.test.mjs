import test from "node:test";
import assert from "node:assert/strict";
import { authorizeEditorialRequest } from "../lib/editorial-route-guard.mjs";

const accounts = JSON.stringify([
  { username: "writer", password: "writer-password-123456", role: "editor" },
  { username: "owner", password: "owner-password-123456", role: "admin" },
]);
const basic = (value) => "Basic " + Buffer.from(value).toString("base64");

test("all editorial page and API namespaces require authentication", () => {
  for (const pathname of ["/fa/editorial", "/en/editorial/events", "/api/editorial", "/api/editorial/scientists"]) {
    const result = authorizeEditorialRequest({ pathname, headers: new Headers(), configured: accounts });
    assert.equal(result.kind, "unauthorized", pathname);
  }
});

test("public submissions and public APIs remain outside editorial auth", () => {
  for (const pathname of ["/api/events/submissions", "/api/trials", "/en/events", "/fa/companies"]) {
    const result = authorizeEditorialRequest({ pathname, headers: new Headers(), configured: accounts });
    assert.equal(result.kind, "public", pathname);
  }
});

test("editorial configuration fails closed when missing or malformed", () => {
  assert.equal(authorizeEditorialRequest({ pathname: "/api/editorial", headers: new Headers() }).kind, "unavailable");
  assert.equal(authorizeEditorialRequest({ pathname: "/api/editorial", headers: new Headers(), configured: "{bad" }).kind, "unavailable");
});

test("valid editor credentials produce a trusted editor role", () => {
  const result = authorizeEditorialRequest({
    pathname: "/api/editorial",
    headers: new Headers(),
    configured: accounts,
    headers: new Headers({ authorization: basic("writer:writer-password-123456") }),
  });
  assert.equal(result.kind, "authorized");
  if (result.kind === "authorized") {
    assert.equal(result.headers.get("x-pcell-editorial-role"), "editor");
    assert.equal(result.headers.get("x-pcell-editorial-actor"), "writer");
  }
});

test("forged client role and actor headers are overwritten by authenticated identity", () => {
  const headers = new Headers({
    authorization: basic("writer:writer-password-123456"),
    "x-pcell-editorial-role": "admin",
    "x-pcell-editorial-actor": "attacker",
  });
  const result = authorizeEditorialRequest({ pathname: "/api/editorial/events", headers, configured: accounts });
  assert.equal(result.kind, "authorized");
  if (result.kind === "authorized") {
    assert.equal(result.headers.get("x-pcell-editorial-role"), "editor");
    assert.equal(result.headers.get("x-pcell-editorial-actor"), "writer");
  }
});

test("invalid credentials never grant editorial access", () => {
  const result = authorizeEditorialRequest({
    pathname: "/fa/editorial",
    headers: new Headers({ authorization: basic("attacker:wrong-password") }),
    configured: accounts,
  });
  assert.equal(result.kind, "unauthorized");
});

test("legacy single-admin configuration remains supported", () => {
  const result = authorizeEditorialRequest({
    pathname: "/api/editorial/events",
    headers: new Headers({ authorization: basic("admin:legacy-password-123456") }),
    legacyUser: "admin",
    legacyPass: "legacy-password-123456",
  });
  assert.equal(result.kind, "authorized");
  if (result.kind === "authorized") assert.equal(result.account.role, "admin");
});
