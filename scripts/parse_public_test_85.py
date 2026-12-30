#!/usr/bin/env python3
"""
Parse the 4 pasted NCLEX question files (85 questions total) into the client
public-test data module — WITH PROPER LAYERED NGN CASE STUDY HANDLING.

Case studies (must stay grouped, in order, with scenario context):
  case-1  ACUTE CORONARY SYNDROME     Q51-56  (file 3)
  case-2  PEDIATRIC DKA               Q57-60  (file 3)
  case-3  POSTPARTUM EMERGENCY        Q63-68  (file 4)
  case-4  SEPSIS                      Q69-74  (file 4)
  case-5  SICKLE CELL EMERGENCY       Q75-80  (file 4)

"New Information" items inside a case get their update text split out of the
stem into `newInformation` so the UI can render it as an NGN-style box.

Q1-50 are reused from scripts/public_test_batch_60.json (already verified).

Output: client/src/data/publicTestQuestions.js (85 entries)
"""
import json
import re
import os

UPLOAD_DIR = "/home/z/my-project/upload"
FILES = [
    "Pasted Content_1788413900621.txt",  # Q1-20
    "Pasted Content_1788414022239.txt",  # Q21-40
    "Pasted Content_1788414927773.txt",  # Q41-60 (case studies 1-2)
    "Pasted Content_1788557923614.txt",  # Q61-85 (case studies 3-5)
]
BATCH_JSON = "/home/z/my-project/scripts/public_test_batch_60.json"
OUT_JS = "/home/z/my-project/Nclex-Keys-International/client/src/data/publicTestQuestions.js"

CLIENT_NEEDS = {
    'Management of Care', 'Safety and Infection Control',
    'Health Promotion and Maintenance', 'Psychosocial Integrity',
    'Basic Care and Comfort', 'Pharmacological and Parenteral Therapies',
    'Reduction of Risk Potential', 'Physiological Adaptation',
    'Clinical Judgment', 'Recognize Cues', 'Analyze Cues',
    'Prioritize Hypotheses', 'Generate Solutions', 'Take Actions',
    'Evaluate Outcomes',
}

CATEGORY_MAP = {
    'Adult Health': 'Adult Health', 'Cardiovascular': 'Adult Health',
    'Emergency and Critical Care': 'Critical Care', 'Endocrine': 'Adult Health',
    'Fundamentals': 'Fundamentals', 'Gastrointestinal': 'Adult Health',
    'Hematology': 'Adult Health', 'Integumentary': 'Adult Health',
    'Leadership and Management': 'Leadership & Management',
    'Maternity': 'Maternal & Newborn Health', 'Mental Health': 'Mental Health',
    'Neurological': 'Adult Health', 'Oncology': 'Adult Health',
    'Pediatrics': 'Pediatrics', 'Pharmacology': 'Pharmacology',
    'Renal': 'Adult Health', 'Respiratory': 'Adult Health',
    'Management of Care': 'Leadership & Management',
}

SECTION_HEADERS = [
    'CORRECT ANSWER', 'MAJOR CONCEPT', 'CORRECT OPTIONS', 'CORRECT OPTION',
    'INCORRECT OPTIONS', 'INCORRECT OPTION', 'CLOSEST DISTRACTOR',
    'NURSING EXAM KEYS REASONING',
]
BLOCK_STOPPERS = re.compile(
    r'^(QUESTION \d+|Nursing Exam Keys|Nursing Exam Keys.*COMPLETE|QUESTIONS \d+ TO \d+|LAYERED NGN CASE STUDY \d+)$'
)
OPTION_LINE = re.compile(r'^([A-F])\.\s+(.+)$')
CASE_TITLE_STOP = re.compile(r'^(QUESTION \d+|Category:|LAYERED NGN)')
QWORD = re.compile(r'^(Which|What|How)\b')

# Manual overrides: {qnum: index (into post-NI lines) where the question starts}
NI_SPLIT_OVERRIDES = {}

