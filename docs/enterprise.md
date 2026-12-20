# Enterprise deployment

Managed-policy deployment for Moat. None of
this affects a normal personal or open-source install — Moat behaves exactly as the
[README](../README.md) describes with all of it absent.

## Managed policy

An admin can push policy via Chrome's `ExtensionSettings` policy (Group Policy / Chrome Browser
Cloud Management) or Firefox's `policies.json` `3rdparty` key, targeting this extension's id and
setting values matching `src/managed_schema.json`. Chrome example (`ExtensionSettings` policy
value, keyed by extension id):

```json
{
  "<extension-id>": {
    "installation_mode": "force_installed",
    "update_url": "https://clients2.google.com/service/update2/crx",
    "policy": {
      "forceEnabled": true,
      "lockFilterGroups": true,
      "managedFilterGroups": { "ads": true, "trackers": true, "malicious-urls": true },
      "managedCustomBlockedDomains": ["known-bad-domain.example"]
    }
  }
}
```

The Firefox equivalent goes under `3rdparty.Extensions["<extension-id>"]` in `policies.json` with
the same `policy` object shape. This was built and unit-tested against the documented policy
mechanism but not verified against a real managed browser profile — worth a manual check
(`chrome://policy` shows whether Chrome picked up the value) before relying on it in production.

Locked controls show a "Managed by your organization" badge in Settings instead of silently
overriding the user.
