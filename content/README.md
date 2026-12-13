# Study notes (content)

Everything the app *says* lives here, as plain JSON text files. You can edit them on GitHub
(open a file → pencil icon → edit → "Commit changes"); the live site updates a minute later.

## Three kinds of file

| File | What it is |
|---|---|
| `topics/<id>.json` | A **study topic** (e.g. `mitral-valve`) with the five tabs: anatomy, histology, biochemistry, physiology, pharmacology. Written once and shared by every part that belongs to it. |
| `heart/.../<part>.json`, `body/...` | One file per 3D part or view. A short `summary` (shown at the top of the card), optional `facts` (shown at the top of the Anatomy tab), and `"topic": "<id>"`, which says which topic's tabs to show. A part can also add its own blocks to any tab; they are shown above the topic's notes. |
| `tags.json` | Shared tags. A topic lists tag ids in `"tags"`; tapping a tag in the app lists every topic with it. |

`topics/topics.json` lists all topic ids: add the id of a new topic there.

## English and Spanish

The EN | ES button in the app switches language. Spanish text sits next to the English:

| Spanish text for | Where |
|---|---|
| A topic's title, summary and tabs | `topics/<id>.es.json` (same layout as `<id>.json`). A tab missing or empty there is shown in English with a short note. |
| A part's summary and facts | an `"es": {"summary": ..., "facts": [...]}` block inside the part's own file |
| Names of parts, views, layers | `i18n/names.es.json` (by part id / view id) |
| Tags | `name_es` and `about_es` in `tags.json` |

Spanish terms follow Moore, *Anatomía con orientación clínica* (atrio, valva, cúspide, válvula semilunar…).

## Writing tab text ("blocks")

Each tab is `{"blocks": [ ... ]}`, and each block is one of:

```json
{"h": "A small heading"}
{"p": "A paragraph."}
{"list": ["First point", "Second point"]}
{"note": "A highlighted clinical / high-yield box."}
{"table": [["Header 1", "Header 2"], ["cell", "cell"]]}
{"src": "Book, chapter › section (PDF p. 699–705)"}
```

`src` is a small "Source:" line saying which book and pages the notes come from (`sources.json` lists the books).

Inside any text: `**bold**`, and `[[topic-id|link text]]` to link to another topic (for example
`[[av-node|AV node]]`).

`"status": "draft"` shows "Draft notes: check against your textbook" in the app. Change it to
`"done"` once you have checked a topic.

The draft notes were written as a starting point and must be checked against your textbook.
The **Anatomy** tabs were rewritten from Moore, *Anatomía con orientación clínica*, 8.ª ed. (ch. 4, Thorax), and
the **Histology** tabs from Ross, *Histología: Texto y Atlas*, 8.ª ed. (ch. 11 and 13), and the **Physiology** tabs
from Guyton y Hall, *Tratado de Fisiología Médica*, 15.ª ed. (ch. 9–11, 15, 20–23, 39, 84), and the **Pharmacology**
tabs from Katzung y Vanderah, *Farmacología básica y clínica*, 15.ª ed. (ch. 8–19, 34–36, 46, 51, 59), in our own
words with page references: no book text is copied, and the books themselves are never put in this repo.
