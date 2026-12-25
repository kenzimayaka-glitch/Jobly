"""Assemble a second, isolated CI suite without changing the real handler."""
from pathlib import Path
base = Path('scripts/release/r07-credits')
case = Path('scripts/release/r07-model')
suite = base / 'gateway.test.mjs'
prefix = suite.read_text().split('test("No configuration means',1)[0]
anchor = 'return operation ? operation() : localResponse();'
assert prefix.count(anchor)==1 and 'const invoke=' in prefix
suite.write_text(prefix.replace(anchor,'return edge(new Request(url,options));') + (case / 'model.inc.mjs').read_text())
compose = base / 'compose.yaml'
anchor = '      - ../../../lib:/jobly/lib:ro'
assert compose.read_text().count(anchor)==1
compose.write_text(compose.read_text().replace(anchor,anchor+'\n      - ../../../supabase/functions/ai-core:/jobly/ai-core:ro'))
