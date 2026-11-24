// The translate function every options view takes: a message key, the
// English fallback, and optional substitutions.
export type Translate = (key: string, fallback: string, substitutions?: string | string[]) => string;
