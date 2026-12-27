import { KINDS, RADIUS } from "../contract";
import { GOLD, LOOKS, WILD } from "../picture/kinds/looks";

export const family = [...LOOKS, WILD, GOLD];

export function mini(icon: HTMLElement, kind: number, known = true) {
  icon.className = "mini";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", known ? family[kind].name : "Undiscovered");
  // Match the transparent gutter in page-art and keep Next at the hand’s diameter.
  const pad = 1 / 16, cell = 1 + 2 * pad;
  icon.style.backgroundSize = "auto " + cell * 100 + "%";
  icon.style.backgroundPosition = 100 * (cell * kind + pad) / (cell * family.length - 1) + "% center";
  icon.style.scale = String(.52 + .48 * Math.sqrt(RADIUS[kind < KINDS ? kind : 1] / RADIUS[KINDS - 1]));
  icon.classList.toggle("unknown", !known);
}
