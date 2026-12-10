/**
 * How each pack reads in the app. Ids match PackRules.swift. Age filters there decide
 * which photos count; `ageLabel` only describes them.
 */
export type PackInfo = {
  name: string;
  ageLabel: string | null;
};

export const PACKS: Record<string, PackInfo> = {
  old_screenshots: { name: 'Old screenshots', ageLabel: 'older than 30 days' },
  shopping_screenshots: { name: 'Shopping and order screenshots', ageLabel: 'older than 30 days' },
  chat_screenshots: { name: 'Chat screenshots', ageLabel: 'older than 30 days' },
  receipts: { name: 'Receipts', ageLabel: 'older than 6 months' },
  tickets: { name: 'Tickets and passes', ageLabel: 'older than 6 months' },
  codes: { name: 'QR codes and barcodes', ageLabel: 'older than 30 days' },
  menus: { name: 'Menus and price tags', ageLabel: null },
  documents: { name: 'Documents and notes', ageLabel: 'older than 6 months' },
  signs: { name: 'Signs and posters', ageLabel: null },
  blurry: { name: 'Blurry shots', ageLabel: null },
};

export function packInfo(id: string): PackInfo {
  return PACKS[id] ?? { name: id, ageLabel: null };
}
