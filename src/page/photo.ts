import { points } from "./points";
import { JAR, RADIUS, type Game, type Picture } from "../contract";

export async function photo(scene: HTMLCanvasElement, game: Game, picture: Picture, share: boolean) {
  const card = document.createElement("canvas");
  const j = game.jar.jellies;
  let left = -.5, right = .5, high: number = JAR.rim;
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i]) continue;
    const r = RADIUS[j.kind[i]];
    left = Math.min(left, j.x[i] - r);
    right = Math.max(right, j.x[i] + r);
    high = Math.max(high, j.y[i] + r);
  }
  const a = picture.onScreen(left - .13, high + .11);
  const b = picture.onScreen(right + .13, -.16);
  const scale = scene.width / innerWidth;
  const x = Math.max(0, Math.floor(a.x * scale)), y = Math.max(0, Math.floor(a.y * scale));
  const width = Math.min(scene.width, Math.ceil(b.x * scale)) - x;
  const height = Math.min(scene.height, Math.ceil(b.y * scale)) - y;
  const band = Math.round(width * .21);
  card.width = width;
  card.height = height + band;
  const c = card.getContext("2d")!;
  c.fillStyle = "#100c0a";
  c.fillRect(0, 0, width, card.height);
  c.drawImage(scene, x, y, width, height, 0, band, width, height);
  const shadow = c.createLinearGradient(0, band, 0, band + width * .08);
  shadow.addColorStop(0, "#100c0a");
  shadow.addColorStop(1, "#100c0a00");
  c.fillStyle = shadow;
  c.fillRect(0, band, width, width * .08);
  c.textAlign = "center";
  c.fillStyle = "#dec7ad";
  c.font = `500 ${width * .038}px system-ui`;
  c.fillText(document.title, width / 2, band * .32);
  c.fillStyle = "#fff1db";
  c.font = `600 ${width * .095}px system-ui`;
  c.fillText(points(game.state.total), width / 2, band * .87);
  const blob = await new Promise<Blob | null>(resolve => card.toBlob(resolve));
  if (!blob) throw new Error("No picture");
  const file = new File([blob], "room-for-one-more.png", { type: blob.type });
  if (share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
