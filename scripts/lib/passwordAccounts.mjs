// The accounts the password guard protects (src/background/passwordGuard.ts):
// email, banks, payments, Apple and Microsoft. [name, sites it signs in on].
// Social sites are left out on purpose: their passwords are the ones people
// reuse most, so they would stop honest sites most.
import { BRANDS } from "./lookalikes.mjs";

const FROM_BRANDS = [
  "PayPal", "Apple", "Microsoft", "Google", "Yahoo", "Chase", "Wells Fargo", "Bank of America", "Citi", "Capital One",
  "American Express", "HSBC", "Barclays", "Santander", "Revolut", "Venmo", "Cash App", "Coinbase", "Binance", "Kraken",
];
const EXTRA = [
  ["Proton", ["proton.me", "protonmail.com"]],
  ["Zoho", ["zoho.com", "zoho.in", "zoho.eu"]],
  ["AOL", ["aol.com"]],
  ["Fastmail", ["fastmail.com"]],
  ["GMX", ["gmx.com", "gmx.net", "gmx.de"]],
  ["mail.com", ["mail.com"]],
  ["U.S. Bank", ["usbank.com"]],
  ["PNC", ["pnc.com"]],
  ["TD Bank", ["td.com", "tdbank.com"]],
  ["Ally", ["ally.com"]],
  ["Discover", ["discover.com"]],
  ["Schwab", ["schwab.com"]],
  ["Fidelity", ["fidelity.com"]],
  ["Wise", ["wise.com"]],
  ["Lloyds Bank", ["lloydsbank.com", "lloydsbank.co.uk"]],
  ["NatWest", ["natwest.com"]],
  ["Nationwide", ["nationwide.co.uk"]],
  ["SBI", ["onlinesbi.sbi", "sbi.bank.in"]],
  ["HDFC Bank", ["hdfcbank.com", "hdfc.bank.in"]],
  ["ICICI Bank", ["icicibank.com", "icici.bank.in"]],
  ["Axis Bank", ["axisbank.com", "axis.bank.in"]],
];

export function passwordAccounts() {
  return [
    ...FROM_BRANDS.map((name) => {
      const brand = BRANDS.find((b) => b[0] === name);
      if (!brand) throw new Error(`${name} isn't in the lookalike list any more`);
      return [name, name === "Google" ? [...brand[2], "youtube.com"] : brand[2]];
    }),
    ...EXTRA,
  ];
}
