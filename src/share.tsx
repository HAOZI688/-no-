import { createRoot } from "react-dom/client";
import { Portfolio } from "./Demo";
createRoot(document.getElementById("root")!).render(
  <Portfolio s={JSON.parse(document.getElementById("work")!.textContent!)} />,
);