CASE_DISPLAY_TITLES = {
    1: 'Acute Coronary Syndrome',
    2: 'Pediatric DKA',
    3: 'Postpartum Emergency',
    4: 'Sepsis',
    5: 'Sickle Cell Emergency',
}

# Curated case intros are derived from item-1 stems (scenario + vitals,
# trailing question stripped) — see build_case_intro().


def read_all_text():
    parts = []
    for f in FILES:
        with open(os.path.join(UPLOAD_DIR, f), encoding='utf-8') as fh:
            parts.append(fh.read())
    return '\n'.join(parts)


def split_blocks(text):
    """Return (blocks, case_of, case_title_of).
    Tracks LAYERED NGN CASE STUDY headers so each QUESTION block knows
    which case it belongs to."""
    lines = text.split('\n')
    blocks = {}
    case_of = {}
    case_title_of = {}
    current_num = None
    current_case = None
    current_case_title = None
    pending_case = None
    for line in lines:
        s = line.strip()
        m = re.match(r'^QUESTION (\d+)$', s)
        if m:
            current_num = int(m.group(1))
            blocks[current_num] = []
            if pending_case is not None:
                current_case = pending_case
                current_case_title = None  # resolved below
                pending_case = None
            case_of[current_num] = current_case
            continue
        m = re.match(r'^QUESTIONS \d+ TO \d+$', s)
        if m:
            # New range header: standalone range unless a LAYERED marker follows
            current_num = -1
            pending_case = None
            current_case = None
            current_case_title = None
            continue
        m = re.match(r'^LAYERED NGN CASE STUDY (\d+)$', s)
        if m:
            pending_case = int(m.group(1))
            current_num = -1
            continue
        if pending_case is not None and current_case_title is None and not CASE_TITLE_STOP.match(s) and s:
            # first non-empty line after the LAYERED marker = case title
            # (remember it even before the first QUESTION arrives)
            case_titles = CASE_TITLES
            case_titles[pending_case] = s
            current_case_title = s
            continue
        if current_num is None:
            continue
        if BLOCK_STOPPERS.match(s):
            current_num = -1
            continue
        if current_num >= 0:
            blocks[current_num].append(line)
    return blocks, case_of


CASE_TITLES = {}


def is_section_header(line):
    return line in SECTION_HEADERS


def parse_letter_groups(lines):
    items = []
    cur = None
    for line in lines:
        s = line.strip()
        m = OPTION_LINE.match(s)
        if m:
            if cur:
                items.append(cur)
            cur = {'letter': m.group(1), 'text': m.group(2).strip(), 'explanation': []}
        elif s and cur is not None:
            cur['explanation'].append(s)
    if cur:
        items.append(cur)
    return items


def split_new_information(stem_lines, qnum):
    """Split stem at the 'New Information' marker.
    Returns (pre_lines, new_info_lines, question_lines)."""
    if 'New Information' not in stem_lines:
        return stem_lines, [], []
    ni_idx = stem_lines.index('New Information')
    post = [l for l in stem_lines[ni_idx + 1:]]
    # question starts at the last line matching a question word or ending with '?'
    q_start = None
    for i, l in enumerate(post):
        if QWORD.match(l) or l.endswith('?'):
            q_start = i  # keep the LAST match
    if qnum in NI_SPLIT_OVERRIDES:
        q_start = NI_SPLIT_OVERRIDES[qnum]
    if q_start is None:
        q_start = len(post)  # everything stays in newInformation (flag for review)
    return stem_lines[:ni_idx], post[:q_start], post[q_start:]


