import { KINDS, RADIUS } from "../contract";
import { GOLD, LOOKS, WILD } from "../picture/kinds/looks";

export const family = [...LOOKS, WILD, GOLD];

export function mini(icon: HTMLElement, kind: number, known = true) {
  icon.className = "mini";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", known ? family[kind].name : "Undiscovered");
  icon.style.backgroundPosition = 100 * kind / (family.length - 1) + "% 0";
  icon.style.scale = String(.52 + .48 * Math.sqrt(RADIUS[kind < KINDS ? kind : 1] / RADIUS[KINDS - 1]));
  icon.classList.toggle("unknown", !known);
}
