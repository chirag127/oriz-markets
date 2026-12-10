import MiniSearch from 'minisearch';
import glossaryData from '@/data/glossary.json';

export type GlossaryCategory =
  | 'Valuation'
  | 'Profitability'
  | 'Mutual Funds'
  | 'IPO & Trading'
  | 'Risk & Portfolio';

export interface GlossaryEntry {
  readonly id: string;
  readonly term: string;
  readonly short: string;
  readonly category: GlossaryCategory;
  readonly formula: string;
  readonly definition: string;
  readonly example: string;
}

export const GLOSSARY_CATEGORIES: readonly GlossaryCategory[] = [
  'Valuation',
  'Profitability',
  'Mutual Funds',
  'IPO & Trading',
  'Risk & Portfolio',
];

export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = glossaryData as readonly GlossaryEntry[];

const byId = new Map<string, GlossaryEntry>(GLOSSARY_ENTRIES.map((e) => [e.id, e]));

let index: MiniSearch<GlossaryEntry> | null = null;

function getIndex(): MiniSearch<GlossaryEntry> {
  if (!index) {
    index = new MiniSearch<GlossaryEntry>({
      fields: ['term', 'short', 'category', 'definition', 'formula', 'example'],
      storeFields: ['id'],
      searchOptions: {
        boost: { short: 4, term: 3, category: 1.5 },
        prefix: true,
        fuzzy: 0.2,
      },
    });
    index.addAll(GLOSSARY_ENTRIES);
  }
  return index;
}

export function searchGlossary(query: string, category: GlossaryCategory | 'all' = 'all'): GlossaryEntry[] {
  const q = query.trim();
  const list =
    q === ''
      ? [...GLOSSARY_ENTRIES]
      : getIndex()
          .search(q)
          .map((hit) => byId.get(String(hit.id)))
          .filter((e): e is GlossaryEntry => e !== undefined);
  return category === 'all' ? list : list.filter((e) => e.category === category);
}