def parse_block(num, lines):
    q = {'number': num}
    content = list(lines)
    meta_idx = {}
    for i, l in enumerate(content):
        s = l.strip()
        for key, prefix in (('category', 'Category:'), ('subcategory', 'Subcategory:'),
                            ('clientNeed', 'Client Need Category:'), ('difficulty', 'Difficulty Level:')):
            if s.startswith(prefix) and key not in meta_idx:
                meta_idx[key] = (i, s[len(prefix):].strip())
    assert set(meta_idx) == {'category', 'subcategory', 'clientNeed', 'difficulty'}, \
        f"Q{num}: missing metadata {set(meta_idx)}"

    q['categoryRaw'] = meta_idx['category'][1]
    q['subcategory'] = meta_idx['subcategory'][1]
    q['clientNeed'] = meta_idx['clientNeed'][1]
    q['difficulty'] = meta_idx['difficulty'][1].lower()
    assert q['clientNeed'] in CLIENT_NEEDS, f"Q{num}: bad clientNeed {q['clientNeed']}"
    assert q['difficulty'] in ('easy', 'medium', 'hard'), f"Q{num}: bad difficulty"

    first_meta = min(i for i, _ in meta_idx.values())
    header_pos = []
    for i in range(first_meta + 1, len(content)):
        s = content[i].strip()
        if is_section_header(s):
            header_pos.append((i, s))
        elif BLOCK_STOPPERS.match(s):
            header_pos.append((i, '__END__'))
            break
    header_pos.append((len(content), '__END__'))

    def section_slice(start_header):
        for idx, (i, h) in enumerate(header_pos):
            if h == start_header:
                j = header_pos[idx + 1][0]
                return [l for l in content[i + 1:j]]
        return None

    diff_i = meta_idx['difficulty'][0]
    ca_i = next(i for i, h in header_pos if h == 'CORRECT ANSWER')
    stem_lines = []
    for l in content[diff_i + 1:ca_i]:
        s = l.strip()
        if OPTION_LINE.match(s):
            break
        if s:
            stem_lines.append(s)
    q['stemLines'] = stem_lines
    q['isSata'] = any('select all that apply' in s.lower() for s in stem_lines)

    pre, new_info, question = split_new_information(stem_lines, num)
    q['preLines'] = pre
    q['newInfoLines'] = new_info
    q['questionLines'] = question

    opts = {}
    order = []
    for l in content[diff_i + 1:ca_i]:
        m = OPTION_LINE.match(l.strip())
        if m:
            opts[m.group(1)] = m.group(2).strip()
            order.append(m.group(1))
    q['options'] = [{'letter': k, 'text': opts[k]} for k in order]
    assert len(order) >= 3, f"Q{num}: too few options"

    ca_lines = section_slice('CORRECT ANSWER') or []
    correct_letters = []
    for l in ca_lines:
        s = l.strip()
        m = OPTION_LINE.match(s)
        if m:
            correct_letters.append(m.group(1))
        elif re.match(r'^[A-F](\s*,\s*[A-F])+\s*$', s):
            correct_letters += [c.strip() for c in s.split(',')]
    assert correct_letters, f"Q{num}: no correct letters found"
    for cl in correct_letters:
        assert cl in opts, f"Q{num}: correct letter {cl} not in options"
    q['correctLetters'] = correct_letters
    if q['isSata']:
        assert len(correct_letters) >= 2, f"Q{num}: SATA with <2 correct"
    else:
        assert len(correct_letters) == 1, f"Q{num}: MC with {len(correct_letters)} correct"

    mc = section_slice('MAJOR CONCEPT') or []
    q['majorConcept'] = '\n'.join([l.strip() for l in mc if l.strip()])
    assert q['majorConcept'], f"Q{num}: empty MAJOR CONCEPT"

    co = section_slice('CORRECT OPTIONS')
    if co is None:
        co = section_slice('CORRECT OPTION')
        groups = parse_letter_groups(co or [])
        if groups:
            q['correctDetail'] = groups[0]
        else:
            prose = [l.strip() for l in (co or []) if l.strip()]
            assert prose, f"Q{num}: empty CORRECT OPTION section"
            q['correctDetail'] = {'letter': correct_letters[0], 'text': opts[correct_letters[0]],
                                  'explanation': prose}
    else:
        groups = parse_letter_groups(co)
        q['correctGroups'] = groups
    if q['isSata']:
        assert 'correctGroups' in q and q['correctGroups'], f"Q{num}: SATA missing CORRECT OPTIONS"
    else:
        assert q.get('correctDetail'), f"Q{num}: MC missing CORRECT OPTION"

    io = section_slice('INCORRECT OPTIONS')
    q['incorrectGroups'] = parse_letter_groups(io) if io is not None else []

    cd_lines = section_slice('CLOSEST DISTRACTOR') or []
    cd = parse_letter_groups(cd_lines)
    if cd:
        q['closestDistractor'] = cd[0]
    else:
        prose = [l.strip() for l in cd_lines if l.strip()]
        assert prose, f"Q{num}: missing CLOSEST DISTRACTOR"
        q['closestDistractor'] = {'letter': None, 'text': None, 'explanation': prose}

    rk = section_slice('NURSING EXAM KEYS REASONING') or []
    q['reasoning'] = [l.strip() for l in rk if l.strip()]
    assert q['reasoning'], f"Q{num}: empty reasoning"
    return q


