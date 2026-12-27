# 03 The picture

This is what makes somebody stop and stare. WebGL2 with three.js as the carrier, own shaders. First a still picture that is beautiful, then all the rest. Commit a simple one within your first hour so that 04 has something to show.

- [ ] Each jelly is a real body with depth, made in the vertex shader from its ring of 24 points: smooth outline (no corners), round to the eye, thicker when it is pressed flat, with the ridges of its mould. All of one kind of work in one draw call. The cost is the same whatever `Look` says.
- [ ] It looks like jelly and not like plastic or a balloon: light from behind comes through and is coloured by the way it has gone, thin edges glow, neighbours tint each other, what is inside hangs in it and moves with depth, wet highlights that run when it wobbles, dark thin lines where two touch.
- [ ] The melting: neck, colours that run together, a soft light at the moment they are one. No confetti, no stars.
- [ ] The jar: clear glass with thickness, a rim that catches light, seen in front of and behind the jelly. The stone table with coloured light that falls through the jar, and which changes as the jar fills. A dim room, nearly nothing.
- [ ] The one in the hand hangs above the jar, with a faint light on the place where it will land.
- [ ] The camera leans by a few hundredths with the hand and nods with a heavy landing. Never so much that one aims wrong.
- [ ] The one that falls out falls beside the jar onto the table and stays in the picture. The secret has a look worth waiting for.
- [ ] Eyes: draw them from `Faces.now` and `Look.eyes`, inside the jelly just under the skin, bent with it, at a size that one reads on a phone. 06 makes the data and `src/picture/kinds/`, agree with them on the shader part.
- [ ] Phone upright (390 x 844), phone on its side, laptop, wide screen: the jar is always as large as it can be, with room for the score.
- [ ] Limits of the design, measured. Levels of quality chosen by itself. A lost graphics context comes back.
- [ ] Windows: never `textureLod` or a lookup of a shadow map in a vertex shader, at most 12 textures in a shader, none longer than 20,000 characters after three.js has put it together, no uniform block that is one long array.
- [ ] Look at your pictures and be harsh. Compare them with `thin-skin` (the owner's favourite) side by side: it has to be at least as good.
