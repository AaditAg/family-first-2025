export const familySlugs = [
  "family1",
  "family2",
  "family3",
  "family4",
  "family5",
  "family6",
  "family7",
  "family8",
  "family9",
  "family10",
  "family11",
  "family12",
] as const;

export type FamilySlug = (typeof familySlugs)[number];