def compose_rationale(q):
    lines = []
    lines.append('**MAJOR CONCEPT**')
    lines.append(q['majorConcept'])
    lines.append('')
    if q['isSata']:
        lines.append('**CORRECT OPTIONS**')
        for g in q['correctGroups']:
            lines.append(f"{g['letter']}. {g['text']}")
            if g['explanation']:
                lines.append('\n'.join(g['explanation']))
            lines.append('')
    else:
        d = q['correctDetail']
        lines.append(f"**CORRECT OPTION: {d['letter'].upper()}**")
        lines.append('\n'.join(d['explanation']))
        lines.append('')
    if q['incorrectGroups']:
        lines.append('**INCORRECT OPTIONS**')
        for g in q['incorrectGroups']:
            lines.append(f"{g['letter']}. {g['text']}")
            if g['explanation']:
                lines.append('\n'.join(g['explanation']))
            lines.append('')
    d = q['closestDistractor']
    lines.append('**CLOSEST DISTRACTOR**')
    if d.get('letter'):
        lines.append(f"{d['letter']}. {d['text']}")
    if d['explanation']:
        lines.append('\n'.join(d['explanation']))
    lines.append('')
    lines.append('**NURSING EXAM KEYS REASONING**')
    for point in q['reasoning']:
        lines.append(f"• {point}")
    return '\n'.join(lines).strip()


def build_case_intro(stem_lines):
    """Item-1 stem minus the trailing question = the case overview text."""
    cut = len(stem_lines)
    for i, l in enumerate(stem_lines):
        if QWORD.match(l) and l.endswith('?'):
            cut = i
            break
    return '\n'.join(stem_lines[:cut]).strip()


# ────────────────────────────────────────────────────────────────────────
# One-off NGN items in the final batch
#   Q84 = BOW-TIE (condition / actions / parameters)
#   Q85 = CLOZE DROP-DOWN (two blanks)
# ────────────────────────────────────────────────────────────────────────

SPECIAL_HEADERS = [
    'CORRECT ANSWER', 'MAJOR CONCEPT', 'CORRECT CONDITION', 'INCORRECT CONDITIONS',
    'CORRECT ACTIONS', 'INCORRECT ACTIONS', 'CORRECT PARAMETERS', 'INCORRECT PARAMETERS',
    'CORRECT OPTION', 'INCORRECT OPTIONS', 'CLOSEST DISTRACTOR', 'NURSING EXAM KEYS REASONING',
]


def parse_segments(content, start_idx):
    """Split lines at (repeated) section headers → ordered [(header, [lines])]."""
    segs = []
    cur_header = '__PREAMBLE__'
    cur = []
    for l in content[start_idx:]:
        s = l.strip()
        if s in SPECIAL_HEADERS:
            segs.append((cur_header, cur))
            cur_header = s
            cur = []
        else:
            cur.append(l)
    segs.append((cur_header, cur))
    return segs


