#!/usr/bin/env python3
"""Build submission/01_Report.pdf and submission/03_AI_Evidence.pdf from the Markdown and CSV sources.

The PDFs contain the source files unchanged (only converted to HTML and printed by headless Chrome),
so they say exactly the same thing as docs/, ai/ and the CSV files.

Usage:  python3 -m pip install markdown   (once; only needed for this build step)
        python3 tools/build-pdfs.py
Set CHROME=/path/to/chrome on systems other than macOS.
"""
import csv
import html
import os
import subprocess
import tempfile
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')

CSS = """
@page { size: A4; margin: 16mm 14mm; }
body { font: 10pt/1.45 -apple-system, "Helvetica Neue", Arial, sans-serif; color: #111; }
h1 { font-size: 17pt; margin: 0 0 8pt; page-break-before: always; border-bottom: 1.5pt solid #222; padding-bottom: 3pt; }
h1.first, .cover h1 { page-break-before: avoid; }
h2 { font-size: 13pt; margin: 14pt 0 5pt; }
h3 { font-size: 11pt; margin: 10pt 0 4pt; }
p, li { orphans: 3; widows: 3; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 8pt; }
th, td { border: .6pt solid #999; padding: 2.5pt 4pt; vertical-align: top; text-align: left; overflow-wrap: anywhere; }
th { background: #eee; }
tr { page-break-inside: avoid; }
code { font: 8.5pt Menlo, Consolas, monospace; background: #f3f3f3; padding: 0 2pt; overflow-wrap: anywhere; }
pre { background: #f6f6f6; border: .6pt solid #ddd; padding: 5pt; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 7.5pt; }
pre code { background: none; padding: 0; font-size: 7.5pt; }
blockquote { margin: 6pt 0; padding-left: 8pt; border-left: 2pt solid #bbb; color: #333; }
img { max-width: 100%; max-height: 230mm; display: block; margin: 6pt auto; border: .6pt solid #ccc; }
figure { margin: 8pt 0; page-break-inside: avoid; }
figcaption { text-align: center; font-size: 8.5pt; color: #444; }
.cover { margin-top: 50mm; }
.cover p { font-size: 11pt; }
.src { font-size: 8pt; color: #555; margin: -4pt 0 8pt; page-break-before: avoid; }
@page wide { size: A4 landscape; margin: 12mm 12mm; }
.wide { page: wide; }
table.fixed { table-layout: fixed; }
"""


def md(path):
    text = (ROOT / path).read_text(encoding='utf-8')
    body = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists'])
    return body + f'<p class="src">Source: <code>{html.escape(path)}</code></p>'


def csv_table(path, title, widths):
    """A CSV file as a table on landscape pages with fixed column widths (percent, by column name)."""
    with open(ROOT / path, encoding='utf-8', newline='') as f:
        rows = list(csv.reader(f))
    cols = ''.join(f'<col style="width:{widths[c]}%">' for c in rows[0])
    head = ''.join(f'<th>{html.escape(c)}</th>' for c in rows[0])
    body = ''.join('<tr>' + ''.join(f'<td>{html.escape(c)}</td>' for c in r) + '</tr>'
                   for r in rows[1:])
    return (f'<section class="wide"><h1>{html.escape(title)}</h1><table class="fixed"><colgroup>{cols}</colgroup><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'
            f'<p class="src">Source: <code>{html.escape(path)}</code> ({len(rows) - 1} rows)</p></section>')


def figures(title, items):
    out = [f'<h1>{html.escape(title)}</h1>']
    for path, caption in items:
        uri = (ROOT / path).resolve().as_uri()
        out.append(f'<figure><img src="{uri}" alt="{html.escape(caption)}"><figcaption>{html.escape(caption)} — <code>{html.escape(path)}</code></figcaption></figure>')
    return ''.join(out)


