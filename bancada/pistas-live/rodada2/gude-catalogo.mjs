const reta = (comprimento, extra = {}) => ({ tipo: "reta", comprimento, ...extra });
const curva = (lado, angulo = 90, raio = 220, extra = {}) => ({ tipo: "curva", lado, angulo, raio, ...extra });
const turbo = (comprimento = 220, forca = 12) => ({ tipo: "turbo", comprimento, forca });

function ondas(n, comprimento = 240, raio = 210) {
  const pecas = [];
  for (let i = 0; i < n; i++) {
    const lado = i % 2;
    pecas.push(curva(lado, 90, raio));
    pecas.push(reta(comprimento, i === 3 ? { nome: "corpo-meio" } : {}));
    pecas.push(curva(1 - lado, 90, raio));
    pecas.push(reta(Math.round(comprimento * 0.65)));
  }
  return pecas;
}

function vaiEVolta(n, comprimento, raio, lado0 = 1) {
  const pecas = [];
  for (let i = 0; i < n; i++) {
    const lado = (lado0 + i) % 2;
    pecas.push(reta(comprimento - i * 20, { nome: i === 1 ? "volta-2" : undefined }));
    pecas.push(curva(lado, 180, raio - i * 10));
  }
  return pecas;
}

function ramoIgual(lado, meio) {
  return [
    reta(180),
    curva(lado, 90, 240),
    reta(200),
    meio,
    reta(160),
    curva(lado, 90, 240),
    reta(180),
    curva(1 - lado, 90, 240),
    reta(160),
    curva(1 - lado, 90, 240),
    reta(180),
  ];
}

function dentes(n, comprimento = 140, raio = 210) {
  const pecas = [];
  for (let i = 0; i < n; i++) {
    pecas.push(reta(comprimento));
    pecas.push(curva(i % 2, 90, raio));
    pecas.push(reta(comprimento));
    pecas.push(curva(i % 2, 90, raio));
  }
  return pecas;
}

