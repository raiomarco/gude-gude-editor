// Spike do Testar. Os quads chegam na ordem de composição do Canvas 2D.
const VERTICE = `#version 300 es
layout(location=0) in vec4 quadro;
layout(location=1) in vec4 amostra;
layout(location=2) in vec4 tinta;
layout(location=3) in vec3 efeito;
uniform vec2 tela;
uniform vec3 camera;
uniform vec2 deslocamento;
out vec2 ponto;
flat out vec4 recorte;
flat out vec4 cor;
flat out vec3 extra;
flat out float raioPx;
void main() {
  vec2 canto = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  float tipo = efeito.x;
  vec2 meia = quadro.zw;
  if (tipo == 0.0) meia += vec2(0.71 / camera.z);
  if (tipo == 1.0) meia *= max(1.0, efeito.y);
  vec2 px = (quadro.xy - camera.xy + canto * meia) * camera.z + deslocamento;
  gl_Position = vec4(px * vec2(2.0, -2.0) / tela, 0.0, 1.0);
  ponto = canto * meia / quadro.zw;
  recorte = amostra;
  cor = tinta;
  extra = efeito;
  raioPx = quadro.z * camera.z;
}`;

const FRAGMENTO = `#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform sampler2D sombra;
uniform sampler2D halo;
in vec2 ponto;
flat in vec4 recorte;
flat in vec4 cor;
flat in vec3 extra;
flat in float raioPx;
out vec4 corFinal;
void main() {
  if (extra.x == 0.0) {
    float d = length(ponto) * raioPx;
    float alfa = clamp(raioPx - d + 0.5, 0.0, min(1.0, 3.14159 * raioPx * raioPx)) * cor.a;
    corFinal = vec4(cor.rgb * alfa, alfa);
  } else if (extra.x == 2.0) {
    corFinal = texture(sombra, ponto * 0.5 + 0.5) * cor.a;
  } else {
    vec4 corpo = vec4(0.0);
    if (max(abs(ponto.x), abs(ponto.y)) <= 1.0) {
      vec2 meioPixel = 0.5 / vec2(textureSize(atlas, 0));
      vec2 uv = mix(recorte.xy, recorte.zw, ponto * 0.5 + 0.5);
      corpo = texture(atlas, clamp(uv, recorte.xy + meioPixel, recorte.zw - meioPixel)) * cor.a;
    }
    vec4 brilho = extra.y > 0.0 ? texture(halo, ponto / extra.y * 0.5 + 0.5) * extra.z : vec4(0.0);
    corFinal = corpo + brilho * (1.0 - corpo.a);
  }
}`;

const CAMPOS = 15;
// Mantém a resolução nativa e deixa uma margem para o grupo se mover sem
// realocar o backbuffer a cada quadro.
const PASSO_DO_RECORTE = 64;
const RGB = new Map();
function rgb(css) {
  let cores = RGB.get(css);
  if (!cores) {
    const hex = Number.parseInt(css.slice(1), 16);
    RGB.set(css, cores = [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]);
  }
  return cores;
}

