// Extensão experimental de rapier.js 0.14.0 (Apache-2.0).
use crate::dynamics::RawRigidBodySet;
use crate::utils::{self, FlatHandle};
use rapier::dynamics::RigidBody;
use std::collections::HashMap;
use std::hash::{BuildHasherDefault, Hasher};
use wasm_bindgen::prelude::*;

type Ponto = [f64; 2];
type Grade<T> = HashMap<i64, T, BuildHasherDefault<HashDaGrade>>;

#[derive(Default)]
struct HashDaGrade(u64);

impl Hasher for HashDaGrade {
    fn finish(&self) -> u64 {
        self.0
    }

    fn write(&mut self, _: &[u8]) {
        unreachable!("as chaves são i64");
    }

    fn write_i64(&mut self, chave: i64) {
        let mistura = (chave as u64).wrapping_mul(0x9e3779b97f4a7c15);
        self.0 = mistura ^ (mistura >> 32);
    }
}

struct Tabela<'a>(&'a [f64]);

impl<'a> Tabela<'a> {
    fn le(&mut self) -> f64 {
        let (v, resto) = self.0.split_first().unwrap();
        self.0 = resto;
        *v
    }

    fn indice(&mut self) -> usize {
        self.le() as usize
    }

    fn ponto(&mut self) -> Ponto {
        [self.le(), self.le()]
    }

    fn lista<T>(&mut self, item: impl Fn(&mut Self) -> T) -> Vec<T> {
        (0..self.indice()).map(|_| item(self)).collect()
    }

    fn grade<T>(&mut self, item: impl Fn(&mut Self) -> T) -> Grade<T> {
        (0..self.indice())
            .map(|_| (self.le() as i64, item(self)))
            .collect()
    }
}

struct Zona {
    poligono: Vec<Ponto>,
    tipo: u8,
    dir: Ponto,
    centro: Ponto,
    alvo: Ponto,
    sentido: f64,
    raio: f64,
    buraco: f64,
    descida: f64,
    minimo: bool,
    nariz: Option<[Ponto; 3]>,
}

struct Turbo {
    poligono: Vec<Ponto>,
    dir: Ponto,
    forca: f64,
}

struct Parede {
    a: Ponto,
    b: Ponto,
    lado: f64,
}

struct Celulas {
    origem: Ponto,
    tamanho: [usize; 2],
    deslocamento: [usize; 2],
    colunas: i64,
    blocos: Grade<usize>,
    valores: Vec<u32>,
}

impl Celulas {
    fn zona(&self, [x, y]: Ponto) -> Option<usize> {
        let i = ((x - self.origem[0]) / 15.0).floor();
        let j = ((y - self.origem[1]) / 15.0).floor();
        if !(i >= 0.0 && j >= 0.0 && i < self.tamanho[0] as f64 && j < self.tamanho[1] as f64) {
            return None;
        }
        let ix = i as usize + self.deslocamento[0];
        let iy = j as usize + self.deslocamento[1];
        let chave = (iy / 8) as i64 * self.colunas + (ix / 8) as i64;
        let &base = self.blocos.get(&chave)?;
        ((self.valores[base + (iy % 8) * 8 + ix % 8] as usize) >> 1).checked_sub(1)
    }
}

#[wasm_bindgen]
pub struct RawForcasDaPista {
    zonas: Vec<Zona>,
    turbos: Vec<Turbo>,
    paredes: Vec<Parede>,
    postes: Vec<[f64; 3]>,
    grade: Grade<Vec<usize>>,
    grade_dos_turbos: Grade<Vec<usize>>,
    grade_das_paredes: Grade<Vec<usize>>,
    faixas_das_paredes: Grade<Vec<(i64, i64, usize)>>,
    grade_dos_postes: Grade<Vec<usize>>,
    celulas: Option<Celulas>,
    zonas_caidas: Vec<bool>,
    turbos_caidos: Vec<bool>,
    paredes_caidas: Vec<bool>,
    postes_caidos: Vec<bool>,
    candidatas: Vec<usize>,
    rampas: Vec<(f64, f64, f64, f64)>,
    bolinhas: Vec<f64>,
}

