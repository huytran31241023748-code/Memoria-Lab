// Điểm vào trang memory; các phần được thực hiện trong js/memory/.
import { editMemoryContent } from "../memory/editor.js";
import { mountMemoryFestiveEffects } from "../memory/festive-effects.js";
import { mountMemoryView } from "../memory/view.js";

const form = typeof document === "undefined" ? null : document.getElementById("memory-form");
if (form) {
  editMemoryContent(form);
  mountMemoryFestiveEffects(document);
}
if (typeof document !== "undefined" && document.getElementById("memory-view")) mountMemoryView(document);

export * from "../memory/index.js";
