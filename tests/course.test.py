"""Check the course independently of the browser and stored outputs."""
import contextlib
import io
import json
from copy import deepcopy
from pathlib import Path

def run(code, args):
    scope = {}
    with contextlib.redirect_stdout(io.StringIO()):
        exec(code, scope)
        if stage['stage'] == 13:
            exec(Path('course/nodes.py').read_text(), scope)
            result = scope['solve'](scope['chain'](args[0]))
            return scope['values_of'](result) if group['returnsChain'] else result
        return scope['solve'](*deepcopy(args))

files = sorted(Path('course').glob('*.json'))
total = cases = 0
for i, path in enumerate(files, 1):
    stage = json.loads(path.read_text(encoding="utf-8"))
    assert stage['stage'] == i
    for group in stage['groups']:
        assert len(group['items']) == 3 and len(group['cases']) >= 4
        for pos, item in enumerate(group['items']):
            total += 1
            assert item['hint'] and item['prompt'] and item['time'] and item['space']
            assert len(item['answers']) == len(group['cases'])
            if i <= 6 and pos < 2:
                assert ('____' in item['starter']) == (pos == 0)
                if pos == 1:
                    compile(item['starter'], '<starter>', 'exec')
                try:
                    correct = all(run(item['starter'], args) == out for args, out in zip(group['cases'], item['answers']))
                except Exception:
                    correct = False
                assert not correct, item['title']
            for args, expected in zip(group['cases'], item['answers']):
                actual = run(item['source'], args)
                assert type(actual) is type(expected) and actual == expected, (item['title'], args, actual, expected)
                cases += 1
print(f'{len(files)} stages, {total} exercises, {cases} cases passed')