#[wasm_bindgen]
impl RawForcasDaPista {
    #[wasm_bindgen(constructor)]
    pub fn new(geometria: &[f64], valores: Vec<u32>) -> Self {
        let t = &mut Tabela(geometria);
        let zonas = t.lista(|t| Zona {
            poligono: t.lista(Tabela::ponto),
            tipo: t.le() as u8,
            dir: t.ponto(),
            centro: t.ponto(),
            alvo: t.ponto(),
            sentido: t.le(),
            raio: t.le(),
            buraco: t.le(),
            descida: t.le(),
            minimo: t.le() != 0.0,
            nariz: (t.le() != 0.0).then(|| [t.ponto(), t.ponto(), t.ponto()]),
        });
        let turbos = t.lista(|t| Turbo {
            poligono: t.lista(Tabela::ponto),
            dir: t.ponto(),
            forca: t.le(),
        });
        let paredes = t.lista(|t| Parede {
            a: t.ponto(),
            b: t.ponto(),
            lado: t.le(),
        });
        let postes = t.lista(|t| [t.le(), t.le(), t.le()]);
        let indices = |t: &mut Tabela| t.lista(Tabela::indice);
        let grade = t.grade(indices);
        let grade_dos_turbos = t.grade(indices);
        let grade_das_paredes = t.grade(indices);
        let faixas_das_paredes =
            t.grade(|t| t.lista(|t| (t.le() as i64, t.le() as i64, t.indice())));
        let grade_dos_postes = t.grade(indices);
        let celulas = (t.le() != 0.0).then(|| Celulas {
            origem: t.ponto(),
            tamanho: [t.indice(), t.indice()],
            deslocamento: [t.indice(), t.indice()],
            colunas: t.le() as i64,
            blocos: t.grade(Tabela::indice),
            valores,
        });
        assert!(t.0.is_empty());
        Self {
            zonas_caidas: vec![false; zonas.len()],
            turbos_caidos: vec![false; turbos.len()],
            paredes_caidas: vec![false; paredes.len()],
            postes_caidos: vec![false; postes.len()],
            zonas,
            turbos,
            paredes,
            postes,
            grade,
            grade_dos_turbos,
            grade_das_paredes,
            faixas_das_paredes,
            grade_dos_postes,
            celulas,
            candidatas: Vec::new(),
            rampas: Vec::new(),
            bolinhas: Vec::new(),
        }
    }

    pub fn retirarPecas(&mut self, zonas: &[u32], turbos: &[u32], paredes: &[u32], postes: &[u32]) {
        for (caidos, indices) in [
            (&mut self.zonas_caidas, zonas),
            (&mut self.turbos_caidos, turbos),
            (&mut self.paredes_caidas, paredes),
            (&mut self.postes_caidos, postes),
        ] {
            for &i in indices {
                caidos[i as usize] = true;
            }
        }
    }

    pub fn atualizarCelulas(&mut self, pares: &[u32]) {
        if let Some(c) = &mut self.celulas {
            for par in pares.chunks_exact(2) {
                c.valores[par[0] as usize] = par[1];
            }
        }
    }

    // A vista JS só é usada entre chamadas WASM e acompanha a memória que cresce.
    pub fn reservarBolinhas(&mut self, quantas: usize) -> usize {
        self.bolinhas.resize(quantas * 8, 0.0);
        self.bolinhas.as_ptr() as usize
    }

