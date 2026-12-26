import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { isPopularSite } from "./popularSites";

const file = readFileSync("rules/popular-sites.bin");
const list = new DataView(file.buffer, file.byteOffset, file.length);

it("knows real sign-ins, big organisations' own addresses included", () => {
  for (const host of ["github.com", "id.heroku.com", "secure.its.yale.edu", "some-company.okta.com", "account.hackthebox.com", "canvas.instructure.com", "login.salesforce.com"]) expect(isPopularSite(host, list), host).toBe(true);
});
it("trusts no page on a site where anyone can publish", () => {
  for (const host of ["paypal-konto.wasmer.app", "www.activar-124-198-132-135.sslip.io", "someones-shop.weebly.com", "a-login.vercel.app", "new-page.lovable.app", "bank.systeme.io"]) expect(isPopularSite(host, list), host).toBe(false);
});