export function criarCamadaDasBolinhas(tela) {
  const canvas = document.createElement("canvas");
  canvas.id = "teste-bolinhas-webgl";
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const frente = document.createElement("canvas");
  frente.id = "teste-bolinhas-frente";
  const primeiroPlano = frente.getContext("2d");
  if (!primeiroPlano) return null;
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
    const shader = gl.createShader(tipo);
    gl.shaderSource(shader, fonte);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(programa, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa));
  gl.useProgram(programa);
  const uTela = gl.getUniformLocation(programa, "tela"), uCam = gl.getUniformLocation(programa, "camera");
  const uDeslocamento = gl.getUniformLocation(programa, "deslocamento");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [i, campos, inicio] of [[0, 4, 0], [1, 4, 4], [2, 4, 8], [3, 3, 12]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, campos, gl.FLOAT, false, CAMPOS * 4, inicio * 4);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texturas = ["atlas", "sombra", "halo"].map((nome, i) => {
    gl.uniform1i(gl.getUniformLocation(programa, nome), i);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // Texturas completas mesmo no modo simples, que só precisa da cor.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return null;
  });
  let dados = new Float32Array(1024 * CAMPOS), usados = 0, capacidadeGpu = 0;
  let atlas = null;
  let camera, escala, recortar, recorte;
  let xMin, yMin, xMax, yMax;
  function textura(i, fonte) {
    if (texturas[i] === fonte) return;
    texturas[i] = fonte;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
  }

  function instancia(x, y, w, h, u0, v0, u1, v1, r, g, b, alfa, tipo, tamanhoHalo = 0, alfaHalo = 0) {
    if (recortar) {
      const halo = Math.max(1, tamanhoHalo);
      xMin = Math.min(xMin, x - w * halo);
      xMax = Math.max(xMax, x + w * halo);
      yMin = Math.min(yMin, y - h * halo);
      yMax = Math.max(yMax, y + h * halo);
    }
    if (usados === dados.length) {
      const maior = new Float32Array(dados.length * 2);
      maior.set(dados);
      dados = maior;
    }
    dados[usados++] = x; dados[usados++] = y; dados[usados++] = w; dados[usados++] = h;
    dados[usados++] = u0; dados[usados++] = v0; dados[usados++] = u1; dados[usados++] = v1;
    dados[usados++] = r; dados[usados++] = g; dados[usados++] = b; dados[usados++] = alfa;
    dados[usados++] = tipo; dados[usados++] = tamanhoHalo; dados[usados++] = alfaHalo;
  }

  function prepararSuperficie() {
    const { width: w, height: h } = tela;
    let x = 0, y = 0, direita = w, baixo = h;
    if (recortar) {
      // Inclui a margem da rasterização e quantiza em pixels físicos inteiros.
      const esquerda = Math.max(0, (xMin - camera.x) * escala + w / 2 - 2);
      const topo = Math.max(0, (yMin - camera.y) * escala + h / 2 - 2);
      const fimX = Math.min(w, (xMax - camera.x) * escala + w / 2 + 2);
      const fimY = Math.min(h, (yMax - camera.y) * escala + h / 2 + 2);
      if (esquerda >= fimX || topo >= fimY) return false;
      const passo = PASSO_DO_RECORTE;
      x = Math.max(0, (Math.floor(esquerda / passo) - 1) * passo);
      y = Math.max(0, (Math.floor(topo / passo) - 1) * passo);
      direita = Math.min(w, (Math.ceil(fimX / passo) + 1) * passo);
      baixo = Math.min(h, (Math.ceil(fimY / passo) + 1) * passo);
      if (recorte?.w === w && recorte.h === h &&
          recorte.x <= esquerda && recorte.y <= topo && recorte.direita >= fimX && recorte.baixo >= fimY &&
          recorte.direita - recorte.x <= direita - x + 2 * passo &&
          recorte.baixo - recorte.y <= baixo - y + 2 * passo) {
        ({ x, y, direita, baixo } = recorte);
      }
    }
    const largura = direita - x, altura = baixo - y;
    if (canvas.width !== largura) canvas.width = largura;
    if (canvas.height !== altura) canvas.height = altura;
    if (!recorte || recorte.w !== w || recorte.h !== h || recorte.x !== x || recorte.y !== y ||
        recorte.direita !== direita || recorte.baixo !== baixo) {
      Object.assign(canvas.style, {
        left: `${100 * x / w}%`, top: `${100 * y / h}%`,
        width: `${100 * largura / w}%`, height: `${100 * altura / h}%`,
      });
      recorte = { w, h, x, y, direita, baixo };
    }
    gl.viewport(0, 0, largura, altura);
    gl.uniform2f(uTela, largura, altura);
    gl.uniform3f(uCam, camera.x, camera.y, escala);
    gl.uniform2f(uDeslocamento, w / 2 - x - largura / 2, h / 2 - y - altura / 2);
    return true;
  }

  tela.after(canvas, frente);
  return {
    canvas, gl, primeiroPlano,
    ocultar() { canvas.hidden = frente.hidden = true; },
    iniciar(cam, z, usarFrente = true, recortarWebGL = false) {
      usados = 0;
      camera = cam;
      escala = z;
      recortar = recortarWebGL;
      xMin = yMin = Infinity;
      xMax = yMax = -Infinity;
      const { width: w, height: h } = tela;
      frente.hidden = !usarFrente;
      if (usarFrente) {
        if (frente.width !== w) frente.width = w;
        if (frente.height !== h) frente.height = h;
        primeiroPlano.setTransform(1, 0, 0, 1, 0, 0);
        primeiroPlano.clearRect(0, 0, w, h);
      }
    },
    circulo(x, y, raio, cor, alfa = 1) {
      const [r, g, b] = rgb(cor);
      instancia(x, y, raio, raio, 0, 0, 0, 0, r, g, b, alfa, 0);
    },
    prepararAtlas(a, sc, brilho) {
      atlas = a;
      textura(0, a.canvas);
      textura(1, sc);
      textura(2, brilho);
    },
    sombra(x, y, w, h) {
      instancia(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 0, 0, 0, 0, 0, 1, 2);
    },
    sprite(x, y, meia, f, skin, alfa, raioHalo, alfaHalo) {
      const u = f % atlas.colunas, v = skin * atlas.linhas + Math.floor(f / atlas.colunas);
      const linhas = atlas.canvas.height / atlas.s;
      instancia(x, y, meia, meia, u / atlas.colunas, v / linhas, (u + 1) / atlas.colunas, (v + 1) / linhas,
        0, 0, 0, alfa, 1, raioHalo / meia, alfaHalo);
    },
    desenhar() {
      const visivel = usados > 0 && prepararSuperficie();
      canvas.hidden = !visivel;
      if (!visivel) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (capacidadeGpu !== dados.byteLength) {
        capacidadeGpu = dados.byteLength;
        gl.bufferData(gl.ARRAY_BUFFER, capacidadeGpu, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dados, 0, usados);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, usados / CAMPOS);
    },
  };
}