    pub fn passoDasForcas(
        &mut self,
        corpos: &mut RawRigidBodySet,
        n: usize,
        passo: f64,
        ajustes: &[f64],
    ) {
        let a = Ajustes::ler(ajustes);
        // O buffer pertence à pista. Retirá-lo temporariamente libera o acesso
        // às tabelas enquanto cada linha é lida e devolvida na mesma ordem.
        // Entrada por bolinha: handle, x, y, massa, id, parada (sinal =
        // encostada), lenta, naRoleta. Na saída id/parada viram vx0/vy0.
        let mut bolinhas = std::mem::take(&mut self.bolinhas);
        for b in bolinhas[..n * 8].chunks_exact_mut(8) {
            self.forcas(corpos, b, passo, &a);
        }
        self.bolinhas = bolinhas;
    }
}

struct Ajustes {
    inclinacao: f64,
    atrito: f64,
    minimo: f64,
    forca_do_minimo: f64,
    cos_desvio: f64,
    sin_desvio: f64,
    largou: bool,
    salto: bool,
    espera_no_pino: f64,
    forca_no_pino: f64,
    toque_no_pino: f64,
    puxa_roleta: bool,
    passos_da_roleta: f64,
    atrito_de_lado: f64,
    poco_forca: f64,
    poco_max: f64,
    poco_giro: f64,
    funil_perde_giro: bool,
    funil_freio: f64,
    nariz_alcance: f64,
    nariz_forca: f64,
    rampa: bool,
    rampa_faixa: f64,
    rampa_forca: f64,
    trilho_largura: f64,
    trilho_freio: f64,
    trilho_paralelas: f64,
}

impl Ajustes {
    fn ler(valores: &[f64]) -> Self {
        let t = &mut Tabela(valores);
        Self {
            inclinacao: t.le(),
            atrito: t.le(),
            minimo: t.le(),
            forca_do_minimo: t.le(),
            cos_desvio: t.le(),
            sin_desvio: t.le(),
            largou: t.le() != 0.0,
            salto: t.le() != 0.0,
            espera_no_pino: t.le(),
            forca_no_pino: t.le(),
            toque_no_pino: t.le(),
            puxa_roleta: t.le() != 0.0,
            passos_da_roleta: t.le(),
            atrito_de_lado: t.le(),
            poco_forca: t.le(),
            poco_max: t.le(),
            poco_giro: t.le(),
            funil_perde_giro: t.le() != 0.0,
            funil_freio: t.le(),
            nariz_alcance: t.le(),
            nariz_forca: t.le(),
            rampa: t.le() != 0.0,
            rampa_faixa: t.le(),
            rampa_forca: t.le(),
            trilho_largura: t.le(),
            trilho_freio: t.le(),
            trilho_paralelas: t.le(),
        }
    }
}

const PASSO: f64 = 1.0 / 60.0;
const RAIO: f64 = 10.5;
const BEIRADA: f64 = 12.0;
const CONTATO: f64 = RAIO + 5.0;
const ARCO: u8 = 1;
const ROLETA: u8 = 2;
const FUNIL: u8 = 3;
const SAIDA: u8 = 4;

fn chave([x, y]: Ponto, lado: f64) -> i64 {
    ((x / lado).floor() * 65536.0 + (y / lado).floor()) as i64
}

fn dentro([x, y]: Ponto, poligono: &[Ponto]) -> bool {
    let Some(&ultimo) = poligono.last() else {
        return false;
    };
    let mut b = ultimo;
    let mut achou = false;
    for &a in poligono {
        if (a[1] > y) != (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] {
            achou = !achou;
        }
        b = a;
    }
    achou
}

// Math.hypot com dois argumentos no V8. O quadrado da maior razão é 1.
// A divisão precede a raiz e a escala volta só no final, na ordem do JS.
fn hypot(x: f64, y: f64) -> f64 {
    let (x, y) = (x.abs(), y.abs());
    if x.is_infinite() || y.is_infinite() {
        return f64::INFINITY;
    }
    if x.is_nan() || y.is_nan() {
        return f64::NAN;
    }
    let maior = x.max(y);
    if maior == 0.0 {
        return 0.0;
    }
    let menor_normalizado = x.min(y) / maior;
    (1.0 + menor_normalizado * menor_normalizado).sqrt() * maior
}

