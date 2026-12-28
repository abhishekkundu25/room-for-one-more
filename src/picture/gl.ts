// The little of WebGL 2 that the jar needs. Everything on the graphics chip is made from what stays in memory here,
// so it can be made again after the browser has taken the context away.

export class Vec {
  constructor(public x = 0, public y = 0, public z = 0, public w = 0) {}
  set(x: number, y: number, z = 0, w = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.w = w
    return this
  }
}

export interface Picture {
  readonly name: string
  readonly width: number
  readonly height: number
  /** The format of the picture on the chip, and of the numbers that fill it. */
  readonly format: readonly [inner: number, outer: number, type: number]
  readonly data?: ArrayBufferView
  readonly near?: boolean
  readonly repeat?: boolean
}
interface Texture {
  picture: Picture
  unit: number
  texture: WebGLTexture | null
}
export interface Target {
  width: number
  height: number
  readonly textures: readonly Texture[]
  /** With room for depth, like the canvas. */
  readonly deep: boolean
  buffer: WebGLFramebuffer | null
  depth?: WebGLRenderbuffer | null
}
export interface Attribute {
  readonly name: string
  readonly size: number
  readonly data: Float32Array
  /** One for each instance, not for each point. */
  readonly each?: boolean
  /** Changed since the last drawing. */
  dirty?: boolean
  buffer?: WebGLBuffer | null
}
export interface Shape {
  readonly attributes: readonly Attribute[]
  readonly index: Uint16Array
}
export type Blend = 'none' | 'over' | 'premultiplied' | 'add'
type Values = Record<string, { value: number | boolean | Vec | readonly Vec[] }>
export interface Pass {
  /** How many instances to draw. */
  count: number
  readonly shape: Shape
  readonly source: readonly [vertex: string, fragment: string]
  readonly blend: Blend
  readonly depth: boolean
  program: WebGLProgram | null
  shaders: WebGLShader[]
  points: WebGLVertexArrayObject | null
  uniforms: { place: WebGLUniformLocation; name: string; type: number; size: number }[] | null
}

const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms))