def meta_of(content):
    meta = {}
    for l in content:
        s = l.strip()
        for key, prefix in (('category', 'Category:'), ('subcategory', 'Subcategory:'),
                            ('clientNeed', 'Client Need Category:'), ('difficulty', 'Difficulty Level:')):
            if s.startswith(prefix) and key not in meta:
                meta[key] = s[len(prefix):].strip()
    assert set(meta) == {'category', 'subcategory', 'clientNeed', 'difficulty'}, f"meta missing: {meta}"
    meta['difficulty'] = meta['difficulty'].lower()
    return meta


def parse_bowtie_84(content):
    """Q84 — warfarin bow-tie. Returns a client entry."""
    meta = meta_of(content)
    # stem: after Difficulty line up to the BOW-TIE marker
    diff_i = next(i for i, l in enumerate(content) if l.strip().startswith('Difficulty Level:'))
    bow_i = next(i for i, l in enumerate(content) if l.strip() == 'BOW-TIE')
    stem_lines = [l.strip() for l in content[diff_i + 1:bow_i] if l.strip()]
    stem = '\n'.join(stem_lines)

    # option groups: between task sentences
    task_specs = [
        ('Potential Condition', 'Select the most likely condition.', 'single'),
        ('Actions to Anticipate', 'Select two actions the nurse should anticipate.', 'multi'),
        ('Parameters to Monitor', 'Select two parameters to monitor most closely.', 'multi'),
    ]
    task_idx = []
    for _, task, _sel in task_specs:
        task_idx.append(next(i for i, l in enumerate(content) if l.strip() == task))
    ca_i = next(i for i, l in enumerate(content) if l.strip() == 'CORRECT ANSWER')
    groups = []
    for gi, (label, task, select) in enumerate(task_specs):
        lo = task_idx[gi] + 1
        hi = task_idx[gi + 1] if gi + 1 < len(task_idx) else ca_i
        opts = []
        for l in content[lo:hi]:
            m = OPTION_LINE.match(l.strip())
            if m:
                opts.append(m.group(2).strip())
        assert len(opts) == 6, f"Q84 group {label}: expected 6 options, got {len(opts)}"
        groups.append({'label': label, 'task': task, 'select': select, 'options': opts})

    # correct answers from the CORRECT ANSWER section
    segs = parse_segments(content, ca_i)
    ca_lines = [l.strip() for h, ls in segs if h == 'CORRECT ANSWER' for l in ls if l.strip()]
    correct = {}
    cur_label = None
    label_map = {'Potential Condition': 'Potential Condition', 'Actions': 'Actions to Anticipate',
                 'Parameters to Monitor': 'Parameters to Monitor'}
    for l in ca_lines:
        if l in label_map:
            cur_label = label_map[l]
            correct[cur_label] = []
        elif cur_label and OPTION_LINE.match(l):
            correct[cur_label].append(OPTION_LINE.match(l).group(2).strip())
    assert set(correct) == set(label_map.values()), f"Q84 correct parse: {correct}"
    assert all(len(v) >= 1 for v in correct.values())

    # rationale
    seg_map = {}
    for h, ls in segs:
        seg_map.setdefault(h, []).append([x.strip() for x in ls if x.strip()])

    def groups_from(lineset):
        return parse_letter_groups(lineset)

    r = ['**MAJOR CONCEPT**', '\n'.join(seg_map['MAJOR CONCEPT'][0]), '']
    r.append('**CORRECT CONDITION: A**')
    cond = groups_from(seg_map['CORRECT CONDITION'][0])
    r.append('\n'.join(cond[0]['explanation']) if cond and cond[0]['explanation'] else '')
    r.append('')
    for header, title in (('INCORRECT CONDITIONS', 'INCORRECT CONDITIONS'),
                          ('CORRECT ACTIONS', None), ('INCORRECT ACTIONS', None),
                          ('CORRECT PARAMETERS', None), ('INCORRECT PARAMETERS', None)):
        ls = seg_map.get(header, [[]])[0]
        gs = groups_from(ls)
        if header == 'CORRECT ACTIONS':
            r.append('**CORRECT ACTIONS: A, B**')
            for g in gs:
                r.append(f"{g['letter']}. {g['text']}")
                if g['explanation']:
                    r.append('\n'.join(g['explanation']))
                r.append('')
        elif header == 'CORRECT PARAMETERS':
            r.append('**CORRECT PARAMETERS: A, B**')
            for g in gs:
                r.append(f"{g['letter']}. {g['text']}")
                if g['explanation']:
                    r.append('\n'.join(g['explanation']))
                r.append('')
        else:
            r.append(f'**{title or header}**')
            for g in gs:
                r.append(f"{g['letter']}. {g['text']}")
                if g['explanation']:
                    r.append('\n'.join(g['explanation']))
                r.append('')
    cd = groups_from(seg_map['CLOSEST DISTRACTOR'][0])
    r.append('**CLOSEST DISTRACTOR**')
    if cd:
        r.append(f"{cd[0]['letter']}. {cd[0]['text']}")
        if cd[0]['explanation']:
            r.append('\n'.join(cd[0]['explanation']))
    r.append('')
    r.append('**NURSING EXAM KEYS REASONING**')
    for point in seg_map['NURSING EXAM KEYS REASONING'][0]:
        r.append(f"• {point}")
    rationale = '\n'.join(x for x in r).strip()

    return {
        'type': 'bow-tie',
        'category': meta['category'],
        'subcategory': meta['subcategory'],
        'clientNeed': meta['clientNeed'],
        'difficulty': meta['difficulty'],
        'questionText': stem,
        'bowtieGroups': groups,
        'correctAnswer': correct,
        'rationale': rationale,
    }


