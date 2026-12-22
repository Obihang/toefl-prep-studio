# Checking TOEFL Prep Studio questions

Use a fresh Dev Admin JSON export. Keep the backup, reports and model outputs outside the repository. All scripts run locally except the explicit Gemini option. No command here edits Firebase.

## Check and repair

Set the paths to your local project and backup. Use a fresh destination file on each run. The repair command refuses to overwrite files.

```bash
repo="$(git rev-parse --show-toplevel)"
backup=/absolute/path/to/backup.json
tsx="$repo/node_modules/.bin/tsx"
out="${backup%.json}-corrected.json"
"$tsx" "$repo/scripts/audit-questions.ts" "$backup"
"$tsx" "$repo/scripts/repair-questions.ts" "$backup"
"$tsx" "$repo/scripts/repair-questions.ts" "$backup" --out "$out"
"$tsx" "$repo/scripts/audit-questions.ts" "$out"
"$tsx" "$repo/scripts/question-repair-sim.ts" "$out"
```

Omit the audit input to check bundled data. Exit code 1 indicates structural errors and 2 indicates an input or execution problem. Review flags include dictionary misses and are advisory. Spelling results can vary with installed English dictionaries.

The repair script applies reviewed text patterns, rebuilds affected blanks, synchronizes short exam keys where ten blanks are available, and repairs two sentence frames. It skips manual edits. The simulation expects the standard ten blanks in exam passages. Review the preview and re-run repair on the result to confirm zero changes. The corrected JSON is a local copy. Preserve the original and check current records before any cloud update.

## Independently check multiple-choice answers

For offline review, export blind JSONL. Keep the question order and IDs tied to the same backup. Each response line needs an id, zero-based choice (or -1 for ambiguous), a verbatim evidence quote and a reason.

```bash
"$tsx" "$repo/scripts/audit-questions.ts" "$out" --blind > "$out.blind.jsonl"
"$tsx" "$repo/scripts/verify-answers.ts" "$out" --responses "$out.responses.jsonl"
```

For optional Gemini review, set GEMINI_API_KEY privately in your shell and GEMINI_MODEL to a model available on your account. The example sends the first three items, one request per item. The last two arguments are the one-based start and count. Charges may apply. The request contains the prompt, passage or transcript, optional excerpt and choices. Keys and explanations stay local.

```bash
"$tsx" "$repo/scripts/verify-answers.ts" "$out" --gemini "$GEMINI_MODEL" 1 3
```

Compare disagreements and ambiguous answers against the source before editing a key. An exact quote only establishes that the quoted text exists. Agreement does not establish correctness. Model output never changes a question automatically.