export function makeGpu(canvas: HTMLCanvasElement, values: Values) {
  const context = canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: false })
  if (!context) throw Error('WebGL 2 is not available')
  const gl = context
  const textures: Texture[] = [], targets: Target[] = [], passes: Pass[] = []
  const linear = gl.LINEAR, stretch = new Float32Array(16)
  let parallel: { COMPLETION_STATUS_KHR: number } | null = null

  // Each texture keeps a unit for itself, so nothing has to be bound while drawing.
  function makeTexture(t: Texture) {
    const { width, height, format, data, near, repeat } = t.picture
    t.texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + t.unit)
    gl.bindTexture(gl.TEXTURE_2D, t.texture)
    const filter = near ? gl.NEAREST : linear, wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texStorage2D(gl.TEXTURE_2D, 1, format[0], width, height)
    if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, format[1], format[2], data)
  }
  function makeTarget(t: Target) {
    t.buffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.buffer)
    t.textures.forEach(({ texture }, i) =>
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0))
    gl.drawBuffers(t.textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
    if (!t.deep) return
    t.depth = gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, t.width, t.height)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.depth)
  }
  function makePass(p: Pass) {
    p.uniforms = null
    p.points = null
    p.program = gl.createProgram()
    p.shaders = p.source.map((text, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      gl.attachShader(p.program!, shader)
      return shader
    })
    gl.linkProgram(p.program)
  }
  // Asking for anything of a program waits for the compiler. Do it on the first use, or once it has finished.
  function finish(p: Pass) {
    if (p.uniforms || gl.isContextLost()) return
    const program = p.program!
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw Error('Shader: ' + (p.shaders.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(program)))
    }
    for (const shader of p.shaders) gl.deleteShader(shader)
    p.uniforms = []
    gl.useProgram(program)
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name: full, type, size } = gl.getActiveUniform(program, i)!, name = full.replace('[0]', '')
      const place = gl.getUniformLocation(program, name)!, texture = textures.find(t => t.picture.name === name)
      if (texture) gl.uniform1i(place, texture.unit)
      else p.uniforms.push({ place, name, type, size })
    }
    p.points = gl.createVertexArray()
    gl.bindVertexArray(p.points)
    for (const a of p.shape.attributes) {
      if (!a.buffer) {
        a.buffer = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer)
        gl.bufferData(gl.ARRAY_BUFFER, a.data, a.each ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW)
      }
      const place = gl.getAttribLocation(program, a.name)
      if (place < 0) continue
      gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer)
      gl.enableVertexAttribArray(place)
      gl.vertexAttribPointer(place, a.size, gl.FLOAT, false, 0, 0)
      if (a.each) gl.vertexAttribDivisor(place, 1)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.shape.index, gl.STATIC_DRAW)
  }
  function start() {
    parallel = gl.getExtension('KHR_parallel_shader_compile')
    gl.getExtension('EXT_color_buffer_float')
    gl.getExtension('EXT_color_buffer_half_float')
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.enable(gl.CULL_FACE)
    gl.depthFunc(gl.LEQUAL)
    gl.clearColor(0, 0, 0, 0)
    textures.forEach(makeTexture)
    targets.forEach(makeTarget)
    passes.forEach(makePass)
  }
  start()
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => {
    for (const { shape } of passes) for (const a of shape.attributes) a.buffer = null
    start()
  })

  const gpu = {
    gl,
    /** Whether a picture of half floats can be drawn into. */
    get halfFloat() {
      return !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
    },
    /** Shaders find it by its name. */
    texture(picture: Picture) {
      const t: Texture = { picture, unit: textures.length, texture: null }
      textures.push(t)
      makeTexture(t)
      return t
    },
    /** Sends the first rows again. */
    refill({ picture: { width, format, data }, unit }: Texture, rows: number) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, rows, format[1], format[2], data!)
    },
    target(textures: Texture[], deep = false) {
      const { width, height } = textures[0].picture, t: Target = { width, height, textures, deep, buffer: null }
      targets.push(t)
      makeTarget(t)
      return t
    },
    drop(t: Target) {
      targets.splice(targets.indexOf(t), 1)
      for (const texture of t.textures) {
        textures.splice(textures.indexOf(texture), 1)
        gl.deleteTexture(texture.texture)
      }
      if (t.depth) gl.deleteRenderbuffer(t.depth)
      gl.deleteFramebuffer(t.buffer)
    },
    resize(t: Target, width: number, height: number) {
      if (t.width === width && t.height === height) return
      t.width = width
      t.height = height
      for (const texture of t.textures) {
        gl.deleteTexture(texture.texture)
        texture.picture = { ...texture.picture, width, height }
        makeTexture(texture)
      }
      gl.deleteFramebuffer(t.buffer)
      makeTarget(t)
    },
    /** Starts to compile at once. */
    pass(shape: Shape, vertex: string, fragment: string, blend: Blend = 'none', depth = false) {
      const head = '#version 300 es\n'
      const p: Pass = { count: 1, shape, source: [head + vertex, head + fragment], blend, depth, program: null, shaders: [], points: null, uniforms: null }
      passes.push(p)
      makePass(p)
      return p
    },
    /** Waits for the compiler without blocking the page. */
    async ready(p: Pass) {
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(p.program!, parallel.COMPLETION_STATUS_KHR)) await wait(10)
      finish(p)
    },
    /** From now on into this target, or onto the canvas. */
    into(target: Target | null, clear = true) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null)
      gl.viewport(0, 0, target?.width ?? canvas.width, target?.height ?? canvas.height)
      if (!clear) return
      gl.depthMask(true)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    },
    /** Keep a rectangle of the current picture for refraction. */
    copy(from: Target | null, to: Target, x: number, y: number, right: number, top: number) {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.buffer)
      gl.blitFramebuffer(Math.round(x), Math.round(y), Math.round(right), Math.round(top),
        0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT, gl.LINEAR)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, from?.buffer ?? null)
    },
    draw(p: Pass) {
      finish(p)
      if (gl.isContextLost() || !p.uniforms) return
      gl.useProgram(p.program)
      for (const { place, name, type, size } of p.uniforms) {
        const v = values[name].value
        if (typeof v === 'number') gl.uniform1f(place, v)
        else if (typeof v === 'boolean') gl.uniform1i(place, Number(v))
        else if (v instanceof Vec) {
          if (type === gl.FLOAT_VEC2) gl.uniform2f(place, v.x, v.y)
          else if (type === gl.FLOAT_VEC3) gl.uniform3f(place, v.x, v.y, v.z)
          else gl.uniform4f(place, v.x, v.y, v.z, v.w)
        } else {
          for (let i = 0; i < size; i++) {
            const { x, y, z, w } = v[i]
            stretch[4 * i] = x
            stretch[4 * i + 1] = y
            stretch[4 * i + 2] = z
            stretch[4 * i + 3] = w
          }
          gl.uniform4fv(place, stretch, 0, 4 * size)
        }
      }
      if (p.blend === 'none') gl.disable(gl.BLEND)
      else {
        gl.enable(gl.BLEND)
        if (p.blend === 'over') gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        else gl.blendFunc(gl.ONE, p.blend === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA)
      }
      if (p.depth) gl.enable(gl.DEPTH_TEST)
      else gl.disable(gl.DEPTH_TEST)
      gl.bindVertexArray(p.points)
      for (const a of p.shape.attributes) {
        if (!a.dirty) continue
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer!)
        // All of it. For a part, the driver has to keep the rest and stops between two pictures.
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.data)
        a.dirty = false
      }
      gl.drawElementsInstanced(gl.TRIANGLES, p.shape.index.length, gl.UNSIGNED_SHORT, 0, p.count)
    },
    /** Until the chip has drawn everything up to here. */
    async finished() {
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (!mark) return
      gl.flush()
      while (!gl.isContextLost() && gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) await wait(4)
      gl.deleteSync(mark)
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
  return gpu
}
export type Gpu = ReturnType<typeof makeGpu>
