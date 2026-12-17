export function exportStarted(file: string) {
  window.dispatchEvent(new CustomEvent("island-download", { detail: file }));
}
