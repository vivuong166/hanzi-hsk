import { readFile } from 'node:fs/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadJapaneseLevel, type JLPTLevel } from './data';

describe('OpenJLPT snapshot', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads and maps all five levels with stable unique IDs', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const path = url.replace(/^.*japanese\//, 'public/japanese/');
      const json = JSON.parse(await readFile(path, 'utf8'));
      return { ok: true, json: async () => json };
    }));
    const expectedCounts = [[3070, 123], [1778, 123], [1659, 101], [630, 98], [674, 81]];
    const expectedVietnamese = [3067, 1778, 1659, 629, 673];
    for (const [index, level] of ([1, 2, 3, 4, 5] as JLPTLevel[]).entries()) {
      const { words, grammar } = await loadJapaneseLevel(level);
      expect([words.length, grammar.length]).toEqual(expectedCounts[index]);
      expect(words.filter((word) => word.meaningVi).length).toBe(expectedVietnamese[index]);
      for (const entries of [words, grammar]) {
        expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
        expect(entries.every((entry) => entry.id && entry.level === level)).toBe(true);
      }
      expect(words.every((word) => word.word && word.reading && word.meaning)).toBe(true);
      expect(grammar.every((entry) => entry.title && entry.meaning && entry.example && entry.translation)).toBe(true);
    }
    const n5 = await loadJapaneseLevel(5);
    expect(n5.words.find((word) => word.word === '会う')).toMatchObject({ reading: 'あう', meaning: 'to meet', meaningVi: 'Gặp gỡ, hội ngộ', example: 'もうスミスさんに会われましたね。', translationVi: 'Bạn đã gặp ông Smith rồi, phải không?' });
    expect(n5.words.find((word) => word.word === 'あさって')).toMatchObject({ example: 'あさって、時間がありませんか。', translationVi: 'Ngày kia bạn có thời gian không?' });
    // The project has separately curated this reading; contradictory source data stays untranslated.
    expect(n5.words.find((word) => word.word === '入る')?.meaningVi).toBe('vào; đi vào; chứa được');
    expect(n5.words.find((word) => word.word === 'せっけん')?.meaningVi).toBeUndefined();
    expect(n5.words.filter((word) => word.meaningVi).length).toBe(673);
    expect(n5.grammar.find((entry) => entry.id === 'wa')).toMatchObject({ title: '〜は', example: '私は学生です。' });
  });
});
