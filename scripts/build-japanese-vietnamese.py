"""Build per-level Vietnamese word glosses from Bunchaway's CC BY-SA 4.0 CSV.

Usage: python scripts/build-japanese-vietnamese.py path/to/final.csv
The source lacks readings. Match exact spellings only and exclude spellings with
more than one reading in the bundled OpenJLPT snapshot. These glosses remain
dictionary references, not verified sense-by-sense translations of OpenJLPT.
"""
import csv
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if len(sys.argv) != 2:
    raise SystemExit(__doc__)
source = Path(sys.argv[1])
destination = ROOT / 'public/japanese/vietnamese'
destination.mkdir(parents=True, exist_ok=True)

dictionary = {}
duplicate = set()
with source.open(encoding='utf-8-sig', newline='') as stream:
    for row in csv.reader(stream):
        if len(row) != 2:
            continue
        spelling, meaning = (item.strip() for item in row)
        if not spelling or not meaning or re.search(r'<[^>]+>', meaning):
            continue
        if spelling in dictionary:
            duplicate.add(spelling)
        dictionary[spelling] = meaning

levels = {}
readings = defaultdict(set)
for level in range(1, 6):
    path = ROOT / f'public/japanese/openjlpt/vocab/n{level}.json'
    words = json.loads(path.read_text(encoding='utf-8'))
    levels[level] = words
    for word in words:
        readings[word['word']].add(word['reading'])

counts = {}
for level, words in levels.items():
    mapped = {word['id']: dictionary[word['word']] for word in words
              if word['word'] in dictionary and word['word'] not in duplicate
              and len(readings[word['word']]) == 1}
    path = destination / f'n{level}.json'
    path.write_text(json.dumps(mapped, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n', encoding='utf-8')
    counts[f'N{level}'] = {'matched': len(mapped), 'total': len(words)}

meta = {'source': 'https://github.com/bunchaway/tu-dien-nhat-viet',
        'source_file': 'final.csv', 'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
        'license': 'CC BY-SA 4.0', 'counts': counts,
        'matching': 'Exact spelling; OpenJLPT spellings with multiple readings and duplicate source keys excluded. Source has no reading or sense IDs.'}
(destination / 'meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(counts, ensure_ascii=False))
