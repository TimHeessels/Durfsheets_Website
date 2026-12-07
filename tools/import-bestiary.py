import json
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / 'DURF Expanded v0_20.pdf'
OVERRIDES = ROOT / 'tools' / 'bestiary-overrides.json'
OUT_JSON = ROOT / 'JsonFiles' / 'PresetEnemyList.json'
OUT_LANG = ROOT / 'localisation' / 'en.json'

WHITE = 0xffffff
SECTION_SIZE = 30
COLUMN_WIDTH = 205
INDENT = 5
PARAGRAPH_GAP = 4
SMALL_WORDS = {'of', 'the', 'and'}
MARKERS = {'': '', 'b': '**', 'i': '*', 'bi': '***'}
NO_MORALE = 12

STAT_RE = re.compile(r'HD\s*(\S+?)\s*(?:\[(\d+)\])?\s*Skill\s*(\S+)\s*ML\s*(\S+)')
NUMBER_RE = re.compile(r'#\s*(\S+)')
TABLE_HEADER_RE = re.compile(r'\*\*d\d+ · ')
DAMAGE_REDUCTION_RE = re.compile(r'Damage received reduced by (\d+)')


def LineText(line):
    return ''.join(s['text'] for s in line['spans'])


def SpanStyle(span):
    return ('b' if 'Bold' in span['font'] else '') + ('i' if 'Italic' in span['font'] else '')


def Classify(line):
    span = line['spans'][0]
    font, size = span['font'], span['size']
    if font.startswith('DURFont'):
        if span['color'] == WHITE:
            return 'margin'
        return 'section' if round(size) == SECTION_SIZE else 'name'
    if font.startswith('Outfit'):
        return 'stat' if size > 9 else 'table'
    if font.startswith('AzeretMono'):
        return 'bullet'
    if font == 'Rail-Italic' and size > 8.6:
        return 'flavor'
    return 'body'


#PDF reading
def ReadPages(doc):
    pages = []
    inSection = False
    for pageIndex in range(len(doc)):
        lines = []
        for block in doc[pageIndex].get_text('dict')['blocks']:
            for line in block.get('lines', []):
                if line['spans'] and LineText(line).strip():
                    lines.append((Classify(line), line))
        sections = [LineText(l).strip() for kind, l in lines if kind == 'section']
        if sections:
            if inSection:
                break
            inSection = sections[0] == 'NPCS'
        if inSection:
            pages.append((pageIndex + 1, lines))
    return pages


#Column flow
def PageFlow(pageNumber, lines):
    content = [(k, l) for k, l in lines if k not in ('margin', 'section', 'table')]
    if not content:
        return []
    leftX = min(l['bbox'][0] for k, l in content)
    split = leftX + COLUMN_WIDTH
    columns = [[], []]
    for kind, line in content:
        columns[1 if line['bbox'][0] >= split else 0].append((kind, line))

    table = [l for k, l in lines if k == 'table']
    flow = []
    for columnIndex, column in enumerate(columns):
        if not column:
            continue
        columnX = min(l['bbox'][0] for k, l in column)
        items = []
        stats = sorted([l for k, l in column if k == 'stat'], key=lambda l: l['bbox'][1])
        merged = []
        for line in stats:
            if merged and abs(merged[-1]['y'] - line['bbox'][1]) < 3:
                merged[-1]['text'] += ' ' + LineText(line)
            else:
                merged.append({'y': line['bbox'][1], 'text': LineText(line)})
        for stat in merged:
            items.append({'kind': 'stat', 'y': stat['y'], 'text': stat['text']})
        for kind, line in column:
            if kind == 'stat':
                continue
            items.append({'kind': kind, 'y': line['bbox'][1], 'bottom': line['bbox'][3],
                          'indented': line['bbox'][0] > columnX + INDENT, 'line': line})
        if table and columnIndex == (1 if min(l['bbox'][0] for l in table) >= split else 0):
            items.append({'kind': 'table', 'y': min(l['bbox'][1] for l in table), 'lines': table})
            table = []
        items.sort(key=lambda i: i['y'])
        for item in items:
            item['page'] = pageNumber
            item['column'] = (pageNumber, columnIndex)
        flow.extend(items)
    return flow


