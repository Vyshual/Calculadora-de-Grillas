/* =====================================================================================
   MODO SIMPLE: cuatro preguntas y tres propuestas de margen
   Usa el cálculo del núcleo (proponerMargenes). "Quiero más detalle" pasa los valores al modo avanzado.
   ===================================================================================== */

// --- MÓDULO 1: DATOS Y GUARDADO ----------------------------------------------------------------
const CLAVE_SIMPLE = 'estudioGrilla.simple', CLAVE_MODO = 'estudioGrilla.modo';
const SIMPLE_INICIAL = { ancho: 595.28, alto: 841.89, unidad: 'pt', ppp: 300, tamano: 10, interlineado: 14, estructura: 'columnas', columnas: 1, filas: 3, margenes: 'iguales', elegida: 1, visto: false };
function cargarSimple() { try { return { ...SIMPLE_INICIAL, ...JSON.parse(localStorage.getItem(CLAVE_SIMPLE)) }; } catch (e) { return { ...SIMPLE_INICIAL }; } }
let simple = cargarSimple();
const guardarSimple = () => { try { localStorage.setItem(CLAVE_SIMPLE, JSON.stringify(simple)); } catch (e) { /* sin guardado */ } };
const $s = id => document.getElementById(id);
const unidadTexto = () => simple.unidad === 'px' ? 'px' : 'pt';                    // letra e interlineado van en pt (o px si la página es en px)
const fmtS = v => `${Grilla.redondear(Grilla.dePuntos(v, simple.unidad, simple.ppp), 2)} ${simple.unidad}`;

// --- MÓDULO 2: CÁLCULO ------------------------------------------------------------------------------
function calcularSimple() {
  const pt = (v, u) => Grilla.aPuntos(v, u, simple.ppp);
  if (!(simple.ppp > 0)) return { ok: false, errores: ['La resolución (ppp) tiene que ser mayor que 0.'], propuestas: [] };
  const entrada = { ancho: pt(simple.ancho, simple.unidad), alto: pt(simple.alto, simple.unidad), interlineado: pt(simple.interlineado, unidadTexto()),
    columnas: simple.columnas, modular: simple.estructura === 'modular', filas: simple.filas, margenes: simple.margenes };
  return { ...Grilla.proponerMargenes(entrada), entrada };
}

