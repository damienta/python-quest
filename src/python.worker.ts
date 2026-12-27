import judge from "./judge.py?raw";
import nodes from "../course/nodes.py?raw";
async function start() {
  const indexURL = new URL("/python/", self.location.href).href;
  const { loadPyodide } = await import(
    /* @vite-ignore */ indexURL + "pyodide.mjs"
  );
  const python = await loadPyodide({ indexURL });
  self.onmessage = ({ data }) => {
    try {
      python.globals.set("payload", JSON.stringify(data));
      self.postMessage(JSON.parse(python.runPython(nodes + "\n" + judge)));
    } catch (e) {
      self.postMessage({ fault: String(e) });
    }
  };
  self.postMessage({ ready: true });
}
start().catch((e) => self.postMessage({ fault: String(e) }));