def parse_cloze_85(content):
    """Q85 — SIADH cloze drop-down. Returns a client entry."""
    meta = meta_of(content)
    diff_i = next(i for i, l in enumerate(content) if l.strip().startswith('Difficulty Level:'))
    cloze_i = next(i for i, l in enumerate(content) if l.strip() == 'CLOZE DROP-DOWN')
    stem = '\n'.join([l.strip() for l in content[diff_i + 1:cloze_i] if l.strip()])
    # instruction + template sentence
    instr_i = next(i for i, l in enumerate(content) if l.strip() == 'Complete the statement.')
    fb_i = next(i for i, l in enumerate(content) if l.strip() == 'First Blank')
    template_lines = [l.strip() for l in content[instr_i + 1:fb_i] if l.strip()]
    template = ' '.join(template_lines)
    assert template.count('blank') == 2, f"Q85 template blanks: {template}"
    template = template.replace(' blank,', ' {blank1},', 1).replace(' blank ', ' {blank2} ', 1)
    assert '{blank1}' in template and '{blank2}' in template, f"Q85 template: {template}"

    ca_i = next(i for i, l in enumerate(content) if l.strip() == 'CORRECT ANSWER')
    # blank options: between First Blank / Second Blank / CORRECT ANSWER
    sb_i = next(i for i, l in enumerate(content) if l.strip() == 'Second Blank')
    def opts_between(lo, hi):
        out = []
        for l in content[lo:hi]:
            m = OPTION_LINE.match(l.strip())
            if m:
                out.append(m.group(2).strip())
        return out
    blank1_opts = opts_between(fb_i + 1, sb_i)
    blank2_opts = opts_between(sb_i + 1, ca_i)
    assert len(blank1_opts) == 6 and len(blank2_opts) == 6, "Q85 blank options"

    segs = parse_segments(content, ca_i)
    seg_map = {}
    for h, ls in segs:
        seg_map.setdefault(h, []).append([x.strip() for x in ls if x.strip()])
    # correct answers
    ca_lines = [l for l in seg_map['CORRECT ANSWER'][0]]
    correct = {}
    cur = None
    for l in ca_lines:
        if l == 'First Blank':
            cur = 'blank1'
        elif l == 'Second Blank':
            cur = 'blank2'
        elif cur and OPTION_LINE.match(l):
            correct[cur] = OPTION_LINE.match(l).group(2).strip()
    assert set(correct) == {'blank1', 'blank2'}, f"Q85 correct: {correct}"

    r = ['**MAJOR CONCEPT**', '\n'.join(seg_map['MAJOR CONCEPT'][0]), '']
    co_sets = seg_map['CORRECT OPTION']       # two sets (first blank, second blank)
    io_sets = seg_map['INCORRECT OPTIONS']    # two sets
    for bi, (bkey, blabel) in enumerate((('blank1', 'FIRST BLANK'), ('blank2', 'SECOND BLANK'))):
        gs = parse_letter_groups(co_sets[bi])
        letter = next(g['letter'] for g in gs if g['text'] == correct[bkey])
        r.append(f'**{blabel} — CORRECT OPTION: {letter}**')
        r.append('\n'.join(gs[next(i for i, g in enumerate(gs) if g['text'] == correct[bkey])]['explanation']))
        r.append('')
        r.append('**INCORRECT OPTIONS**')
        for g in parse_letter_groups(io_sets[bi]):
            if g['text'] == correct[bkey]:
                continue
            r.append(f"{g['letter']}. {g['text']}")
            if g['explanation']:
                r.append('\n'.join(g['explanation']))
            r.append('')
    cd = parse_letter_groups(seg_map['CLOSEST DISTRACTOR'][0])
    r.append('**CLOSEST DISTRACTOR**')
    if cd:
        r.append(f"{cd[0]['letter']}. {cd[0]['text']}")
        if cd[0]['explanation']:
            r.append('\n'.join(cd[0]['explanation']))
    r.append('')
    r.append('**NURSING EXAM KEYS REASONING**')
    for point in seg_map['NURSING EXAM KEYS REASONING'][0]:
        r.append(f"• {point}")
    rationale = '\n'.join(r).strip()

    return {
        'type': 'cloze-dropdown',
        'category': meta['category'],
        'subcategory': meta['subcategory'],
        'clientNeed': meta['clientNeed'],
        'difficulty': meta['difficulty'],
        'questionText': stem,
        'clozeInstruction': 'Complete the statement.',
        'clozeTemplate': template,
        'clozeBlanks': [
            {'key': 'blank1', 'label': 'First Blank', 'options': blank1_opts},
            {'key': 'blank2', 'label': 'Second Blank', 'options': blank2_opts},
        ],
        'correctAnswer': correct,
        'rationale': rationale,
    }


