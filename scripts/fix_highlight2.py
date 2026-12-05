filepath = '/home/z/my-project/Nclex-Keys-International/client/src/components/TestSession.jsx'
with open(filepath, 'r') as f:
    lines = f.readlines()

# Replace lines 2252-2325 (0-indexed 2251-2324)
new_block = '''              {subQ.type === 'highlight' && (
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

print(f'Line 2252: {lines[2251].rstrip()}')
print(f'Line 2325: {lines[2324].rstrip()}')
lines[2251:2325] = [new_block]
print('Replaced sub-question highlight block')

with open(filepath, 'w') as f:
    f.writelines(lines)
print('Done!')
