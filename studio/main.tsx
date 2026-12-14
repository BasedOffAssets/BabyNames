import { createRoot } from "react-dom/client";
import Locker from "./page";
createRoot(document.getElementById("studio-root")!).render(<Locker />);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
