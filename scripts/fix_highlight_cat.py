filepath = '/home/z/my-project/Nclex-Keys-International/client/src/components/CatSession.jsx'
with open(filepath, 'r') as f:
    lines = f.readlines()

# Replace lines 1667-1718 (0-indexed 1666-1717)
new_block = '''        <p className="text-muted mb-3">
          <i className="fas fa-highlighter me-2"></i>
          Tap the correct word(s) below:
        </p>
        <div className="hl-text-box">
          {words.map((word, idx) => {
            const isSelectable = selectableIndices.includes(idx);
            const isSelected = value === word || value === String(idx);
            if (!isSelectable) return <span key={idx}>{word} </span>;
            let cls = 'hl-word hl-word-selectable';
            if (isSelected) cls += ' hl-word-selected';
            return (
              <span
                key={idx}
                className={cls}
                onClick={() => !loading && setter(word)}
              >{word}</span>
            );
          })}
        </div>
        <p className="text-muted mt-3">
          Your selection: <strong style={{ color: value ? '#f59e0b' : '#94a3b8' }}>
            {value || 'none selected'}
          </strong>
        </p>
'''

print(f'Line 1667: {lines[1666].rstrip()}')
print(f'Line 1718: {lines[1717].rstrip()}')
lines[1666:1718] = [new_block]
print('Replaced CatSession highlight block')

with open(filepath, 'w') as f:
    f.writelines(lines)
print('Done!')
