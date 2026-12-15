import { createRoot } from "react-dom/client";
import Locker from "./three";
createRoot(document.getElementById("studio-root")!).render(<Locker />);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