fn um_se_zero(v: f64) -> f64 {
    if v == 0.0 || v.is_nan() {
        1.0
    } else {
        v
    }
}

fn sobra_do_segmento([x, y]: Ponto, [ax, ay]: Ponto, [bx, by]: Ponto) -> Ponto {
    let dx = bx - ax;
    let dy = by - ay;
    let n = um_se_zero(dx * dx + dy * dy);
    let t = (((x - ax) * dx + (y - ay) * dy) / n).clamp(0.0, 1.0);
    [x - ax - t * dx, y - ay - t * dy]
}

fn direcao(z: &Zona, [x, y]: Ponto) -> (Ponto, f64) {
    match z.tipo {
        ARCO | ROLETA => {
            let rx = x - z.centro[0];
            let ry = y - z.centro[1];
            let d = um_se_zero(hypot(rx, ry));
            ([(-ry / d) * z.sentido, (rx / d) * z.sentido], 0.0)
        }
        FUNIL => {
            let rx = z.centro[0] - x;
            let ry = z.centro[1] - y;
            let d = um_se_zero(hypot(rx, ry));
            ([rx / d, ry / d], d)
        }
        SAIDA => {
            let dx = z.alvo[0] - x;
            let dy = z.alvo[1] - y;
            let d = hypot(dx, dy);
            if d > 1.0 {
                ([dx / d, dy / d], 0.0)
            } else {
                (z.dir, 0.0)
            }
        }
        _ => (z.dir, 0.0),
    }
}

fn impulso(corpo: &mut RigidBody, x: f64, y: f64) {
    corpo.apply_impulse(na::Vector2::new(x as f32, y as f32), true);
}

impl RawForcasDaPista {
    fn zona(&self, p: Ponto, chave: i64) -> Option<usize> {
        if let Some(i) = self.celulas.as_ref().and_then(|c| c.zona(p)) {
            return Some(i);
        }
        let lista = self.grade.get(&chave)?;
        for &i in lista.iter().rev() {
            if !self.zonas_caidas[i] && dentro(p, &self.zonas[i].poligono) {
                return Some(i);
            }
        }
        let mut menor = BEIRADA + RAIO;
        let mut achada = None;
        for &i in lista {
            if self.zonas_caidas[i] {
                continue;
            }
            let poligono = &self.zonas[i].poligono;
            if let Some(&ultimo) = poligono.last() {
                let mut anterior = ultimo;
                for &atual in poligono {
                    let [rx, ry] = sobra_do_segmento(p, anterior, atual);
                    let d = hypot(rx, ry);
                    if d < menor {
                        menor = d;
                        achada = Some(i);
                    }
                    anterior = atual;
                }
            }
        }
        achada
    }

