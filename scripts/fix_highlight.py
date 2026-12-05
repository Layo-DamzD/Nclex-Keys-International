"""Fix highlight question rendering in TestSession.jsx
Two blocks: standalone (line 2867-2940) and case-study sub-question (line 2252-2325)
"""

filepath = '/home/z/my-project/Nclex-Keys-International/client/src/components/TestSession.jsx'
with open(filepath, 'r') as f:
    lines = f.readlines()

# ── Block 1: Standalone highlight (lines 2867-2940, 0-indexed 2866-2939) ──
new_standalone = '''        {currentQ.type === 'highlight' && (
          <div className="highlight-container">
            <p className="text-muted mb-3">
              <i className="fas fa-highlighter me-2"></i>
              Tap the correct word(s) below:
            </p>
            <div className="hl-text-box">
              {(() => {
                const words = (currentQ.questionText || '').split(/\\s+/).filter(w => w.trim());
                let selectableIndices = currentQ.highlightSelectableWords || [];
                if (!Array.isArray(selectableIndices) || selectableIndices.length === 0) {
                  if (currentQ.correctAnswer) {
                    const correctWords = String(currentQ.correctAnswer).split('|').map(w => w.trim().toLowerCase());
                    selectableIndices = words
                      .map((w, idx) => ({ idx, word: w.trim().toLowerCase() }))
                      .filter(({ word }) => correctWords.some(cw => cw === word))
                      .map(({ idx }) => idx);
                  } else {
                    selectableIndices = words.map((_, idx) => idx);
                  }
                }
                const currentAnswer = answers[currentQ._id];
                return words.map((word, idx) => {
                  const isSelectable = selectableIndices.includes(idx);
                  const isSelected = currentAnswer === word || currentAnswer === String(idx);
                  if (!isSelectable) return <span key={idx}>{word} </span>;
                  let cls = 'hl-word hl-word-selectable';
                  if (isSelected) cls += ' hl-word-selected';
                  return (
                    <span
                      key={idx}
                      className={cls}
                      onClick={() => !isPaused && handleAnswer(currentQ._id, word)}
                    >{word}</span>
                  );
                });;
              })()}
            </div>
            <p className="text-muted mt-3">
              Your selection: <strong style={{ color: answers[currentQ._id] ? '#f59e0b' : '#94a3b8' }}>
                {answers[currentQ._id] || 'none selected'}
              </strong>
            </p>
          </div>
        )}
'''

# Verify boundaries
print(f'Line 2867: {lines[2866].rstrip()}')
print(f'Line 2940: {lines[2939].rstrip()}')
lines[2866:2940] = [new_standalone]
print('Replaced standalone highlight block')

# Re-read to get updated line numbers
with open(filepath, 'r') as f:
    lines = f.readlines()

# ── Block 2: Case-study sub-question highlight ──
# Find the block starting with '{subQ.type === \'highlight\' && ('
# It's around the original line 2252 but may have shifted
start_idx = None
for i, line in enumerate(lines):
    if "subQ.type === 'highlight'" in line and '{' in line:
        start_idx = i
        break

if start_idx is None:
    print('ERROR: Could not find sub-question highlight block')
    exit(1)

print(f'\nFound sub-question highlight at line {start_idx + 1}')

# Find the end of this block (closing </div> followed by )}
end_idx = None
for i in range(start_idx, min(start_idx + 100, len(lines))):
    if lines[i].strip() == ')}' and i > start_idx + 10:
        end_idx = i
        break

if end_idx is None:
    print('ERROR: Could not find end of sub-question highlight block')
    exit(1)

print(f'End at line {end_idx + 1}')

new_subq = '''              {subQ.type === 'highlight' && (
                <div className="highlight-container">
                  <p className="text-muted mb-3">
                    <i className="fas fa-highlighter me-2"></i>
                    Tap the correct word(s) below:
                  </p>
                  <div className="hl-text-box">
                    {(() => {
                      const words = (subQ.questionText || '').split(/\\s+/).filter(w => w.trim());
                      let selectableIndices = subQ.highlightSelectableWords || [];
                      if (!Array.isArray(selectableIndices) || selectableIndices.length === 0) {
                        if (subQ.correctAnswer) {
                          const correctWords = String(subQ.correctAnswer).split('|').map(w => w.trim().toLowerCase());
                          selectableIndices = words
                            .map((w, idx) => ({ idx, word: w.trim().toLowerCase() }))
                            .filter(({ word }) => correctWords.some(cw => cw === word))
                            .map(({ idx }) => idx);
                        } else {
                          selectableIndices = words.map((_, idx) => idx);
                        }
                      }
                      const currentAnswer = caseAnswers[subQId];
                      return words.map((word, idx) => {
                        const isSelectable = selectableIndices.includes(idx);
                        const isSelected = currentAnswer === word || currentAnswer === String(idx);
                        if (!isSelectable) return <span key={idx}>{word} </span>;
                        let cls = 'hl-word hl-word-selectable';
                        if (isSelected) cls += ' hl-word-selected';
                        return (
                          <span
                            key={idx}
                            className={cls}
                            onClick={() => !isPaused && handleCaseAnswer(subQId, word)}
                          >{word}</span>
                        );
                      });
                    })()}
                  </div>
                  <p className="text-muted mt-3">
                    Your selection: <strong style={{ color: caseAnswers[subQId] ? '#f59e0b' : '#94a3b8' }}>
                      {caseAnswers[subQId] || 'none selected'}
                    </strong>
                  </p>
                </div>
              )}
'''

lines[start_idx:end_idx + 1] = [new_subq]
print('Replaced sub-question highlight block')

with open(filepath, 'w') as f:
    f.writelines(lines)
print('\nDone! Both highlight blocks updated.')