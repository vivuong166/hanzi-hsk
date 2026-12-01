"""Build an ID-verified Tatoeba Japanese–Vietnamese example snapshot.

Usage: python scripts/build-japanese-vi-examples.py <vie-jpn_links.tsv.bz2> <vie_sentences.tsv.bz2>
The two inputs are the Tatoeba per-language weekly exports documented in the notice.
"""
import bz2
from collections import defaultdict
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    links, sentences = map(Path, sys.argv[1:])
    translations = defaultdict(list)
    with bz2.open(links, 'rt', encoding='utf8') as stream:
        for line in stream:
            vi_id, ja_id = line.rstrip('\n').split('\t')
            translations[ja_id].append(vi_id)
    with bz2.open(sentences, 'rt', encoding='utf8') as stream:
        vi_sentences = {}
        for line in stream:
            sentence_id, language, text = line.rstrip('\n').split('\t', 2)
            if language == 'vie':
                vi_sentences[sentence_id] = text

    japanese_examples = {}
    for level in range(1, 6):
        path = ROOT / 'public' / 'japanese' / 'openjlpt' / 'vocab' / f'n{level}.json'
        for word in json.loads(path.read_text(encoding='utf8')):
            for example in word.get('examples', []):
                if not example.get('tatoeba_id'):
                    continue
                key = str(example['tatoeba_id'])
                if key in japanese_examples and japanese_examples[key] != example['ja']:
                    raise ValueError(f'Conflicting Japanese text for sentence {key}')
                japanese_examples[key] = example['ja']

    result = {}
    for ja_id in sorted(japanese_examples, key=int):
        matches = [vi_id for vi_id in translations.get(ja_id, []) if vi_id in vi_sentences]
        if matches:
            vi_id = matches[0]
            result[ja_id] = {'ja': japanese_examples[ja_id], 'sentenceId': int(vi_id), 'text': vi_sentences[vi_id]}
    output = ROOT / 'public' / 'japanese' / 'tatoeba-vi' / 'examples.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f'Wrote {len(result)} Tatoeba Japanese–Vietnamese example translations')


if __name__ == '__main__':
    main()
