/// <reference types="vite/client" />
import { curatedN5 } from './curated-n5';
import { curatedN4 } from './curated-n4';
import { curatedN3 } from './curated-n3';
import { curatedN2 } from './curated-n2';
import { curatedN1 } from './curated-n1';
/** OpenJLPT snapshot: see public/japanese/openjlpt/NOTICE.md and LICENSE. */
export type JLPTLevel = 1 | 2 | 3 | 4 | 5;

export type JapaneseWord = {
  id: string;
  level: JLPTLevel;
  word: string;
  reading: string;
  meaning: string;
  /** Dictionary reference in Vietnamese, when an unambiguous spelling match exists. */
  meaningVi?: string;
  example: string;
  translation: string;
  translationVi?: string;
};

export type JapaneseGrammar = {
  id: string;
  level: JLPTLevel;
  title: string;
  meaning: string;
  explanation: string;
  example: string;
  translation: string;
};

type SourceWord = {
  id: string;
  word: string;
  reading: string;
  meanings: string[];
  examples?: { ja: string; en: string; tatoeba_id?: number }[];
};

type VietnameseExample = { ja: string; sentenceId: number; text: string };
// A project-written translation of the example shown with 会う.
const curatedExamples: Record<string, { ja: string; text: string }> = {
  '194412': { ja: 'もうスミスさんに会われましたね。', text: 'Bạn đã gặp ông Smith rồi, phải không?' },
};

type SourceGrammar = {
  id: string;
  pattern: string;
  meaning: string;
  formation?: string;
  notes?: string;
  examples?: { ja: string; en: string }[];
};

type JapaneseLevelData = { words: JapaneseWord[]; grammar: JapaneseGrammar[] };
const cache = new Map<JLPTLevel, Promise<JapaneseLevelData>>();
const curated: Record<JLPTLevel, Record<string, string>> = { 1: curatedN1, 2: curatedN2, 3: curatedN3, 4: curatedN4, 5: curatedN5 };

async function readJson<T>(path: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}japanese/${path}`);
  if (!response.ok) throw new Error(`Không thể tải dữ liệu tiếng Nhật (${response.status}).`);
  return response.json() as Promise<T>;
}

/** Load local OpenJLPT data and reference Vietnamese definitions per level. */
export function loadJapaneseLevel(level: JLPTLevel): Promise<JapaneseLevelData> {
  const cached = cache.get(level);
  if (cached) return cached;
  const request = Promise.all([
    readJson<SourceWord[]>(`openjlpt/vocab/n${level}.json`),
    readJson<SourceGrammar[]>(`openjlpt/grammar/n${level}.json`),
    readJson<Record<string, string>>(`vietnamese/n${level}.json`),
    readJson<Record<string, VietnameseExample>>('tatoeba-vi/examples.json'),
  ]).then(([words, grammar, vietnamese, exampleTranslations]) => ({
    words: words.map((entry) => {
      const translated = entry.examples?.find((example) => {
        const id = String(example.tatoeba_id ?? '');
        const match = curatedExamples[id] ?? exampleTranslations[id];
        return match?.ja === example.ja;
      });
      const example = translated ?? entry.examples?.[0];
      const id = String(example?.tatoeba_id ?? '');
      const match = curatedExamples[id] ?? exampleTranslations[id];
      return {
      id: entry.id,
      level,
      word: entry.word,
      reading: entry.reading,
      meaning: entry.meanings.join('; '),
      meaningVi: curated[level][entry.id] ?? vietnamese[entry.id],
      example: example?.ja ?? '',
      translation: example?.en ?? '',
      translationVi: match && match.ja === example?.ja ? match.text : undefined,
    }; }),
    grammar: grammar.map((entry) => ({
      id: entry.id,
      level,
      title: entry.pattern,
      meaning: entry.meaning,
      explanation: [entry.formation, entry.notes].filter(Boolean).join(' · '),
      example: entry.examples?.[0]?.ja ?? '',
      translation: entry.examples?.[0]?.en ?? '',
    })),
  }));
  cache.set(level, request);
  // Let users retry after a transient failure.
  request.catch(() => cache.delete(level));
  return request;
}
