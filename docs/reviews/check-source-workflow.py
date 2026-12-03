"""Validate prepared no-build workflow and citation receipt; requires PyYAML."""
import json
import pathlib
import re
import yaml

root = pathlib.Path(__file__).resolve().parents[2]
source = yaml.safe_load((root / '.github/workflows/source-security.yml').read_text())
assert set(source['on']) == {'workflow_dispatch'}
steps = source['jobs']['codeql']['steps']
assert any(step.get('with', {}).get('build-mode') == 'none' for step in steps)
assert all('run' not in step for step in steps)
assert all(re.search(r'@[a-f0-9]{40}$', step['uses']) for step in steps)
android = yaml.safe_load((root / '.github/workflows/android.yml').read_text())
assert "vars.TADABBUR_NATIVE_BUILDS_ENABLED == 'true'" in android['jobs']['build']['if']
receipt = json.loads((root / 'docs/reviews/arabic-reference-verification.json').read_text(encoding='utf-8'))
assert (receipt['matchedNonempty'], receipt['emptyLocal'], receipt['unmatchedNonempty']) == (248, 19, 0)
assert len(receipt['results']) == 267
assert sum(row['status'] == 'matched' for row in receipt['results']) == 248
print('PASS: manual source workflow, pinned actions, native build hold, citation receipt')
