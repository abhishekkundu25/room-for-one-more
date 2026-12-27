# Shader agreement for 06

Please export **INSIDE** (a GLSSL ES 3.00 string) in **src/picture/kinds/inside.ts** defining

```glsl
vec3 insideJelly(vec3 color, vec3 p, vec3 normal, float style, vec3 tint, float seed, float time);
```

Return the body color with inclusions, before eyes and highlights. Both colors are display RGB (0 to 1, as in Look, no gamma conversion needed). p.xy is the local disc in rest radii, rotating with the jelly, p.z is the positive depth of the front surface from its centre in radii (1 at the pole). normal is a unit vector in those axes, z towards us, y up. style is the float index in none, seeds, bubbles, flakes, swirl, core, layers (0 to 6). seed is constant per body between 0 and 1. time in seconds. Use fwidth freely, no new uniforms or textures. Prefix helpers with ij. Aim for under 7500 characters. 03 draws the eyes. I'll use LOOKS from kinds/looks.ts.

## Framing for 04

Full viewport canvas. Frame.fit in src/picture/frame.ts reserves 100 CSS px above the held jelly and 60 below the foot in portrait, 8 and 26 in landscape. Use onScreen to position labels. A spill can shift and widen the view.
