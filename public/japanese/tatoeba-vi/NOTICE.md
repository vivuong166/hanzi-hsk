# Tatoeba Japanese–Vietnamese example translations

`examples.json` is a subset of the Tatoeba corpus, snapshot 2026-11-28, built by matching the Japanese Tatoeba sentence IDs already referenced by OpenJLPT to direct Japanese–Vietnamese translation links. The Japanese text is copied from OpenJLPT for identity verification; the Vietnamese text is copied from Tatoeba. No machine translation was used.

The source files are [Japanese–Vietnamese links](https://downloads.tatoeba.org/exports/per_language/vie/vie-jpn_links.tsv.bz2) and [Vietnamese sentences](https://downloads.tatoeba.org/exports/per_language/vie/vie_sentences.tsv.bz2). They are published under [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/) by the [Tatoeba community](https://tatoeba.org/en/downloads). Individual Japanese and Vietnamese contributor information is available at `https://tatoeba.org/en/sentences/show/<sentence ID>`; the Japanese ID is each object key and the Vietnamese ID is `sentenceId`.

Each entry contains `ja` (the Japanese sentence), `sentenceId` (the Vietnamese Tatoeba sentence ID), and `text` (its Vietnamese translation). The subset is reproducible with `scripts/build-japanese-vi-examples.py`; its links are direct community contributions and have not been independently reviewed by this project.
