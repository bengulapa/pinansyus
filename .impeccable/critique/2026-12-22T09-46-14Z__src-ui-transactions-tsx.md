---
target: transactions tab and add/edit sheet
total_score: 20
max_score: 36
na_heuristics: 10
p0_count: 0
p1_count: 3
timestamp: 2026-12-22T09-46-14Z
slug: src-ui-transactions-tsx
---
# Critique: Transactions tab and add/edit sheet

Method: dual-agent (A: design review, B: detector + browser measurements)

Score 20/36 on 9 applicable heuristics (10 n/a), about 22/40 normalized.

## Priority issues
- [P1] Save/Cancel at top of full-screen sheet, out of thumb reach (layout)
- [P1] Template CSS leaking from index.css; tab bar widths sum to 407px at 393px viewport; tabs 38px tall (adapt)
- [P1] Pending / hidden / transfer state shown only as dim small text (clarify)
- [P2] Save allows 0 amount, same from/to transfer, default rate 1 across currencies; error below fold (harden)
- [P2] No product identity: no brand colour/type tokens, template purple unused, contrast failures on .pos (3.49) and small text (3.04) (typeset, colorize)

## Detector
detect.mjs: 0 findings. Measured: touch targets under 44px (tabs 38, segmented 38, chips 30, checkboxes 13), no focus-visible styles, sheet lacks dialog role, no reduced-motion rule.