#Text
def Segments(spans):
    segments = []
    for span in spans:
        if span['font'].startswith('AzeretMono'):
            continue
        segments.append([span['text'], SpanStyle(span)])
    return segments


#Line-end hyphens
hyphenation = {'vocabulary': set(), 'joined': set(), 'kept': set(), 'undecided': set()}


def LoadVocabulary(doc):
    text = ' '.join(page.get_text() for page in doc)
    text = re.sub(r'\S+-[ \t]*\n\s*\S+', ' ', text)
    hyphenation['vocabulary'] = {w.lower() for w in re.findall(r"[A-Za-z]+(?:-[A-Za-z]+)*", text)}


def JoinsHyphen(left, right):
    fragment = re.search(r'([A-Za-z]+)-$', left)
    word = re.match(r'[a-z]+', right)
    if not fragment or not word:
        return False
    joined = (fragment.group(1) + word.group(0)).lower()
    kept = (fragment.group(1) + '-' + word.group(0)).lower()
    if joined in hyphenation['joined']:
        return True
    if kept in hyphenation['kept']:
        return False
    inJoined = joined in hyphenation['vocabulary']
    inKept = kept in hyphenation['vocabulary']
    if inJoined != inKept:
        return inJoined
    hyphenation['undecided'].add(kept)
    return False


def JoinText(left, right):
    left, right = left.rstrip(), right.lstrip()
    if not left.endswith('-'):
        return left + ' '
    return left[:-1] if JoinsHyphen(left, right) else left


def JoinLines(lines):
    out = ''
    for line in lines:
        out = JoinText(out, line) + line.lstrip() if out else line.strip()
    return out


def JoinSegments(target, segments):
    if target and segments:
        target[-1][0] = JoinText(target[-1][0], segments[0][0])
        segments[0][0] = segments[0][0].lstrip()
    target.extend(segments)


def ToMarkdown(segments):
    merged = []
    for text, style in segments:
        text = re.sub(r'\s+', ' ', text)
        if merged and merged[-1][1] == style:
            merged[-1][0] += text
        else:
            merged.append([text, style])
    out = ''
    for text, style in merged:
        marker = MARKERS[style]
        core = text.strip()
        if not core:
            out += text
            continue
        lead = text[:len(text) - len(text.lstrip())]
        trail = text[len(text.rstrip()):]
        out += lead + marker + core + marker + trail
    out = re.sub(r' +', ' ', out).strip()
    return re.sub(r'^(\*+)([^*]+?)\1:', r'\1\2:\1', out)


def TableMarkdown(lines):
    header = [l for l in lines if l['bbox'][1] == min(x['bbox'][1] for x in lines)]
    columnsX = sorted(l['bbox'][0] for l in header)
    rows = [l for l in lines if l not in header and l['bbox'][0] < columnsX[1] - INDENT]
    rows.sort(key=lambda l: l['bbox'][1])
    rowCenters = [(l['bbox'][1] + l['bbox'][3]) / 2 for l in rows]
    cells = [[[] for _ in columnsX] for _ in rows]
    for line in lines:
        if line in header:
            continue
        center = (line['bbox'][1] + line['bbox'][3]) / 2
        row = min(range(len(rows)), key=lambda r: abs(rowCenters[r] - center))
        col = max(i for i, x in enumerate(columnsX) if x <= line['bbox'][0] + INDENT)
        JoinSegments(cells[row][col], Segments(line['spans']))
    headerText = ' · '.join(LineText(l).strip() for l in sorted(header, key=lambda l: l['bbox'][0]))
    out = ['**' + headerText + '**']
    for row in cells:
        roll = ''.join(text for text, style in row[0]).strip()
        out.append(' · '.join([roll] + [ToMarkdown(cell) for cell in row[1:] if cell]))
    return out


def TitleCase(name):
    words = name.strip().lower().split(' ')
    return ' '.join(w if (i > 0 and w in SMALL_WORDS) else w[:1].upper() + w[1:] for i, w in enumerate(words))


def Key(name):
    return re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_')


def ParseStats(text):
    match = STAT_RE.search(text)
    number = NUMBER_RE.search(text)
    if not match:
        return None
    hd, armor, skill, ml = match.groups()
    return {
        'hd': int(hd) if hd.isdigit() else hd,
        'armor': int(armor or 0),
        'skill': int(skill) if skill.isdigit() else skill,
        'ml': int(ml) if ml.isdigit() else NO_MORALE,
        'number': number.group(1) if number else None,
    }


