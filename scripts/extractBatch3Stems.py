#!/usr/bin/env python3
"""Extract question stems from Batch 3 file (Q41-Q60) using line-by-line parsing."""

import re
import json
from pathlib import Path

SRC = Path("/home/z/my-project/upload/Pasted Content_1786897978928.txt")
OUT = Path("/home/z/my-project/repos/Nclex-Keys-International/scripts/batch3Stems.json")

text = SRC.read_text(encoding="utf-8")
lines = text.split("\n")

stems = []
i = 0
while i < len(lines):
    line = lines[i].strip()
    # Match "QUESTION 41" etc.
    m = re.match(r"^QUESTION\s+(\d+)$", line)
    if m:
        qnum = int(m.group(1))
        # Next non-empty line should be "QUESTION"
        # Then the stem follows
        j = i + 1
        # Skip "QUESTION" header line
        while j < len(lines) and lines[j].strip() != "QUESTION":
            j += 1
        # Skip "QUESTION" itself
        if j < len(lines):
            j += 1
        # Skip blank lines
        while j < len(lines) and lines[j].strip() == "":
            j += 1
        # Now collect stem lines until we hit "A." option
        stem_lines = []
        while j < len(lines) and not re.match(r"^A\.\s", lines[j]):
            stem_lines.append(lines[j].rstrip())
            j += 1
        stem = "\n".join(stem_lines).strip()
        # Remove trailing empty lines
        stem = re.sub(r"\n{3,}", "\n\n", stem)
        stems.append({"qnum": qnum, "stem": stem})
        i = j
    else:
        i += 1

print(f"Extracted {len(stems)} question stems")
for s in stems:
    print(f"  Q{s['qnum']}: {s['stem'][:90].replace(chr(10), ' | ')}...")

OUT.write_text(json.dumps(stems, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"\nWrote {OUT}")
