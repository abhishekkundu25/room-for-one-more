const size = 128;
const face = `790 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;

// The blurred silhouette is a shallow dome. Its slope catches a white reflection
// at the top left and the warm light coming up from the glass.
function letter(sign: string) {
  const tile = document.createElement("canvas");
  const c = tile.getContext("2d", { willReadFrequently: true })!;
  c.font = face;
  const width = Math.ceil(c.measureText(sign).width);
  tile.width = width + 16;
  tile.height = size + 16;
  c.font = face;
  const offset = 2 * size;
  c.shadowBlur = 8;
  c.shadowColor = "#000";
  c.shadowOffsetX = offset;
  c.fillText(sign, 8 - offset, 108);
  const pixels = c.getImageData(0, 0, tile.width, tile.height);
  c.clearRect(0, 0, tile.width, tile.height);
  c.shadowBlur = 20;
  c.fillText(sign, 8 - offset, 108);
  const relief = c.getImageData(0, 0, tile.width, tile.height).data;
  const ink = pixels.data, row = tile.width * 4;
  for (let i = 3; i < ink.length; i += 4) {
    ink[i] = (ink[i] - 104) * 4;
    if (!ink[i]) continue;
    const x = (relief[i + 4] - relief[i - 4]) / 18;
    const y = (relief[i + row] - relief[i - row]) / 18;
    const z = relief[i] / 255;
    const light = Math.max(0, Math.floor(i / row) - 16) / 96;
    const shine = Math.exp(-4 * ((x - .44) ** 2 + (y - .82) ** 2));
    const glow = .15 + .48 * z + .47 * light + .22 * Math.max(0, -y);
    ink[i - 3] = 156 + 143 * glow + 50 * shine;
    ink[i - 2] = 57 + 171 * glow + 106 * shine;
    ink[i - 1] = 7 + 144 * glow + 148 * shine;
  }
  c.putImageData(pixels, 0, 0);
  tile.style.width = tile.width / size + "em";
  return tile;
}

const letters = new Map<string, HTMLCanvasElement>();

export function lettering(text: string, id: "name" | "praise" | "count" | "sum") {
  const title = document.createElement("div");
  title.id = id;
  title.className = "lettering";
  title.setAttribute("aria-hidden", "true");
  const words = text.split(" ");
  let order = 0;
  const middle = text.replaceAll(" ", "").length / 2;
  for (const word of words) {
    const part = document.createElement("span");
    for (const sign of word) {
      const tile = document.createElement("canvas");
      if (!letters.has(sign)) letters.set(sign, letter(sign));
      const source = letters.get(sign)!;
      tile.width = source.width;
      tile.height = source.height;
      tile.style.width = source.style.width;
      tile.getContext("2d")!.drawImage(source, 0, 0);
      // The lower row starts to give way first, with a little variation between letters.
      tile.style.animationDelay = (order * 61 % 97) + (order < middle ? 45 : 0) + "ms";
      order++;
      part.append(tile);
    }
    title.append(part);
  }
  return title;
}

// The first word of praise must not wait for its letters. Make one at a time while nothing else happens.
export function engrave() {
  const signs = [...new Set("0123456789×+,in a row!Giant!Huge!GoldWildSaved!Clear skyOne merges!".replaceAll(" ", ""))];
  const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 150));
  idle(function next() {
    const sign = signs.pop();
    if (!sign) return;
    if (!letters.has(sign)) letters.set(sign, letter(sign));
    idle(next);
  });
}