#Entries
def ParseFlow(flow, problems):
    entries = []
    orphans = []
    current = None
    groupFlavor = None
    lastColumn = None

    def Finish():
        nonlocal current, groupFlavor
        if current is None:
            return
        if current['stats'] is None:
            groupFlavor = JoinLines(current['flavor']) or groupFlavor
        else:
            if current['flavor']:
                groupFlavor = None
            entries.append(current)
        current = None

    for item in flow:
        kind = item['kind']
        if kind == 'name':
            Finish()
            current = {'name': TitleCase(LineText(item['line'])), 'page': item['page'], 'flavor': [],
                       'stats': None, 'paragraphs': [], 'groupFlavor': groupFlavor}
            lastColumn = item['column']
            continue
        if kind == 'stat':
            stats = ParseStats(item['text'])
            if stats is None:
                problems.append(f"p. {item['page']}: unreadable stat bar \"{item['text']}\"")
            elif current is None or current['stats'] is not None:
                Finish()
                orphans.append({'page': item['page'], 'stats': stats, 'index': len(entries)})
            else:
                current['stats'] = stats
            continue
        if current is None:
            if entries and kind != 'table':
                problems.append(f"p. {item['page']}: text outside any creature: \"{LineText(item['line']).strip()}\"")
            continue
        if kind == 'flavor' or (kind == 'body' and current['stats'] is None and not current['paragraphs']
                                and all(SpanStyle(s) == 'i' for s in item['line']['spans'])):
            current['flavor'].append(LineText(item['line']).strip())
            continue
        if kind == 'table':
            current['paragraphs'].append({'level': 0, 'table': TableMarkdown(item['lines'])})
            continue

        line = item['line']
        paragraphs = current['paragraphs']
        previous = paragraphs[-1] if paragraphs else None
        if kind == 'bullet':
            glyph = line['spans'][0]['text'].strip()
            paragraphs.append({'level': 2 if glyph == '○' else 1, 'segments': Segments(line['spans'])})
        elif previous and 'segments' in previous and (
                (item['indented'] and previous['level'] > 0) or
                (not item['indented'] and previous['level'] == 0 and
                 (item['column'] != lastColumn or item['y'] - previous['bottom'] < PARAGRAPH_GAP))):
            JoinSegments(previous['segments'], Segments(line['spans']))
        else:
            paragraphs.append({'level': 0, 'segments': Segments(line['spans'])})
        paragraphs[-1]['bottom'] = item['bottom']
        lastColumn = item['column']
    Finish()
    return entries, orphans


def EntryFromPdf(entry):
    lines = []
    for paragraph in entry['paragraphs']:
        if 'table' in paragraph:
            lines.extend(paragraph['table'])
            continue
        text = ToMarkdown(paragraph['segments'])
        prefix = {0: '', 1: '• ', 2: '&emsp;◦ '}[paragraph['level']]
        lines.append(prefix + text)
    flavor = JoinLines(entry['flavor']) or entry['groupFlavor']
    return {'name': entry['name'], 'page': entry['page'], 'flavor': flavor,
            'stats': entry['stats'], 'paragraphs': lines}


def Description(entry):
    parts = []
    if entry['flavor']:
        parts.append('*' + re.sub(r'\s+', ' ', entry['flavor']).strip() + '*')
    stats = entry['stats']
    extra = []
    if isinstance(stats['hd'], str):
        extra.append('**HD** ' + stats['hd'])
    if extra:
        parts.append(' · '.join(extra))
    attacks = [p for p in entry['paragraphs'] if p.startswith('**Attacks:**')]
    rest = [p for p in entry['paragraphs'] if p not in attacks]
    if attacks:
        parts.append('<br>'.join(attacks))
    if rest:
        text = rest[0]
        for paragraph in rest[1:]:
            text += ('<br><br>' if TABLE_HEADER_RE.match(paragraph) else '<br>') + paragraph
        parts.append(text)
    return '<br><br>'.join(parts)