def main():
    text = read_all_text()
    blocks, case_of = split_blocks(text)
    nums = sorted(blocks)
    assert nums == list(range(1, 86)), f"unexpected question numbers: {nums}"

    # Q84 (bow-tie) and Q85 (cloze) use dedicated NGN parsers
    parsed = {n: parse_block(n, blocks[n]) for n in nums if n not in (84, 85)}
    parsed[84] = parse_bowtie_84(blocks[84])
    parsed[85] = parse_cloze_85(blocks[85])

    # ── review report for case studies + New Information splits ──
    print('=' * 70)
    print('CASE STUDY REVIEW')
    print('=' * 70)
    cases = {}
    for n in nums:
        c = case_of.get(n)
        if c:
            cases.setdefault(c, []).append(n)
    for c in sorted(cases):
        members = cases[c]
        title = CASE_TITLES.get(c, '(no title captured)')
        print(f"\nCASE {c}: {title}  -> questions {members}")
        assert members == list(range(members[0], members[0] + len(members)))
        intro = build_case_intro(parsed[members[0]]['stemLines'])
        print(f"  INTRO ({len(intro)} chars): {intro!r}")
        for n in members:
            q = parsed[n]
            ni = 'NI' if q['newInfoLines'] else '--'
            print(f"  Q{n} [{ni}] questionLines={q['questionLines']!r}")
            if q['newInfoLines']:
                print(f"       newInfo={q['newInfoLines']!r}")

    # ── build client entries ──
    with open(BATCH_JSON, encoding='utf-8') as fh:
        batch60 = json.load(fh)
    by_num = {q['number']: q for q in batch60}

    entries = []
    for n in range(1, 51):
        q = by_num[n]
        entries.append({
            'type': q['type'],
            'category': q.get('categoryRaw', q.get('category', '')),
            'subcategory': q.get('subcategory', ''),
            'clientNeed': q['clientNeed'],
            'difficulty': q.get('difficulty', ''),
            'questionText': q['questionText'],
            'options': q['options'],
            'rationale': q['rationale'],
            'correctAnswer': ';'.join(q['correctAnswers']) if q['type'] == 'sata' else q['correctAnswers'][0],
        })

    for n in range(51, 86):
        if n in (84, 85):
            # dedicated NGN entries already carry the full client shape
            entries.append(parsed[n])
            continue
        q = parsed[n]
        c = case_of.get(n)
        entry = {
            'type': 'sata' if q['isSata'] else 'multiple-choice',
            'category': q['categoryRaw'],
            'subcategory': q['subcategory'],
            'clientNeed': q['clientNeed'],
            'difficulty': q['difficulty'],
            'options': [o['text'] for o in q['options']],
            'rationale': compose_rationale(q),
        }
        if q['newInfoLines']:
            assert q['questionLines'], f"Q{n}: NI split found no question lines — add NI_SPLIT_OVERRIDES[{n}]"
            info_lines = list(q['preLines']) + list(q['newInfoLines'])
            entry['newInformation'] = '\n'.join([l for l in info_lines if l.strip()])
            entry['questionText'] = '\n'.join(q['questionLines'])
        else:
            entry['questionText'] = '\n'.join(q['stemLines'])
        correct_texts = [o['text'] for o in q['options'] if o['letter'] in q['correctLetters']]
        entry['correctAnswer'] = ';'.join(correct_texts) if entry['type'] == 'sata' else correct_texts[0]
        if c:
            members = cases[c]
            entry['caseStudy'] = {
                'id': f'case-{c}',
                'title': CASE_DISPLAY_TITLES.get(c, f'Case Study {c}'),
                'part': members.index(n) + 1,
                'totalParts': len(members),
                'intro': build_case_intro(parsed[members[0]]['stemLines']),
            }
        entries.append(entry)

    assert len(entries) == 85, f"expected 85 entries, got {len(entries)}"

    os.makedirs(os.path.dirname(OUT_JS), exist_ok=True)
    with open(OUT_JS, 'w', encoding='utf-8') as fh:
        fh.write('/**\n')
        fh.write(' * Public knowledge test question bank — 85 questions (Nursing Exam Keys International Institute).\n')
        fh.write(' * Generated from the full content drop (questions 1-85).\n')
        fh.write(' * Includes 5 LAYERED NGN CASE STUDIES (Q51-56, Q57-60, Q63-68, Q69-74, Q75-80):\n')
        fh.write(' *   - caseStudy { id, title, part, totalParts, intro } groups the items;\n')
        fh.write(' *     the UI keeps each case contiguous and shows the scenario overview.\n')
        fh.write(' *   - `newInformation` carries the NGN update text shown in its own box.\n')
        fh.write(' * Rationales use the standard house structure and travel with each submission,\n')
        fh.write(' * so users who sign up with the same email see them in Previous Tests.\n')
        fh.write(' * Types: multiple-choice | sata (normalizeQuestions handles the rest).\n')
        fh.write(' */\n')
        fh.write('export const PUBLIC_TEST_QUESTIONS = ')
        fh.write(json.dumps(entries, ensure_ascii=False, indent=2))
        fh.write(';\n')

    sata = sum(1 for e in entries if e['type'] == 'sata')
    cs = sum(1 for e in entries if e.get('caseStudy'))
    print('\n' + '=' * 70)
    print(f"Generated {len(entries)} entries ({sata} SATA, {85 - sata} MC, {cs} case-study items)")
    print(f"JS -> {OUT_JS}")


if __name__ == '__main__':
    main()
