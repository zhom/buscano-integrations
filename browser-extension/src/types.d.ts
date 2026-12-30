export interface Profile {
  name: string;
  url: string;
  tagline: string;
  short: string;
  long: string;
  category: string;
  tags: string;
  pricing: "" | "Free" | "Freemium" | "Paid" | "Open source";
  person: string;
  email: string;
  x: string;
}

export interface Directory {
  slug: string;
  name: string;
  domain: string;
  submit_url: string;
  /** No submission page is known, so `submit_url` is the home page. */
  submit_url_is_home: boolean;
  category: string;
  listing: "free" | "paid" | "none";
  rank: number | null;
  status: string;
  page: string;
}

/** Directories by slug: the day the user marked one as done. */
export type Done = Record<string, string>;

export interface Filled {
  filled: string[];
  /** Fields the profile has a text for, with no text that fits. */
  tooLong: { field: string; limit: number }[];
  /** Required fields that stay empty. */
  left: string[];
}