export const PISTAS = {
  serpente: {
    id: "serpente",
    nome: "Serpente",
    tema: "neon",
    ideia: "O traçado inteiro é uma cobra: cauda em ondas, corpo enrolado e cabeça no Final.",
    pecas: [
      { tipo: "comeco", comprimento: 700 },
      reta(140, { nome: "cauda" }),
      reta(140),
      reta(120),
      ...ondas(12, 200, 200),
      turbo(160, 13),
      curva(0, 90, 220),
      reta(180, { nome: "pescoco" }),
      { solto: "bumper", em: "pescoco", aoLongo: 0.5, desvio: 40, raio: 22, forca: 10 },
      curva(1, 180, 340),
      ...vaiEVolta(6, 540, 310, 1),
      { tipo: "bifurcacao", comprimento: 500, ilha: 140 },
      curva(0, 90, 220),
      reta(120),
      { tipo: "salao_pinos", largura: 640, comprimento: 500, pinos: 0, nome: "cabeca" },
      { solto: "bumper", em: "cabeca", aoLongo: 0.36, desvio: 150, raio: 44, forca: 12 },
      { solto: "bumper", em: "cabeca", aoLongo: 0.36, desvio: -150, raio: 44, forca: 12 },
      { solto: "bumper", em: "cabeca", aoLongo: 0.64, desvio: 80, raio: 28, forca: 10 },
      reta(120),
      { tipo: "funil", comprimento: 160, largura: 120 },
      reta(120),
      { tipo: "barreira", comprimento: 140 },
      reta(140, { nome: "lingua" }),
      curva(1, 45, 200),
      reta(120),
      { tipo: "arco" },
    ],
  },
  fliperama: {
    id: "fliperama",
    nome: "Fliperama",
    tema: "espacial",
    ideia: "Mesa de pinball: bumpers, canhão, roleta e caixa, sem fechar o corredor.",
    pecas: [
      { tipo: "comeco_reto", comprimento: 280 },
      reta(120, { nome: "canaleta" }),
      reta(120),
      reta(120),
      reta(120),
      turbo(160, 10),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      curva(0, 90, 320),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      { tipo: "salao_pinos", largura: 820, comprimento: 860, pinos: 0, nome: "mesa-alta" },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.3, desvio: 160, raio: 38, forca: 12 },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.3, desvio: -160, raio: 38, forca: 12 },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.5, desvio: 80, raio: 34, forca: 11 },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.5, desvio: -80, raio: 34, forca: 11 },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.68, desvio: 0, raio: 42, forca: 13 },
      { solto: "caixa", em: "mesa-alta", aoLongo: 0.55, desvio: 0, lado: 40, area_x: 1 },
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      curva(0, 90, 340),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      { tipo: "canhao", distancia: 360, nome: "tiro" },
      reta(200, { nome: "pouso" }),
      reta(200),
      reta(160),
      { solto: "turbo_solto", em: "pouso", aoLongo: 0.5, comprimento: 160, largura: 110, forca: 12 },
      reta(200),
      curva(0, 90, 340),
      reta(200),
      { tipo: "roleta", raio: 280, saida: 0, voltas: 100, sentido: 1, nome: "roleta" },
      reta(200),
      { tipo: "salao_pinos", largura: 800, comprimento: 360, pinos: 0, nome: "poco" },
      reta(120),
      { tipo: "salao_pinos", largura: 780, comprimento: 400, nome: "pinos" },
      { solto: "bumper", em: "pinos", aoLongo: 0.35, desvio: 140, raio: 30, forca: 10 },
      { solto: "bumper", em: "pinos", aoLongo: 0.55, desvio: -140, raio: 30, forca: 10 },
      { solto: "bumper", em: "poco", aoLongo: 0.4, desvio: 120, raio: 28, forca: 10 },
      { solto: "bumper", em: "poco", aoLongo: 0.4, desvio: -120, raio: 28, forca: 10 },
      { solto: "bumper", em: "poco", aoLongo: 0.65, desvio: 0, raio: 32, forca: 11 },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.18, desvio: 0, raio: 30, forca: 10 },
      { solto: "bumper", em: "mesa-alta", aoLongo: 0.88, desvio: 90, raio: 26, forca: 10 },
      { solto: "bumper", em: "pinos", aoLongo: 0.7, desvio: 0, raio: 26, forca: 10 },
      { solto: "bumper", em: "canaleta", aoLongo: 0.5, desvio: 0, raio: 22, forca: 9 },
      { solto: "bumper", em: "pouso", aoLongo: 0.4, desvio: 30, raio: 22, forca: 9 },
      { solto: "turbo_solto", em: "canaleta", aoLongo: 0.7, comprimento: 80, largura: 80, forca: 10 },
      { solto: "freio", em: "poco", aoLongo: 0.5, comprimento: 120, largura: 80, velocidade: 60 },
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      curva(0, 90, 320),
      reta(120),
      reta(120),
      reta(120),
      reta(120),
      turbo(180, 12),
      reta(180, { nome: "flippers" }),
      reta(180),
      reta(160),
      reta(120),
      { tipo: "barreira", comprimento: 140 },
      reta(180),
      reta(180),
      reta(120),
      { tipo: "final" },
    ],
  },
  ultima: {
    id: "ultima",
    nome: "Última chance",
    tema: "classico",
    ideia: "Dois caminhos, um atalho arriscado e uma reta final com porta, barreira e freio.",
    pecas: [
      { tipo: "comeco", comprimento: 800 },
      reta(160),
      reta(160),
      reta(140),
      reta(120),
      curva(0, 90, 260),
      reta(140),
      reta(120),
      { tipo: "divisao" },
      { ramo: [
        ramoIgual(0, turbo(160, 11)),
        ramoIgual(0, reta(160, { laterais: 1, nome: "atalho" })),
      ] },
      { tipo: "juncao" },
      reta(140, { nome: "depois-juncao" }),
      { tipo: "bifurcacao", comprimento: 540, ilha: 110 },
      curva(1, 90, 240),
      reta(120),
      { tipo: "salao_pinos", largura: 660, comprimento: 500, nome: "salao" },
      { solto: "bumper", em: "salao", aoLongo: 0.38, desvio: 90, raio: 30, forca: 10 },
      { solto: "bumper", em: "salao", aoLongo: 0.62, desvio: -90, raio: 30, forca: 10 },
      curva(1, 90, 240),
      reta(120),
      { tipo: "divisao" },
      { ramo: [
        ramoIgual(0, turbo(160, 12)),
        ramoIgual(0, reta(160)),
      ] },
      { tipo: "juncao" },
      reta(140),
      reta(180, { nome: "reta-final" }),
      { solto: "botao", em: "reta-final", aoLongo: 0.2, desvio: 0, numero: 1 },
      { solto: "porta", em: "reta-final", aoLongo: 0.58, desvio: 0, numero: 1, comprimento: 160, lado: 1 },
      { tipo: "barreira", comprimento: 150 },
      reta(160, { nome: "freio-final" }),
      { solto: "freio", em: "freio-final", aoLongo: 0.5, comprimento: 160, largura: 100, velocidade: 45 },
      turbo(150, 12),
      reta(120),
      reta(120),
      curva(0, 45, 210),
      reta(120),
      reta(120),
      reta(120),
      { tipo: "final" },
    ],
  },
};

export const IDS = Object.keys(PISTAS);