    fn forcas(&mut self, corpos: &mut RawRigidBodySet, b: &mut [f64], passo: f64, a: &Ajustes) {
        let handle: FlatHandle = b[0];
        let p = [b[1], b[2]];
        let massa = b[3];
        let id = b[4] as usize;
        let encostada = b[5].is_sign_negative();
        let parada = b[5].abs();
        let chave = chave(p, 120.0);
        let indice = utils::body_handle(handle);
        if a.salto {
            let v = corpos.0[indice].linvel();
            b[4] = v.x as f64;
            b[5] = v.y as f64;
        }

        if let Some(lista) = self.grade_dos_turbos.get(&chave) {
            for &i in lista {
                let t = &self.turbos[i];
                if !self.turbos_caidos[i] && dentro(p, &t.poligono) {
                    let kt = t.forca * massa * PASSO;
                    impulso(&mut corpos.0[indice], t.dir[0] * kt, t.dir[1] * kt);
                    break;
                }
            }
        }
        let Some(i) = self.zona(p, chave) else { return };
        // As rampas reutilizam o próprio buffer de trabalho da pista. Fazemos
        // sua consulta antes de pegar a zona por empréstimo, pois ela só lê geometria.
        let rampa = if a.rampa { self.rampa(p, a) } else { None };
        let z = &self.zonas[i];
        let ([mut ux, mut uy], r) = direcao(z, p);
        let corpo = &mut corpos.0[indice];
        let [x, y] = p;
        if a.largou && parada >= a.espera_no_pino {
            if let Some(lista) = self.grade_dos_postes.get(&chave) {
                for &i in lista {
                    if self.postes_caidos[i] {
                        continue;
                    }
                    let [px, py, pr] = self.postes[i];
                    let nx = x - px;
                    let ny = y - py;
                    let dist = hypot(nx, ny);
                    if dist > pr + RAIO + a.toque_no_pino || dist < 1e-6 {
                        continue;
                    }
                    let tx = -ny / dist;
                    let ty = nx / dist;
                    let lado = tx * ux + ty * uy;
                    let s = if lado.abs() > 0.05 {
                        lado.signum()
                    } else {
                        paridade(id)
                    };
                    let k = a.forca_no_pino * massa * PASSO * s;
                    impulso(corpo, tx * k, ty * k);
                    break;
                }
            }
        }
        if z.tipo == ROLETA && a.puxa_roleta {
            b[7] = if b[7].is_nan() { 1.0 } else { b[7] + 1.0 };
            let w = (b[7] / a.passos_da_roleta).min(1.0);
            let ex = z.alvo[0] - x;
            let ey = z.alvo[1] - y;
            let de = um_se_zero(hypot(ex, ey));
            ux = ux * (1.0 - w) + (ex / de) * w * 1.6;
            uy = uy * (1.0 - w) + (ey / de) * w * 1.6;
            let n = um_se_zero(hypot(ux, uy));
            ux /= n;
            uy /= n;
        } else {
            b[7] = 0.0;
        }
        let mut k = a.inclinacao * massa * PASSO;
        let mut fator_de_lado = a.atrito_de_lado;
        let mut freio = 0.0;
        if z.descida != 0.0 {
            k += z.descida * massa * PASSO;
        }
        if z.tipo == FUNIL {
            let proporcao = z.raio / r.max(z.buraco);
            let forca = (a.poco_forca * (proporcao * proporcao)).min(a.poco_max);
            k = forca * massa * PASSO;
            fator_de_lado = if encostada && a.funil_perde_giro {
                1.0
            } else {
                a.poco_giro
            };
            if encostada {
                freio = a.funil_freio;
            }
        }
        let mut ex = 0.0;
        let mut ey = 0.0;
        if let Some([p, u, n]) = z.nariz {
            let rx = x - p[0];
            let ry = y - p[1];
            let antes = -(rx * u[0] + ry * u[1]);
            let lado = rx * n[0] + ry * n[1];
            if antes > 0.0 && antes < a.nariz_alcance {
                let s = if lado.abs() > 0.5 {
                    lado.signum()
                } else {
                    paridade(id)
                };
                let f = a.nariz_forca * (1.0 - antes / a.nariz_alcance) * s * massa * PASSO;
                ex += n[0] * f;
                ey += n[1] * f;
            }
        }
        let mut no_trilho = false;
        if let Some((wx, wy, largura)) = rampa {
            no_trilho = largura < a.trilho_largura && z.tipo != FUNIL && z.tipo != ROLETA;
            if !no_trilho {
                ex += wx * massa * PASSO;
                ey += wy * massa * PASSO;
            }
        }
        if no_trilho || fator_de_lado < 1.0 || freio > 0.0 {
            let vx = corpo.linvel().x as f64;
            let vy = corpo.linvel().y as f64;
            let frente = vx * ux + vy * uy;
            let lx = vx - frente * ux;
            let ly = vy - frente * uy;
            if no_trilho {
                ex -= lx * a.trilho_freio * massa;
                ey -= ly * a.trilho_freio * massa;
            } else {
                let c = ((1.0 - fator_de_lado) * a.atrito - freio) * PASSO * massa;
                ex += lx * c;
                ey += ly * c;
            }
        }
        impulso(corpo, ux * k + ex, uy * k + ey);
        if a.forca_do_minimo > 0.0 && z.minimo && a.largou {
            let v = corpo.linvel();
            let no_sentido = v.x as f64 * ux + v.y as f64 * uy;
            if no_sentido < a.minimo {
                b[6] += 1.0;
                if b[6] > 30.0 {
                    let c = a.cos_desvio;
                    let s = a.sin_desvio * paridade(id + (passo / 360.0).floor() as usize);
                    (ux, uy) = (ux * c - uy * s, ux * s + uy * c);
                }
                let k = ((a.minimo - no_sentido) * 4.0).min(a.forca_do_minimo) * massa * PASSO;
                impulso(corpo, ux * k, uy * k);
            } else {
                b[6] = 0.0;
            }
        }
    }