#Overrides
def ApplyOverrides(entries, orphans, overrides, problems):
    byPage = {}
    for override in overrides:
        byPage.setdefault(override['page'], []).append(override)
    orphansByPage = {}
    for orphan in orphans:
        orphansByPage.setdefault(orphan['page'], []).append(orphan)

    inserts = []
    for page in sorted(set(byPage) | set(orphansByPage)):
        pageOverrides = byPage.get(page, [])
        pageOrphans = orphansByPage.get(page, [])
        if len(pageOverrides) != len(pageOrphans):
            problems.append(f"p. {page}: {len(pageOrphans)} stat bar(s) without a readable name, "
                            f"{len(pageOverrides)} override(s) in {OVERRIDES.name}")
            continue
        for override, orphan in zip(pageOverrides, pageOrphans):
            stats = {k: override[k] for k in ('hd', 'armor', 'skill', 'ml', 'number')}
            if stats != orphan['stats']:
                problems.append(f"p. {page}: override \"{override['name']}\" has {stats}, the PDF has {orphan['stats']}")
            inserts.append((orphan['index'], {'name': override['name'], 'page': page, 'flavor': override['flavor'],
                                              'stats': stats, 'paragraphs': override['paragraphs']}))
    for index, entry in reversed(inserts):
        entries.insert(index, entry)
    return entries


#Output
def WriteOutputs(entries):
    presets = {}
    strings = {}
    for entry in entries:
        key = Key(entry['name'])
        stats = entry['stats']
        reduction = next((int(m.group(1)) for p in entry['paragraphs']
                          for m in [DAMAGE_REDUCTION_RE.search(p)] if m), 0)
        presets[key] = {'Armor': stats['armor'], 'DamageReduction': reduction, 'HD': stats['hd'],
                        'Morale': stats['ml'], 'Skill': stats['skill']}
        strings[key + '_name'] = entry['name']
        strings[key + '_md_description'] = Description(entry)

    OUT_JSON.write_text(json.dumps(presets, indent=4, ensure_ascii=False) + '\n', encoding='utf-8')

    lang = OUT_LANG.read_text(encoding='utf-8')
    block = ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in strings.items())
    pattern = re.compile(r'(\n  "preset_enemies": \{\n).*?(\n  \})', re.S)
    if not pattern.search(lang):
        sys.exit(f'No "preset_enemies" block found in {OUT_LANG.name}')
    lang = pattern.sub(lambda m: m.group(1) + block + m.group(2), lang, count=1)
    json.loads(lang)
    OUT_LANG.write_text(lang, encoding='utf-8')


def main():
    dump = '--dump' in sys.argv
    check = '--check' in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    doc = pymupdf.open(args[0] if args else PDF)
    overrides = json.loads(OVERRIDES.read_text(encoding='utf-8'))
    hyphenation['joined'] = set(overrides['joinedWords'])
    hyphenation['kept'] = set(overrides['keptHyphens'])
    LoadVocabulary(doc)
    problems = []
    flow = []
    for pageNumber, lines in ReadPages(doc):
        flow.extend(PageFlow(pageNumber, lines))
    parsed, orphans = ParseFlow(flow, problems)
    entries = ApplyOverrides([EntryFromPdf(e) for e in parsed], orphans, overrides['creatures'], problems)
    for word in sorted(hyphenation['undecided']):
        problems.append(f'line-end hyphen "{word}": add it to joinedWords or keptHyphens in {OVERRIDES.name}')

    keys = [Key(e['name']) for e in entries]
    for key in {k for k in keys if keys.count(k) > 1}:
        problems.append(f'duplicate key "{key}"')
    for entry in entries:
        if not any(p.startswith('**Attacks:**') for p in entry['paragraphs']):
            problems.append(f"p. {entry['page']}: {entry['name']} has no Attacks line")

    if dump:
        for entry in entries:
            print(f"== {entry['name']} (p. {entry['page']}) {entry['stats']}")
            print(Description(entry).replace('<br>', '\n'))
            print()

    pages = sorted({e['page'] for e in entries})
    print(f'{len(entries)} creatures, pp. {pages[0]}-{pages[-1]}', file=sys.stderr)
    for problem in problems:
        print('  ' + problem, file=sys.stderr)
    if problems:
        sys.exit(1)
    if not dump and not check:
        WriteOutputs(entries)
        print(f'Wrote {OUT_JSON.relative_to(ROOT)} and the preset_enemies block of {OUT_LANG.relative_to(ROOT)}',
              file=sys.stderr)


main()
