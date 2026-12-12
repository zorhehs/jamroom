const compile = (gl, type, source) => {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader))
  }
  return shader
}

export const createProgram = (gl, vertexSource, fragmentSource) => {
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program))
  }
  const uniforms = {}
  const attributes = {}
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(program, i).name
    uniforms[name] = gl.getUniformLocation(program, name)
  }
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES); i++) {
    const name = gl.getActiveAttrib(program, i).name
    attributes[name] = gl.getAttribLocation(program, name)
  }
  return { program, uniforms, attributes }
}

export const bindAttributes = (gl, shader, buffer, layout) => {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  const stride = layout.reduce((sum, item) => sum + item.size, 0) * 4
  let offset = 0
  for (const item of layout) {
    const location = shader.attributes[item.name]
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, item.size, gl.FLOAT, false, stride, offset)
    offset += item.size * 4
  }
}

export const unbindAttributes = (gl, shader) => {
  for (const location of Object.values(shader.attributes)) {
    gl.disableVertexAttribArray(location)
  }
}

export const createBandMesh = (segments) => {
  const vertices = []
  for (let i = 0; i < segments; i++) {
    const u0 = i / segments
    const u1 = (i + 1) / segments
    vertices.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1)
  }
  return new Float32Array(vertices)
}
