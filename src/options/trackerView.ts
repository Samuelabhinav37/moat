// Company facts from the build-time company-info.json (company name ->
// { description, url }), shown on Trackers.

export interface CompanyInfo {
  description: string;
  url: string | null;
}
