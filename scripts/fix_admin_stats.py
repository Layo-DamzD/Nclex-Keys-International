filepath = '/home/z/my-project/Nclex-Keys-International/server/controllers/adminController.js'
with open(filepath, 'r') as f:
    lines = f.readlines()

# Lines 107-137 (0-indexed: 106-136) need replacing
new_block = '''    // Pre-count sub-questions inside case-study Questions so each sub-question
    // contributes to the total (not just +1 per case study document).
    const csAgg = await Question.aggregate([
      { $match: { isDraft: { $ne: true }, type: 'case-study' } },
      { $group: {
        _id: '$programType',
        subCount: { $sum: { $size: { $ifNull: ['$questions', []] } } },
        reviewedDocs: { $sum: { $cond: ['$reviewed', 1, 0] } },
        docCount: { $sum: 1 }
      }}
    ]);
    // Map: { 'NCLEX-RN': { subCount, reviewedDocs, docCount }, ... }
    const csMap = {};
    for (const r of csAgg) {
      csMap[r._id || 'NCLEX-RN'] = r;
    }

    for (const q of allQuestions) {
      const qId = String(q._id);
      const isPN = q.programType === 'NCLEX-PN';

      // Case-study questions: count sub-questions via aggregation, not +1 here
      if (q.type === 'case-study') {
        if (isPN) pnCaseStudies++; else rnCaseStudies++;
        // Count reviewed at doc level (whole case study reviewed, not per sub-Q)
        if (q.reviewed) {
          reviewedCount++;
          if (isPN) pnReviewed++; else rnReviewed++;
        }
        continue;
      }

      // Count reviewed questions (combined + per-program)
      if (q.reviewed) {
        reviewedCount++;
        if (isPN) pnReviewed++; else rnReviewed++;
      }

      // Per-program totals (standalone questions only; case-study added after loop)
      if (isPN) pnCount++; else rnCount++;

      // Single clientNeed field ''' + '\u2014' + ''' count if it's a valid canonical value
      const hasValidClientNeed = q.clientNeed && isValidClientNeed(q.clientNeed);
      if (hasValidClientNeed) {
        clientNeedIds.add(qId);
        if (isPN) rnClientNeeds++; else rnClientNeeds++;
      } else {
        // Uncategorized = non-case-study question without a valid clientNeed
        if (isPN) pnUncategorized++; else rnUncategorized++;
      }
    }

    // Add case-study sub-question counts to program totals
    const rnCS = csMap['NCLEX-RN'] || { subCount: 0, reviewedDocs: 0, docCount: 0 };
    const pnCS = csMap['NCLEX-PN'] || { subCount: 0, reviewedDocs: 0, docCount: 0 };
    rnCount += rnCS.subCount;
    pnCount += pnCS.subCount;

    const totalQuestions = rnCount + pnCount;
'''

# Verify the range
print(f'Line 107: {lines[106].rstrip()}')
print(f'Line 137: {lines[136].rstrip()}')

# Replace lines 107-137 (0-indexed 106-136) with new block
lines[106:137] = [new_block]

with open(filepath, 'w') as f:
    f.writelines(lines)
print(f'SUCCESS: Replaced lines 107-137 with sub-question counting logic')
