import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution";
import "monaco-editor/esm/vs/editor/contrib/bracketMatching/browser/bracketMatching";
import "monaco-editor/esm/vs/editor/contrib/linesOperations/browser/linesOperations";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
Object.assign(self, {
  MonacoEnvironment: { getWorker: () => new EditorWorker() },
});
monaco.editor.defineTheme("forest", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "keyword", foreground: "c8acff" },
    { token: "number", foreground: "ffb46a" },
    { token: "string", foreground: "90e6b6" },
    { token: "comment", foreground: "8baca1" },
  ],
  colors: {
    "editor.background": "#0c1211",
    "editor.foreground": "#ecf7f1",
    "editor.lineHighlightBackground": "#162420",
    "editorCursor.foreground": "#67e5ad",
    "editorLineNumber.foreground": "#78948a",
  },
});
export default function Editor({
  value,
  change,
  run,
}: {
  value: string;
  change: (s: string) => void;
  run: () => void;
}) {
  const node = useRef<HTMLDivElement>(null);
  const instance = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const handlers = useRef({ change, run });
  handlers.current = { change, run };
  useEffect(() => {
    const editor = monaco.editor.create(node.current!, {
      value,
      language: "python",
      theme: "forest",
      automaticLayout: true,
      ariaLabel: "Python editor",
      minimap: { enabled: false },
      fontSize: 15,
      lineHeight: 25,
      fontFamily: "Consolas, monospace",
      tabSize: 4,
      insertSpaces: true,
      detectIndentation: false,
      scrollBeyondLastLine: false,
      padding: { top: 18 },
      lineNumbersMinChars: 3,
      folding: false,
      wordWrap: "on",
      glyphMargin: false,
      overviewRulerLanes: 0,
      stickyScroll: { enabled: false },
      contextmenu: false,
      tabFocusMode: false,
    });
    instance.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
      handlers.current.run(),
    );
    editor.onDidChangeModelContent(() =>
      handlers.current.change(editor.getValue()),
    );
    return () => {
      instance.current = null;
      editor.dispose();
    };
  }, []);
  useEffect(() => {
    const ed = instance.current;
    if (ed && ed.getValue() !== value) ed.setValue(value);
  }, [value]);
  return <div className="editor" ref={node} />;
}
