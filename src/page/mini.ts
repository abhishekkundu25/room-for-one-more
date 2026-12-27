import { KINDS, RADIUS } from "../contract";
import { LOOKS } from "../picture/kinds/looks";

export function mini(icon: HTMLElement, kind: number, known = true) {
  icon.className = "mini";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", known ? LOOKS[kind].name : "Undiscovered");
  icon.style.backgroundPosition = 100 * kind / (KINDS - 1) + "% 0";
  icon.style.scale = String(.52 + .48 * Math.sqrt(RADIUS[kind] / RADIUS[KINDS - 1]));
  icon.classList.toggle("unknown", !known);
}
