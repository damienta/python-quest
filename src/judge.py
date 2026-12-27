import contextlib
import io
import json
import traceback
import reprlib

class Output(io.StringIO):
    def write(self, text):
        if self.tell() < 4000:
            super().write(text[:4000-self.tell()])
        return len(text)

def equal(a, b):
    if type(a) is not type(b):
        return False
    if isinstance(a, list):
        return len(a) == len(b) and all(equal(x,y) for x,y in zip(a,b))
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(equal(a[k],b[k]) for k in a)
    return a == b

def explain(error):
    tips = {
        IndentationError: "Indent each block with four spaces.",
        SyntaxError: "Check punctuation, parentheses and the colon at the end of a header.",
        NameError: "Check spelling and define each name before using it.",
        IndexError: "List positions start at 0 and end at len(items) - 1.",
        KeyError: "Check membership or use get with a fallback.",
        TypeError: "Check the argument types and the value your function returns.",
        AttributeError: "Check that this method exists on that Python type.",
        RecursionError: "Check that recursive calls move closer to a base case."
    }
    line = getattr(error, 'lineno', None)
    for frame in traceback.extract_tb(error.__traceback__):
        if frame.filename == "solution.py":
            line = frame.lineno
    message = f"Line {line} · " if line else ""
    return message + type(error).__name__ + ": " + str(error)[:500] + "\n" + tips.get(type(error), "")

def check(data):
    results = []
    output = Output()
    with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
        for i, args in enumerate(data["cases"]):
            namespace = {"__name__": "__main__"}
            if data["linked"]:
                namespace["Node"] = Node
                args = [chain(args[0])]
            try:
                exec(compile(data["code"], "solution.py", "exec"), namespace)
                if data["free"]:
                    break
                if not callable(namespace.get("solve")):
                    raise ValueError("Keep a function named solve with the original parameters.")
                actual = namespace["solve"](*args)
                if data["chain"]:
                    actual = values_of(actual)
                expected = data["answers"][i]
                results.append(dict(ok=equal(actual, expected), actual=reprlib.repr(actual)))
            except BaseException as error:
                results.append(dict(ok=False, error=explain(error)))
                if isinstance(error, SyntaxError):
                    break
    return json.dumps(dict(results=results,output=output.getvalue()))

check(json.loads(payload))
