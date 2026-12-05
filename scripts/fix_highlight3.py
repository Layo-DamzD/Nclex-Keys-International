filepath = '/home/z/my-project/Nclex-Keys-International/client/src/components/TestSession.jsx'
with open(filepath, 'r') as f:
    lines = f.readlines()

new_block = '''        {currentQ.type === 'highlight' && (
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
                });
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

print(f'Line 2838: {lines[2837].rstrip()}')
print(f'Line 2910: {lines[2909].rstrip()}')
lines[2837:2910] = [new_block]
print('Replaced standalone highlight block (2838-2910)')

with open(filepath, 'w') as f:
    f.writelines(lines)
print('Done!')