// --- MÓDULO 3: DIBUJOS Y TEXTOS ------------------------------------------------------------------------
function miniatura(p, W, H) {
  const m = p.margenes, L = p.interlineado, alto = p.lineasCaja * L;
  let svg = `<rect width="${W}" height="${H}" style="fill:var(--hoja);stroke:var(--linea);stroke-width:2;vector-effect:non-scaling-stroke"/>`;
  for (let c = 0; c < p.columnas; c++) for (let f = 0; f < p.filas; f++) {
    const x = m.izquierdo + c * (p.anchoColumna + p.medianil), y = m.superior + f * (p.lineasPorModulo + 1) * L;
    svg += `<rect x="${x}" y="${y}" width="${p.anchoColumna}" height="${p.lineasPorModulo * L}" style="fill:var(--amarillo);fill-opacity:.35;stroke:var(--magenta);stroke-width:1.5;vector-effect:non-scaling-stroke"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>`;
}

function resumenMargenes(p) {
  const m = p.margenes;
  return p.margenes.superior === p.margenes.inferior && m.izquierdo === m.derecho && m.superior === m.izquierdo ? `Todos ${fmtS(m.superior)}`
    : `↑ ${fmtS(m.superior)} · → ${fmtS(m.derecho)} · ↓ ${fmtS(m.inferior)} · ← ${fmtS(m.izquierdo)}`;
}

function textoPropuesta(p, r) {
  const m = p.margenes;
  return [`Propuesta ${p.nombre}`, `Margen superior: ${fmtS(m.superior)}`, `Margen inferior: ${fmtS(m.inferior)}`, `Margen izquierdo: ${fmtS(m.izquierdo)}`, `Margen derecho: ${fmtS(m.derecho)}`,
    `Columnas: ${p.columnas} de ${fmtS(p.anchoColumna)} (medianil ${fmtS(p.medianil)})`, p.filas > 1 ? `Módulos: ${p.filas} filas de ${p.lineasPorModulo} líneas` : `Caja de texto: ${p.lineasCaja} líneas`,
    `Letra ${simple.tamano} ${unidadTexto()} / interlineado ${simple.interlineado} ${unidadTexto()}`].join('\n');
}

// --- MÓDULO 4: PANTALLA ---------------------------------------------------------------------------------
function pintarSimple() {
  document.querySelectorAll('.s-campo').forEach(c => c.value = simple[c.dataset.k]);
  document.querySelectorAll('.s-unidad-texto').forEach(s => s.textContent = unidadTexto());
  document.querySelectorAll('[data-estructura]').forEach(b => b.setAttribute('aria-pressed', b.dataset.estructura === simple.estructura));
  document.querySelectorAll('[data-margenes]').forEach(b => b.setAttribute('aria-pressed', b.dataset.margenes === simple.margenes));
  $s('s-etiqueta-filas').hidden = simple.estructura !== 'modular';
  $s('s-resultados').hidden = !simple.visto;
  if (simple.visto) pintarPropuestas();
}

function pintarPropuestas() {
  const r = calcularSimple(), caja = $s('s-propuestas'), detalle = $s('s-detalle');
  if (!r.ok) { caja.innerHTML = ''; detalle.innerHTML = r.errores.map(t => `<p class="mensaje error"><span>${t}</span></p>`).join(''); return; }
  simple.elegida = Math.min(simple.elegida, r.propuestas.length - 1);
  caja.innerHTML = r.propuestas.map((p, i) => `<button type="button" class="propuesta" data-i="${i}" aria-pressed="${i === simple.elegida}">${miniatura(p, r.entrada.ancho, r.entrada.alto)}<span><strong>${p.nombre}</strong><small>${resumenMargenes(p)}</small></span></button>`).join('');
  const p = r.propuestas[simple.elegida], m = p.margenes, entrada = r.entrada, avisos = [];
  const tamanoPt = Grilla.aPuntos(simple.tamano, unidadTexto(), simple.ppp), caracteres = Math.round(p.anchoColumna / (tamanoPt * 0.5));   // un carácter mide en promedio media letra de ancho
  if (simple.tamano > simple.interlineado) avisos.push('El interlineado es menor que el tamaño de la letra: las líneas se van a tocar.');
  if (caracteres < 35) avisos.push(`Con esa columna entran unos ${caracteres} caracteres por línea: es muy corto (lo cómodo ronda 45 a 75). Probá con menos columnas.`);
  if (caracteres > 80) avisos.push(`Con esa columna entran unos ${caracteres} caracteres por línea: es muy largo (lo cómodo ronda 45 a 75). Probá con más columnas.`);
  if (!r.exacto) { const n = Math.round(entrada.alto / entrada.interlineado), sug = Grilla.redondear(Grilla.dePuntos(entrada.alto / n, unidadTexto(), simple.ppp), 3);
    avisos.push(`El alto no es múltiplo exacto del interlineado, así que algún margen no cae en líneas enteras. Con un interlineado de ${sug} ${unidadTexto()} sería exacto.`); }
  const celda = (clase, nombre, v) => `<div class="m ${clase}"><span>${nombre}</span><strong>${fmtS(v)}</strong></div>`;
  detalle.innerHTML = `<div class="insignia ${avisos.length ? 'aviso' : 'ok'}">${avisos.length ? 'Con avisos' : 'Todo en orden'}</div>` + avisos.map(t => `<p class="mensaje aviso"><span>${t}</span></p>`).join('') +
    `<div class="esquema">${celda('sup', 'Superior', m.superior)}${celda('izq', 'Izquierdo', m.izquierdo)}<div class="pagina">${p.nombre}</div>${celda('der', 'Derecho', m.derecho)}${celda('inf', 'Inferior', m.inferior)}</div>` +
    `<dl><dt>Columnas</dt><dd>${p.columnas} de ${fmtS(p.anchoColumna)}</dd><dt>Medianil</dt><dd>${fmtS(p.medianil)}</dd>` +
    (p.filas > 1 ? `<dt>Módulos</dt><dd>${p.filas} filas de ${p.lineasPorModulo} líneas</dd>` : `<dt>Caja de texto</dt><dd>${p.lineasCaja} líneas</dd>`) +
    `<dt>Caracteres por línea</dt><dd>≈ ${caracteres}</dd></dl>` +
    `<div class="acciones"><button type="button" class="chip" id="s-copiar">Copiar márgenes</button><button type="button" class="chip activo" id="s-detalle-avanzado">Quiero más detalle →</button></div>`;
  detalle.dataset.texto = textoPropuesta(p, r);
  detalle.dataset.elegida = JSON.stringify({ p, entrada });
}

// --- MÓDULO 5: EVENTOS ------------------------------------------------------------------------------------
document.querySelectorAll('.s-campo').forEach(c => c.addEventListener('input', () => {
  simple[c.dataset.k] = c.tagName === 'SELECT' ? c.value : Number(c.value) || 0;
  if (c.dataset.k === 'unidad') document.querySelectorAll('.s-unidad-texto').forEach(s => s.textContent = unidadTexto());
  guardarSimple(); if (simple.visto) pintarPropuestas();
}));
FORMATOS.forEach(f => {                                                              // los mismos formatos frecuentes del modo avanzado
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = f.nombre;
  b.addEventListener('click', () => { Object.assign(simple, { unidad: f.unidad, ancho: f.ancho, alto: f.alto, ppp: f.ppp }, f.unidad === 'px' ? { tamano: 16, interlineado: 24 } : { tamano: 10, interlineado: 14 }); guardarSimple(); pintarSimple(); });
  $s('s-formatos').appendChild(b);
});
$s('s-sugerir-interlineado').addEventListener('click', () => { simple.interlineado = Math.round(simple.tamano * 1.2 * 2) / 2; guardarSimple(); pintarSimple(); });
document.querySelectorAll('[data-estructura]').forEach(b => b.addEventListener('click', () => { simple.estructura = b.dataset.estructura; guardarSimple(); pintarSimple(); }));
document.querySelectorAll('[data-margenes]').forEach(b => b.addEventListener('click', () => { simple.margenes = b.dataset.margenes; guardarSimple(); pintarSimple(); }));
$s('s-ver').addEventListener('click', () => { simple.visto = true; guardarSimple(); pintarSimple(); $s('s-resultados').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$s('s-propuestas').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; simple.elegida = Number(b.dataset.i); guardarSimple(); pintarPropuestas(); });
$s('s-detalle').addEventListener('click', async e => {
  if (e.target.id === 's-copiar') {
    try { await navigator.clipboard.writeText($s('s-detalle').dataset.texto); e.target.textContent = 'Copiado ✓'; } catch (err) { e.target.textContent = 'No se pudo copiar'; }
    setTimeout(() => e.target.textContent = 'Copiar márgenes', 1800);
  }
  if (e.target.id === 's-detalle-avanzado') pasarAlAvanzado(JSON.parse($s('s-detalle').dataset.elegida));
});

// "Quiero más detalle": carga la propuesta elegida en el modo avanzado (márgenes ya calculados, a mano)
function pasarAlAvanzado({ p, entrada }) {
  const aPagina = v => Grilla.redondear(Grilla.dePuntos(v, simple.unidad, simple.ppp), 6), m = p.margenes;
  Object.assign(proyecto, { objetivo: 'verificar', unidad: simple.unidad, ppp: simple.ppp, ancho: simple.ancho, alto: simple.alto,
    unidadInterlineado: unidadTexto(), interlineado: simple.interlineado, modoMargenes: 'libre', anchoColumna: 0, medianilManual: false,
    margenSuperior: aPagina(m.superior), margenInferior: aPagina(m.inferior), margenIzquierdo: aPagina(m.izquierdo), margenDerecho: aPagina(m.derecho),
    columnas: p.columnas, filas: p.filas, lineasPorModulo: p.lineasPorModulo, lineasMedianil: p.filas > 1 ? 1 : 0 });
  guardarProyecto(proyecto); ponerEnFormulario(); actualizarObjetivo(); mostrarResultados(); cambiarModo('avanzado'); irASeccion('grilla');
}

// --- MÓDULO 6: MODO SIMPLE / AVANZADO ----------------------------------------------------------------------------
function cambiarModo(modo) {
  document.body.dataset.modo = modo;
  document.querySelectorAll('.modo').forEach(b => b.setAttribute('aria-current', b.dataset.modo === modo ? 'page' : 'false'));
  try { localStorage.setItem(CLAVE_MODO, modo); } catch (e) { /* sin guardado */ }
  window.scrollTo({ top: 0 });
}
document.querySelectorAll('.modo').forEach(b => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
let modoGuardado = null; try { modoGuardado = localStorage.getItem(CLAVE_MODO); } catch (e) { /* sin guardado */ }
cambiarModo(modoGuardado === 'avanzado' ? 'avanzado' : 'simple');                  // la primera vez, el modo simple
pintarSimple();