    fn rampa(&mut self, [x, y]: Ponto, a: &Ajustes) -> Option<(f64, f64, f64)> {
        let chave = chave([x, y], 48.0);
        let coluna = (chave + 32768).div_euclid(65536);
        let linha = chave - coluna * 65536;
        let lista = self
            .grade_das_paredes
            .get(&chave)
            .map_or(&[][..], Vec::as_slice);
        let indices = if let Some(faixas) = self.faixas_das_paredes.get(&coluna) {
            self.candidatas.clear();
            self.candidatas.extend_from_slice(lista);
            for &(inicio, fim, i) in faixas {
                if linha >= inicio && linha <= fim {
                    self.candidatas.push(i);
                }
            }
            self.candidatas.sort_unstable();
            self.candidatas.as_slice()
        } else {
            lista
        };
        let alcance = CONTATO + a.rampa_faixa;
        let (mut f1, mut x1, mut y1, mut d1) = (0.0, 0.0, 0.0, 0.0);
        self.rampas.clear();
        for &i in indices {
            if self.paredes_caidas[i] {
                continue;
            }
            let p = &self.paredes[i];
            let [ax, ay] = p.a;
            let [bx, by] = p.b;
            if x < ax.min(bx) - alcance
                || x > ax.max(bx) + alcance
                || y < ay.min(by) - alcance
                || y > ay.max(by) + alcance
            {
                continue;
            }
            let dx = bx - ax;
            let dy = by - ay;
            if p.lado == 2.0 || (p.lado != 0.0 && (dx * (y - ay) - dy * (x - ax)) * p.lado <= 0.0) {
                continue;
            }
            let [rx, ry] = sobra_do_segmento([x, y], p.a, p.b);
            let d = hypot(rx, ry);
            let livre = d - CONTATO;
            if livre >= a.rampa_faixa || d < 1e-6 {
                continue;
            }
            let f = a.rampa_forca * (1.0 - livre / a.rampa_faixa).min(1.0);
            self.rampas.push((f, rx / d, ry / d, d));
            if f > f1 {
                (f1, x1, y1, d1) = (f, rx / d, ry / d, d);
            }
        }
        if f1 == 0.0 {
            return None;
        }
        let (mut f2, mut x2, mut y2, mut d2) = (0.0, 0.0, 0.0, 0.0);
        for &(f, x, y, d) in &self.rampas {
            if f > f2 && x * x1 + y * y1 < 0.0 {
                (f2, x2, y2, d2) = (f, x, y, d);
            }
        }
        let largura = if f2 != 0.0 && x1 * x2 + y1 * y2 < -a.trilho_paralelas {
            d1 + d2
        } else {
            f64::INFINITY
        };
        Some((x1 * f1 + x2 * f2, y1 * f1 + y2 * f2, largura))
    }
}

fn paridade(id: usize) -> f64 {
    if id % 2 == 0 {
        -1.0
    } else {
        1.0
    }
}