def cover(title, subtitle):
    return f"""<div class="cover"><h1>{html.escape(title)}</h1>
<p>{html.escape(subtitle)}</p>
<p>Dias Tursynbek · Student ID 24B032073 · KBTU, BSc Information Systems · practice group Thu, 14 - 17</p>
<p>Course: AI-Driven Software Engineering, Teacher-Supervised Individual Study #01</p>
<p>Website: https://24b032073.free.nf<br>Repository: https://github.com/DiasTursynbek/tsis01-24B032073 (release tag v1.0)</p>
<p>Built from the Markdown and CSV files in the repository by <code>tools/build-pdfs.py</code>; the text is the same as in those files.</p></div>"""


def build(name, parts):
    doc = f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{name}</title><style>{CSS}</style></head><body>{"".join(parts)}</body></html>'
    out = ROOT / 'submission' / name
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / 'doc.html'
        page.write_text(doc, encoding='utf-8')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files',
                        f'--user-data-dir={tmp}/profile', f'--print-to-pdf={out}', page.as_uri()],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f'{out.relative_to(ROOT)}  {out.stat().st_size // 1024} KB')


def main():
    report = [
        cover('TSIS #01 — Report', 'Requirements, backlog, ethics, design decisions, diagrams, traceability, test evidence, launch evidence and reflection'),
        md('README.md'),
        md('docs/01_requirements.md'),
        csv_table('docs/requirements.csv', 'Requirements and acceptance criteria (requirements.csv)', {'id': 6, 'type': 5, 'parent': 6, 'text': 71, 'priority': 6, 'iteration': 6}),
        md('docs/02_content_privacy.md'),
        md('docs/03_design.md'),
        figures('Diagrams', [
            ('docs/diagrams/sitemap.png', 'Sitemap'),
            ('docs/diagrams/wireframe-desktop.png', 'Desktop wireframe'),
            ('docs/diagrams/wireframe-mobile.png', 'Mobile wireframe (375 px)'),
            ('docs/diagrams/sequence-language-switch.png', 'UML sequence diagram: switching the language'),
            ('docs/diagrams/component-diagram.png', 'Component diagram: static site on InfinityFree'),
            ('docs/diagrams/class-diagram.png', 'UML class diagram: structure of js/main.js'),
        ]),
        md('docs/04_testing.md'),
        csv_table('docs/tests.csv', 'Traceability and test evidence (tests.csv)', {'test_id': 4.5, 'ac_id': 5, 'category': 7.5, 'steps': 16, 'expected': 14, 'actual': 16, 'result': 4.5, 'date': 7.5, 'evidence': 12, 'fix': 13}),
        md('docs/05_ai_review.md'),
        md('docs/06_deployment.md'),
        figures('Screenshots', [
            ('docs/evidence/screenshots/desktop-en-light.png', 'Desktop, English, light theme'),
            ('docs/evidence/screenshots/mobile-kk-light.png', 'Mobile 375 px, Kazakh, light theme'),
            ('docs/evidence/screenshots/mobile-ru-dark.png', 'Mobile 375 px, Russian, dark theme'),
            ('docs/evidence/screenshots-deployed/desktop-ru-light.png', 'Deployed site https://24b032073.free.nf, desktop, Russian'),
            ('docs/evidence/compatibility/firefox-desktop-kk.png', 'Deployed site in Firefox 138, Kazakh'),
            ('docs/evidence/pagespeed-mobile.png', 'PageSpeed Insights, mobile, deployed site'),
        ]),
        md('docs/07_reflection.md'),
        md('docs/08_checkpoints.md'),
    ]
    evidence = [
        cover('TSIS #01 — AI Evidence', 'Exact prompts and complete responses of every AI exchange, with my evaluation'),
        md('docs/05_ai_review.md'),
        md('docs/evidence/initial-prompt.md'),
    ] + [md(f'ai/exchange-{i:02d}.md') for i in range(1, 8)]
    build('01_Report.pdf', report)
    build('03_AI_Evidence.pdf', evidence)


if __name__ == '__main__':
    main()
