import { LOOKS } from "../picture/kinds/looks";

export function mini(canvas: HTMLCanvasElement, kind: number, known = true) {
  const c = canvas.getContext("2d")!;
  const { name, tint, ridges, deep, eyes } = LOOKS[kind];
  canvas.setAttribute("aria-label", known ? name : "Undiscovered");
  const color = (power: number) => "rgb(" + tint.map(t => Math.round(t * power)).join(" ") + ")";
  const radius = .68 + Math.min(kind, 5) * .05;
  c.setTransform(60, 0, 0, 60, 60, 60);
  c.clearRect(-1, -1, 2, 2);
  c.scale(radius, radius);
  c.beginPath();
  for (let i = 0; i < 180; i++) {
    const a = i * Math.PI / 90, r = 1 - deep * (1 - Math.cos(a * ridges));
    c.lineTo(r * Math.sin(a), r * Math.cos(a));
  }
  c.closePath();
  const g = c.createRadialGradient(0, .25, 0, 0, 0, 1);
  g.addColorStop(0, color(360));
  g.addColorStop(.74, color(172));
  g.addColorStop(1, color(300));
  c.fillStyle = known ? g : "#0e0a08";
  c.fill();
  c.lineWidth = .025;
  c.strokeStyle = known ? "#ffe7c288" : "#594738";
  c.stroke();
  if (!known) return;
  function drop(x: number, y: number, w: number, h: number, ink: string) {
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, y, w, h, -.5, 0, 2 * Math.PI);
    c.fill();
  }
  drop(-.33, -.59, .26, .10, "#fff9e9ce");
  drop(.17, .66, .20, .055, "#fffceb77");
  for (const side of [-1, 1]) {
    const x = side * eyes.apart / 2;
    drop(x, -eyes.up, eyes.size, eyes.size * 1.1, "#1e1115");
    drop(x - .03, -eyes.up - .035, .03, .03, "#fffbe8");
  }
}
