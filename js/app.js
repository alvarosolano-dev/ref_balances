/* Interfaz del referencing. Todo queda en el navegador: no se envía nada a ningún servidor. */
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CLAVE = 'referencing.actual.v1', CLAVE_LISTA = 'referencing.guardados.v1';
  const almacen = {
    leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  let S = almacen.leer(CLAVE);
  S = S ? Modelo.normalizar(S) : Modelo.nuevo();
  let R = null;
  let pestana = 'datos';
  let filtroCtl = 'mal';
  let previo = null;
  let coefTxt0 = '1', tolTxt0 = '0';

  // ---------- acceso por ruta ("esp.b.ac.items.0.v.1") ----------
  function obtener(ruta) { return ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), S); }
  function poner(ruta, valor) {
    const p = ruta.split('.'); let o = S;
    for (let i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) o[p[i]] = /^\d+$/.test(p[i + 1]) ? [] : {}; o = o[p[i]]; }
    o[p[p.length - 1]] = valor;
  }
  const Y = () => (S.meta.comp ? [0, 1] : [0]);
  const n = (ruta, extra = '') => `<input class="n" data-b="${ruta}" value="${esc(obtener(ruta) ?? '')}" ${extra} inputmode="decimal" autocomplete="off">`;
  const t = (ruta, ph = '') => `<input class="t" data-b="${ruta}" value="${esc(obtener(ruta) ?? '')}" placeholder="${esc(ph)}">`;
  const c = id => `<td class="c" data-c="${id}"></td>`;
  const cy = pref => Y().map(y => c(`${pref}.${y}`)).join('');
  const sel = (ruta, ops, extra = '') => `<select class="s" data-b="${ruta}" ${extra}>${ops.map(([v, l]) => `<option value="${esc(v)}" ${String(obtener(ruta) ?? '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const x = (accion, args) => `<button class="x" title="Quitar" data-a="${accion}" data-args='${esc(JSON.stringify(args))}'>✕</button>`;
  const btn = (txt, accion, args = {}, cls = 'mini') => `<button class="${cls}" data-a="${accion}" data-args='${esc(JSON.stringify(args))}'>${txt}</button>`;
  const colsY = (act = 'Actual', ant = 'Anterior') => `<th class="n">${act}</th>` + (S.meta.comp ? `<th class="n">${ant}</th>` : '');
  const ctlY = () => Y().map(y => `<th class="n ctl-et">Control ${y ? 'ant.' : 'act.'}</th>`).join('');

  // ---------- opciones de vínculos ----------
  const NB = { ac: 'Activo corriente', anc: 'Activo no corriente', pc: 'Pasivo corriente', pnc: 'Pasivo no corriente' };
  function opItemsESP(soloNoEfectivo = false) {
    const o = [['', '— sin vincular —']];
    for (const k of ['ac', 'anc', 'pc', 'pnc']) for (const it of S.esp.b[k].items) if (!soloNoEfectivo || it.nat !== 'efectivo') o.push([it.id, `${NB[k]} · ${it.label}`]);
    return o;
  }
  function opFilasEFE() {
    const o = [['', '— sin asignar —']];
    for (const s of ['oper', 'inv', 'fin', 'rft']) { if (s === 'rft' && !S.efe.s.rft.usar) continue; for (const r of S.efe.s[s].rows) o.push([r.id, `${Modelo.SEC[s].replace('Actividades ', '')} · ${r.label}`]); }
    return o;
  }
  function opOrigenEFE() {
    const o = [['', '— variación de partidas del ESP / sin vínculo —']];
    S.er.rows.forEach(r => o.push(['er:' + r.id, 'ER · ' + r.label]));
    S.eepn.filas.filter(f => f.t === 'mov' || f.t === 'res').forEach(f => o.push(['eepn:' + f.id, 'EEPN · ' + f.label]));
    o.push(['bu:ame', 'Anexo BU · amortización del ejercicio'], ['bu:alt', 'Anexo BU · altas (con signo negativo)'], ['bu:baj', 'Anexo BU · bajas a valor de origen'], ['bu:amb', 'Anexo BU · bajas de amortizaciones (signo negativo)']);
    return o;
  }
  const opNat = Object.entries(Modelo.NAT);

  // ---------- render de cada panel ----------
  const P = {};
  P.datos = () => {
    const m = 'meta';
    const lista = almacen.leer(CLAVE_LISTA) || {};
    const claves = Object.keys(lista).sort();
    return `<h2>Datos del referencing</h2>
    <p class="ayuda-corta">Completá la empresa y elegí si los estados son comparativos. Todo se guarda solo en este navegador; para pasarlo a otra computadora usá <b>Guardar archivo</b>.</p>
    <div class="form">
      <label>Empresa<input data-b="${m}.empresa" value="${esc(S.meta.empresa)}"></label>
      <label>CUIT<input data-b="${m}.cuit" value="${esc(S.meta.cuit)}"></label>
      <label>Fecha de cierre<input type="date" data-b="${m}.fecha" value="${esc(S.meta.fecha)}"></label>
      <label>Ejercicio económico<input data-b="${m}.ejercicio" value="${esc(S.meta.ejercicio)}" placeholder="N° 12 / primer ejercicio irregular"></label>
      <label>Moneda de presentación<input data-b="${m}.moneda" value="${esc(S.meta.moneda)}"></label>
      <label>Decimales que se presentan<select data-b="${m}.dec"><option value="2" ${+S.meta.dec === 2 ? 'selected' : ''}>2 (pesos y centavos)</option><option value="0" ${+S.meta.dec === 0 ? 'selected' : ''}>0 (pesos enteros o miles)</option></select></label>
      <label>Información comparativa<select data-b="${m}.comp"><option value="1" ${S.meta.comp ? 'selected' : ''}>Sí: columna actual y anterior</option><option value="0" ${!S.meta.comp ? 'selected' : ''}>No (primer ejercicio)</option></select></label>
    </div>
    <label class="nota" style="display:block;margin-top:6px">Observaciones del trabajo<br><textarea data-b="meta.notas" rows="3" style="width:100%;max-width:900px">${esc(S.meta.notas)}</textarea></label>
    <div class="acciones">
      ${btn('Guardar en este navegador', 'guardarLocal', {}, 'p')} ${btn('Guardar archivo (.json)', 'exportar', {}, 'sec')}
      <label class="sec" style="display:inline-flex;align-items:center;cursor:pointer;border:1px solid var(--marca);border-radius:5px;padding:5px 11px;color:var(--marca)">Abrir archivo<input type="file" accept=".json,application/json" id="abrir" hidden></label>
      ${btn('Nuevo referencing', 'nuevo', {}, 'sec')} ${btn('Cargar ejemplo', 'ejemplo', {}, 'sec')} ${btn('Imprimir / PDF', 'imprimir', {}, 'sec')} ${btn('Exportar controles (CSV)', 'csv', {}, 'sec')}
    </div>
    <h3>Guardados en este navegador</h3>
    ${claves.length ? `<table class="t"><tr><th>Empresa y fecha</th><th>Guardado</th><th></th></tr>${claves.map(k => `<tr><td>${esc(k)}</td><td>${esc(new Date(lista[k].cuando).toLocaleString('es-AR'))}</td><td>${btn('Abrir', 'abrirLocal', { k })} ${btn('Borrar', 'borrarLocal', { k })}</td></tr>`).join('')}</table>` : '<p class="vacio">Todavía no guardaste ninguno.</p>'}
    <h3>Cómo se usa</h3>
    <ol class="nota" style="font-size:13px;max-width:900px">
      <li>Tipeá o pegá desde Word cada estado, nota y anexo (celdas celestes). Escribí los importes como en el balance: <code>1.234,56</code>, <code>(1.234,56)</code> o <code>-.-</code>.</li>
      <li>Cada control debe dar <b>cero</b>. Si no da, la celda se pone en rojo. Hacé clic en una celda roja para aclarar la diferencia si está explicada.</li>
      <li>En el ESP asigná cada rubro a su línea del Estado de Flujo de Efectivo. En las notas podés mandar una línea a otra actividad (por ejemplo, préstamos otorgados a inversión).</li>
      <li>Revisá la pestaña <b>Controles</b>: el referencing está OK cuando no quedan diferencias ni avisos abiertos.</li>
      <li>Volvé a tipear las cifras cada vez que cambie el balance de Word.</li>
    </ol>`;
  };

  P.esp = () => {
    const bloque = k => {
      const b = S.esp.b[k], act = k === 'ac' || k === 'anc';
      return `<div class="bloque"><div class="cab"><b>${NB[k]}</b> ${btn('+ rubro', 'addItem', { k })} ${btn('Pegar desde Word', 'pegar', { dest: 'esp', k })}</div>
      <table class="t"><tr><th>Rubro</th>${colsY()}<th>Naturaleza (EFE)</th><th>Línea del EFE</th><th></th></tr>
      ${b.items.map((it, i) => `<tr><td>${t(`esp.b.${k}.items.${i}.label`)}</td>${Y().map(y => `<td>${n(`esp.b.${k}.items.${i}.v.${y}`)}</td>`).join('')}
        <td>${sel(`esp.b.${k}.items.${i}.nat`, opNat)}</td><td>${it.nat === 'efectivo' || it.nat === 'bienes' ? `<span class="nota">${it.nat === 'efectivo' ? 'cruza con el efectivo del EFE' : 'se controla con el anexo'}</span>` : sel(`esp.b.${k}.items.${i}.efe`, opFilasEFE())}</td>
        <td>${x('delItem', { k, i })}</td></tr>`).join('')}
      <tr class="tot"><td>Total ${NB[k].toLowerCase()}</td>${Y().map(y => `<td>${n(`esp.b.${k}.tot.${y}`)}</td>`).join('')}<td colspan="3"></td></tr>
      <tr><td class="ctl-et">Control de suma</td>${cy(`esp.${k}`)}<td colspan="3"></td></tr></table></div>`;
    };
    const fila = (lbl, k, id) => `<tr class="tot"><td>${lbl}</td>${Y().map(y => `<td>${n(`esp.${k}.${y}`)}</td>`).join('')}</tr><tr><td class="ctl-et">Control</td>${cy(id)}</tr>`;
    return `<h2>Estado de Situación Patrimonial</h2>
    <p class="ayuda-corta">La naturaleza de cada rubro dice a qué actividad del Estado de Flujo de Efectivo debe ir su variación: los préstamos tomados (pasivo) a <b>financiación</b>, los préstamos otorgados (activo) a <b>inversión</b>.</p>
    <div><h3>Activo</h3>${bloque('ac')}${bloque('anc')}<table class="t" style="max-width:760px">${fila('Total del activo', 'ta', 'esp.ta')}</table></div>
    <div><h3>Pasivo y patrimonio neto</h3>${bloque('pc')}${bloque('pnc')}<table class="t" style="max-width:760px">${fila('Total del pasivo', 'tp', 'esp.tp')}
      <tr class="tot"><td>Patrimonio neto (según estado respectivo)</td>${Y().map(y => `<td>${n(`esp.pn.${y}`)}</td>`).join('')}</tr><tr><td class="ctl-et">Cruce con el EEPN</td>${c('eepn.x.pn.0')}${S.meta.comp ? c('eepn.x.pn.1') : ''}</tr>
      ${fila('Total del pasivo y patrimonio neto', 'tppn', 'esp.tppn')}
      <tr><td class="ctl-et">Total activo = Total pasivo y PN</td>${cy('esp.igual')}</tr></table></div>`;
  };

  P.er = () => `<h2>Estado de Resultados</h2>
    <p class="ayuda-corta">Marcá como <b>subtotal</b> las líneas que acumulan las anteriores (ganancia bruta, resultado antes del impuesto, resultado del ejercicio). El último subtotal se toma como resultado del ejercicio. Indicá qué líneas salen del anexo de gastos.</p>
    <div class="acciones">${btn('+ línea', 'addER')} ${btn('Pegar desde Word', 'pegar', { dest: 'er' })}</div>
    <table class="t"><tr><th>Concepto</th><th>Tipo</th><th>Columna del anexo de gastos</th>${colsY()}${ctlY()}<th></th></tr>
    ${S.er.rows.map((r, i) => `<tr class="${r.t === 'subtotal' ? 'tot' : ''}"><td>${t(`er.rows.${i}.label`)}</td><td>${sel(`er.rows.${i}.t`, [['linea', 'Línea'], ['subtotal', 'Subtotal']])}</td>
      <td>${r.t === 'subtotal' ? '' : sel(`er.rows.${i}.anexo`, [['', '—'], ['costo', 'Costo'], ['comer', 'Comercialización'], ['admin', 'Administración'], ['fin', 'Financiación']])}</td>
      ${Y().map(y => `<td>${n(`er.rows.${i}.v.${y}`)}</td>`).join('')}${r.t === 'subtotal' ? cy(`er.${r.id}`) : Y().map(() => '<td></td>').join('')}
      <td>${btn('↑', 'subirER', { i })} ${x('delER', { i })}</td></tr>`).join('')}</table>
    <p class="nota" data-info="er"></p>`;

  P.eepn = () => {
    const E = S.eepn, cols = E.cols;
    const head = `<tr><th>Rubros</th>${cols.map((cl, j) => `<th class="n">${t(`eepn.cols.${j}.label`)}<div>${sel(`eepn.cols.${j}.g`, [['ap', 'Aporte'], ['res', 'Rdo. acumulado']])} ${x('delCol', { j })}</div></th>`).join('')}
      <th class="n">Total aportes</th><th class="n">Total PN actual</th>${S.meta.comp ? '<th class="n">Total PN anterior</th>' : ''}<th class="n ctl-et">Ctrl aportes</th><th class="n ctl-et">Ctrl total</th><th></th></tr>`;
    const tipos = [['ini', 'Saldo al inicio'], ['mod', 'Modificación saldos iniciales'], ['inim', 'Inicio modificado'], ['mov', 'Movimiento'], ['res', 'Resultado del ejercicio'], ['cie', 'Saldo al cierre']];
    const filas = E.filas.map((f, i) => `<tr class="${f.t === 'cie' || f.t === 'inim' ? 'tot' : ''}"><td>${t(`eepn.filas.${i}.label`)}<div>${sel(`eepn.filas.${i}.t`, tipos)}</div></td>
      ${cols.map(cl => `<td>${n(`eepn.filas.${i}.v.${cl.id}`)}</td>`).join('')}<td>${n(`eepn.filas.${i}.tap`)}</td><td>${n(`eepn.filas.${i}.tact`)}</td>${S.meta.comp ? `<td>${n(`eepn.filas.${i}.tant`)}</td>` : ''}
      ${c(`eepn.h1.${f.id}`)}${c(`eepn.h2.${f.id}`)}<td>${btn('↑', 'subirFila', { i })} ${x('delFila', { i })}</td></tr>`).join('');
    const claves = [...cols.map(cl => cl.id), 'tap', 'tact'].concat(S.meta.comp ? ['tant'] : []);
    const ctlFila = (pref, lbl) => `<tr><td class="ctl-et">${lbl}</td>${claves.map(k => c(`${pref}.${k}`)).join('')}<td colspan="3"></td></tr>`;
    return `<h2>Estado de Evolución del Patrimonio Neto</h2>
    <p class="ayuda-corta">Los controles verifican cada fila (aportes y total) y cada columna (inicio + movimientos = cierre). Además cruza el cierre con el ESP, el resultado con el ER y el inicio con el cierre del ejercicio anterior.</p>
    <div class="acciones">${btn('+ fila de movimiento', 'addFila')} ${btn('+ columna', 'addCol')}</div>
    <div style="overflow-x:auto"><table class="t ancho">${head}${filas}${ctlFila('eepn.v1', 'Inicio + modif. = inicio modificado')}${ctlFila('eepn.v2', 'Inicio + movimientos = cierre')}</table></div>
    <h3>Cruces del EEPN</h3><table class="t" style="max-width:820px">
      <tr><td>PN al cierre = Patrimonio neto del ESP (actual)</td>${c('eepn.x.pn.0')}</tr>
      ${S.meta.comp ? `<tr><td>PN al cierre anterior = Patrimonio neto del ESP (anterior)</td>${c('eepn.x.pn.1')}</tr><tr><td>Saldo al inicio = PN al cierre del ejercicio anterior</td>${c('eepn.x.ini')}</tr>` : ''}
      <tr><td>Resultado del ejercicio = resultado del ER</td>${c('eepn.x.res.0')}</tr>${S.meta.comp ? `<tr><td>Resultado del ejercicio anterior = ER anterior</td>${c('eepn.x.res.1')}</tr>` : ''}</table>`;
  };

  P.efe = () => {
    const E = S.efe, va = E.va;
    const fv = (k, lbl) => `<tr class="${k === 'inim' || k === 'aum' ? 'tot' : ''}"><td>${lbl}</td>${Y().map(y => `<td>${n(`efe.va.${k}.${y}`)}</td>`).join('')}</tr>`;
    const sec = s => {
      const sc = E.s[s];
      return `<div class="bloque efe-sec"><div class="cab"><b>${Modelo.SEC[s]}</b> <span class="etq ${s}">${s === 'oper' ? 'operativas' : s === 'inv' ? 'inversión' : s === 'fin' ? 'financiación' : 'RFyT'}</span> ${btn('+ línea', 'addEFE', { s })} ${btn('Pegar desde Word', 'pegar', { dest: 'efe', s })}</div>
      <table class="t"><tr><th>Concepto</th><th>Se cruza con</th>${colsY()}${ctlY()}<th></th></tr>
      ${sc.rows.map((r, i) => `<tr><td>${t(`efe.s.${s}.rows.${i}.label`)}<div class="nota" data-det="${r.id}"></div></td><td>${sel(`efe.s.${s}.rows.${i}.origen`, opOrigenEFE())}</td>
        ${Y().map(y => `<td>${n(`efe.s.${s}.rows.${i}.v.${y}`)}</td>`).join('')}${cy(`efe.r.${r.id}`)}<td>${btn('↑', 'subirEFE', { s, i })} ${x('delEFE', { s, i })}</td></tr>`).join('')}
      <tr class="tot"><td>Flujo neto de ${Modelo.SEC[s].toLowerCase()}</td><td></td>${Y().map(y => `<td>${n(`efe.s.${s}.sub.${y}`)}</td>`).join('')}${cy(`efe.sub.${s}`)}<td></td></tr></table></div>`;
    };
    return `<h2>Estado de Flujo de Efectivo</h2>
    <p class="ayuda-corta">Cada línea se cruza con su origen: el ER, el EEPN, el anexo de bienes de uso o la variación de los rubros del ESP que le asignaste. En el ejercicio anterior solo se controlan los vínculos con el ER y el EEPN, porque para las variaciones haría falta el balance de dos años atrás.</p>
    <div class="acciones">${btn('Vincular automáticamente', 'autoVincular', {}, 'sec')} <span class="nota">Sugiere a qué línea del EFE va cada rubro del ESP y con qué se cruza cada línea, por el parecido de los nombres.</span></div>
    <h3>Variaciones del efectivo</h3><table class="t" style="max-width:700px"><tr><th></th>${colsY()}</tr>
    ${fv('ini', 'Efectivo al inicio del ejercicio')}${fv('mod', 'Modificación de ejercicios anteriores')}${fv('inim', 'Efectivo al inicio modificado')}<tr><td class="ctl-et">Control de suma</td>${cy('efe.inim')}</tr>
    ${fv('cie', 'Efectivo al cierre del ejercicio')}<tr><td class="ctl-et">Cruce con el ESP</td>${cy('efe.x.esp')}</tr>
    ${fv('aum', 'Aumento (disminución) neto del efectivo')}<tr><td class="ctl-et">Control de suma</td>${cy('efe.aum')}</tr>
    ${S.meta.comp ? `<tr><td class="ctl-et">Inicio = cierre del ejercicio anterior</td>${c('efe.x.ini')}</tr>` : ''}</table>
    ${sec('oper')}${sec('inv')}${sec('fin')}
    <label class="nota"><input type="checkbox" data-b="efe.s.rft.usar" ${E.s.rft.usar ? 'checked' : ''}> Presenta por separado los resultados financieros y por tenencia generados por el efectivo</label>
    ${E.s.rft.usar ? sec('rft') : ''}
    <table class="t" style="max-width:700px"><tr class="tot"><td>Aumento (disminución) neto según las causas</td>${Y().map(y => `<td>${n(`efe.tot.${y}`)}</td>`).join('')}</tr>
    <tr><td class="ctl-et">Suma de las actividades</td>${cy('efe.tot')}</tr><tr><td class="ctl-et">Igual a la variación del efectivo</td>${cy('efe.x.aum')}</tr></table>`;
  };

  P.notas = () => {
    const opLink = () => {
      const o = [['', '— sin vincular —']];
      for (const k of ['ac', 'anc', 'pc', 'pnc']) for (const it of S.esp.b[k].items) o.push(['esp:' + it.id, `ESP · ${NB[k]} · ${it.label}`]);
      S.er.rows.forEach(r => o.push(['er:' + r.id, 'ER · ' + r.label]));
      o.push(['efe:cie', 'EFE · efectivo al cierre (conciliación)']);
      return o;
    };
    const blq = (nt, ni) => {
      const [tipo, ref] = (nt.link || '').split(':');
      const it = tipo === 'esp' ? opItemsESP().find(o => o[0] === ref) : null;
      const item = it ? Object.values(S.esp.b).flatMap(b => b.items).find(i => i.id === ref) : null;
      const conEFE = item && item.nat !== 'efectivo' && item.nat !== 'bienes';
      return `<div class="bloque" id="nota-${nt.id}"><div class="cab">${t(`notas.${ni}.titulo`, 'Título de la nota')} <span class="nota">Se cruza con</span> ${sel(`notas.${ni}.link`, opLink())}
        ${btn('+ línea', 'addLinea', { ni })} ${btn('+ transporte', 'addTransp', { ni })} ${btn('Pegar desde Word', 'pegar', { dest: 'nota', ni })} ${btn('↑', 'subirNota', { ni })} ${x('delNota', { ni })}</div>
      <table class="t"><tr><th>Concepto</th>${colsY()}${conEFE ? '<th>Naturaleza</th><th>Línea del EFE (si no es la del rubro)</th>' : ''}<th class="ctl-et">Transporte</th><th></th></tr>
      ${nt.lines.map((l, li) => `<tr class="${l.t === 'transporte' ? 'sub' : ''}"><td>${t(`notas.${ni}.lines.${li}.label`)}</td>${Y().map(y => `<td>${n(`notas.${ni}.lines.${li}.v.${y}`)}</td>`).join('')}
        ${conEFE ? (l.t === 'transporte' ? '<td></td><td></td>' : `<td>${sel(`notas.${ni}.lines.${li}.nat`, [['', '(la del rubro)'], ...opNat.filter(([k]) => k !== 'efectivo' && k !== 'bienes')])}</td><td>${sel(`notas.${ni}.lines.${li}.efe`, opFilasEFE().map(o => o[0] === '' ? ['', '(la del rubro)'] : o))}</td>`) : ''}
        ${l.t === 'transporte' ? Y().map(y => c(`nota.${nt.id}.tr.${l.id}.${y}`)).join('') : '<td></td>'}<td>${btn('↑', 'subirLinea', { ni, li })} ${x('delLinea', { ni, li })}</td></tr>`).join('')}
      <tr class="tot"><td>Total</td>${Y().map(y => `<td>${n(`notas.${ni}.tot.${y}`)}</td>`).join('')}${conEFE ? '<td colspan="2"></td>' : ''}<td colspan="2"></td></tr>
      <tr><td class="ctl-et">Control de suma</td>${cy(`nota.${nt.id}.s`)}</tr><tr><td class="ctl-et">Cruce con el estado</td>${nt.link === 'efe:cie' ? c(`nota.${nt.id}.x.0`) : cy(`nota.${nt.id}.x`)}</tr></table></div>`;
    };
    return `<h2>Notas</h2>
    <p class="ayuda-corta">Cada nota suma sus líneas y cruza su total con el rubro del estado que explica. Si la nota tiene un <b>transporte</b> (pasa a la hoja siguiente), agregalo como línea "Transporte": se controla que sea la suma de lo anterior.</p>
    <div class="acciones">${btn('+ nueva nota', 'addNota', {}, 'p')} ${btn('Crear una nota por cada rubro del ESP', 'notasDesdeESP', {}, 'sec')} ${btn('Vincular notas automáticamente', 'autoVincular', {}, 'sec')}</div>
    ${S.notas.length ? S.notas.map(blq).join('') : '<p class="vacio">Sin notas cargadas.</p>'}`;
  };

  P.bu = () => {
    const K = [['voi', 'V.O. al inicio'], ['alt', 'Altas'], ['baj', 'Bajas'], ['tra', 'Transf. / otros'], ['voc', 'V.O. al cierre'], ['ami', 'Amort. ac. al inicio'], ['ame', 'Amort. del ejercicio'], ['amb', 'Bajas amort.'], ['amc', 'Amort. ac. al cierre'], ['vr1', 'Valor residual actual']].concat(S.meta.comp ? [['vr0', 'Valor residual anterior']] : []);
    const ctls = ['vo', 'am', 'vr1'].concat(S.meta.comp ? ['vr0'] : []);
    return `<h2>Anexo de Bienes de Uso</h2>
    <p class="ayuda-corta">Controla cada fila (origen, amortizaciones y valor residual), cada columna y el cruce con el ESP. La amortización del ejercicio se cruza con el anexo de gastos y con el EFE.</p>
    <div class="acciones">${btn('+ rubro', 'addBU')} ${btn('Pegar desde Word', 'pegar', { dest: 'bu' })} <span class="nota">Se cruza con</span> ${sel('bu.esp', opItemsESP())}</div>
    <div style="overflow-x:auto"><table class="t ancho"><tr><th>Rubro</th>${K.map(([, l]) => `<th class="n">${l}</th>`).join('')}<th class="n ctl-et">Ctrl V.O.</th><th class="n ctl-et">Ctrl amort.</th><th class="n ctl-et">Ctrl V.R.</th>${S.meta.comp ? '<th class="n ctl-et">Ctrl V.R. ant.</th>' : ''}<th></th></tr>
    ${S.bu.rows.map((r, i) => `<tr><td>${t(`bu.rows.${i}.label`)}</td>${K.map(([k]) => `<td>${n(`bu.rows.${i}.c.${k}`)}</td>`).join('')}${ctls.map(k => c(`bu.r.${r.id}.${k}`)).join('')}<td>${x('delBU', { i })}</td></tr>`).join('')}
    <tr class="tot"><td>Totales</td>${K.map(([k]) => `<td>${n(`bu.tot.${k}`)}</td>`).join('')}${ctls.map(k => c(`bu.tot.${k}`)).join('')}<td></td></tr>
    <tr><td class="ctl-et">Suma de la columna</td>${K.map(([k]) => c(`bu.col.${k}`)).join('')}<td colspan="5"></td></tr></table></div>
    <h3>Cruces</h3><table class="t" style="max-width:820px"><tr><td>Valor residual actual = rubro del ESP</td>${c('bu.x.esp.0')}</tr>${S.meta.comp ? `<tr><td>Valor residual anterior = rubro del ESP (anterior)</td>${c('bu.x.esp.1')}</tr>` : ''}
    <tr><td>Amortización del ejercicio = línea de amortizaciones del anexo de gastos</td>${c('gas.x.amort')}</tr></table>`;
  };

  P.gas = () => {
    const G = S.gas;
    const nombres = { costo: 'Costo', comer: 'Comercialización', admin: 'Administración', fin: 'Financiación' };
    const gc = ['costo', 'comer', 'admin', 'fin'].filter(k => G.cols[k]);
    const K = ['tot', ...gc].concat(S.meta.comp ? ['ant'] : []);
    const cabK = k => k === 'tot' ? 'Total actual' : k === 'ant' ? 'Total anterior' : nombres[k];
    return `<h2>Anexo de Gastos (art. 64 inc. b, Ley 19.550)</h2>
    <p class="ayuda-corta">Controla que cada gasto se reparta completo entre las columnas, los transportes entre hojas y que el total de cada columna sea igual a la línea del Estado de Resultados marcada con esa columna.</p>
    <div class="acciones">${['costo', 'comer', 'admin', 'fin'].map(k => `<label class="nota"><input type="checkbox" data-b="gas.cols.${k}" ${G.cols[k] ? 'checked' : ''}> ${nombres[k]}</label>`).join(' ')}
      ${btn('+ gasto', 'addGas')} ${btn('+ transporte', 'addGasTr')} ${btn('Pegar desde Word', 'pegar', { dest: 'gas' })}</div>
    <div style="overflow-x:auto"><table class="t ancho"><tr><th>Detalle</th>${K.map(k => `<th class="n">${cabK(k)}</th>`).join('')}<th class="n ctl-et">Ctrl columnas</th><th></th></tr>
    ${G.rows.map((r, i) => `<tr class="${r.t === 'transporte' ? 'sub' : ''}"><td>${t(`gas.rows.${i}.label`)}</td>${K.map(k => `<td>${n(`gas.rows.${i}.v.${k}`)}</td>`).join('')}${c(`gas.h.${r.id}`)}<td>${btn('↑', 'subirGas', { i })} ${x('delGas', { i })}</td></tr>
      ${r.t === 'transporte' ? `<tr><td class="ctl-et">Control del transporte</td>${K.map(k => c(`gas.tr.${r.id}.${k}`)).join('')}<td colspan="2"></td></tr>` : ''}`).join('')}
    <tr class="tot"><td>Total del ejercicio actual</td>${K.map(k => k === 'ant' ? '<td></td>' : `<td>${n(`gas.tot.${k}`)}</td>`).join('')}${c('gas.h.tot')}<td></td></tr>
    <tr><td class="ctl-et">Suma de la columna</td>${K.map(k => c(`gas.col.${k}`)).join('')}<td colspan="2"></td></tr>
    ${S.meta.comp ? `<tr class="tot"><td>Total del ejercicio anterior</td>${K.map(k => k === 'ant' ? `<td>${n('gas.totAnt.tot')}</td>` : k === 'tot' ? '<td></td>' : `<td>${n(`gas.totAnt.${k}`)}</td>`).join('')}${c('gas.h.ant')}<td></td></tr>` : ''}
    </table></div>
    <h3>Cruces con el Estado de Resultados</h3><table class="t" style="max-width:820px">
    ${gc.map(k => `<tr><td>Total ${nombres[k].toLowerCase()} = ER</td>${cy(`gas.x.${k}`)}</tr>`).join('')}</table>`;
  };

  P.inf = () => {
    const ops = Object.entries({ ta: 'Total del activo', tp: 'Total del pasivo', pn: 'Patrimonio neto', ac: 'Activo corriente', anc: 'Activo no corriente', pc: 'Pasivo corriente', pnc: 'Pasivo no corriente', pos: 'Resultados positivos (ER)', neg: 'Resultados negativos (ER)', res: 'Resultado del ejercicio', suma: 'Suma de líneas de notas' });
    const lineas = S.notas.flatMap(nt => nt.lines.filter(l => l.t !== 'transporte').map(l => [l.id, `${nt.titulo} · ${l.label}`]));
    return `<h2>Cifras del informe del auditor</h2>
    <p class="ayuda-corta">Tipeá las cifras que figuran en el informe (por ejemplo, las que pide la resolución del Consejo Profesional) y elegí con qué se cruzan. Para datos como la deuda con la seguridad social, elegí "Suma de líneas de notas" y marcá las líneas que la forman.</p>
    <div class="acciones">${btn('+ cifra', 'addInf')}</div>
    <table class="t"><tr><th>Concepto en el informe</th><th>Se cruza con</th>${colsY()}${ctlY()}<th></th></tr>
    ${S.inf.rows.map((r, i) => `<tr><td>${t(`inf.rows.${i}.label`)}</td><td>${sel(`inf.rows.${i}.obj`, ops)}
      ${r.obj === 'suma' ? `<div><select multiple size="5" class="s" style="max-width:420px" data-multi="inf.rows.${i}.refs">${lineas.map(([id, l]) => `<option value="${id}" ${(r.refs || []).includes(id) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><div class="nota">Ctrl/Cmd + clic para elegir varias.</div></div>` : ''}</td>
      ${Y().map(y => `<td>${n(`inf.rows.${i}.v.${y}`)}</td>`).join('')}${cy(`inf.${r.id}`)}<td>${x('delInf', { i })}</td></tr>`).join('')}</table>
    <p class="nota">Resultados positivos y negativos se calculan sumando las líneas del ER (no los subtotales) según su signo.</p>`;
  };

  P.controles = () => `<h2>Controles</h2>
    <div class="acciones no-imp">${[['mal', 'Con diferencia'], ['av', 'Avisos'], ['acl', 'Aclarados'], ['todos', 'Todos']].map(([k, l]) => `<button class="${filtroCtl === k ? 'p' : 'sec'}" data-a="filtro" data-args='{"f":"${k}"}'>${l}</button>`).join('')}</div>
    <div id="lista-ctl"></div>`;

  P.comparar = () => `<h2>Cruce con el referencing del ejercicio anterior</h2>
    <p class="ayuda-corta">La columna comparativa de este año tiene que coincidir con las cifras del año pasado. Abrí el archivo .json del referencing anterior. Si los estados están reexpresados en moneda de cierre, indicá el coeficiente de reexpresión: cada cifra del año pasado se multiplica por él antes de comparar.</p>
    <div class="form" style="max-width:820px">
      <label>Referencing del ejercicio anterior (.json)<input type="file" id="abrirPrevio" accept=".json,application/json"></label>
      <label>Coeficiente de reexpresión<input id="coef" value="${esc(coefTxt0)}" inputmode="decimal"></label>
      <label>Tolerancia por línea (en pesos)<input id="tol" value="${esc(tolTxt0)}" inputmode="decimal"></label>
    </div>
    <div class="acciones">${btn('Comparar', 'comparar', {}, 'p')}</div>
    <div id="res-comp">${previo ? '' : '<p class="vacio">Todavía no abriste el referencing anterior.</p>'}</div>`;

  // ---------- render general ----------
  function renderTodo() {
    const act = document.activeElement;
    const foco = act && act.dataset ? act.dataset.b : null;
    const selIni = act && act.selectionStart != null ? [act.selectionStart, act.selectionEnd] : null;
    for (const k of Object.keys(P)) { const el = $('#p-' + k); if (el) el.innerHTML = P[k](); }
    $('.empresa').textContent = [S.meta.empresa, S.meta.fecha && new Date(S.meta.fecha + 'T12:00').toLocaleDateString('es-AR')].filter(Boolean).join(' · ');
    recalcular();
    if (previo) comparar();
    if (foco) { const el = $(`[data-b="${CSS.escape(foco)}"]`); if (el) { el.focus(); if (selIni && el.setSelectionRange) try { el.setSelectionRange(...selIni); } catch (e) {} } }
  }

  function guardarAuto() { almacen.escribir(CLAVE, S); }

  let tRecalc = null;
  function recalcularPronto() { clearTimeout(tRecalc); tRecalc = setTimeout(() => { recalcular(); guardarAuto(); }, 120); }

  function recalcular() {
    R = Calculo.calcular(S);
    const fmt = R.fmt;
    for (const td of $$('td[data-c]')) {
      const k = R.ctl.get(td.dataset.c);
      td.classList.remove('ok', 'mal', 'acl', 'na');
      if (!k) { td.textContent = ''; td.classList.add('na'); td.title = ''; continue; }
      td.textContent = k.diff === 0n ? '0' : fmt(k.diff);
      td.classList.add(k.diff === 0n ? 'ok' : k.acl ? 'acl' : 'mal');
      td.title = k.desc + (k.acl ? `\nAclarado: ${k.acl}` : k.diff !== 0n ? '\nClic para aclarar la diferencia' : '');
    }
    const malas = new Map(R.entradas.map(e => [e.path, e]));
    for (const inp of $$('input.n[data-b]')) {
      const e = malas.get(inp.dataset.b);
      inp.classList.toggle('err', !!e && /no es un importe/.test(e.txt));
      inp.classList.toggle('xdec', !!e && /decimales/.test(e.txt));
      inp.title = e ? e.txt : '';
    }
    for (const d of $$('[data-det]')) { const det = R.detalle[d.dataset.det]; d.textContent = det ? 'Variación de: ' + det.join(', ') : ''; }
    const info = $('[data-info="er"]');
    if (info) info.textContent = `Resultados positivos: ${fmt(R.positivos(0))} · negativos: ${fmt(R.negativos(0))} · resultado: ${fmt(R.resultado(0))}`;
    // chips
    $('#chips').innerHTML = `<button class="chip ${R.mal ? 'mal' : 'ok'}" data-a="irCtl" data-args='{"f":"mal"}'>${R.mal ? R.mal + ' con diferencia' : 'Sin diferencias'}</button>
      <button class="chip ${R.avAbiertos ? 'aviso' : 'ok'}" data-a="irCtl" data-args='{"f":"av"}'>${R.avAbiertos} aviso${R.avAbiertos === 1 ? '' : 's'}</button>
      ${R.acl ? `<button class="chip acl" data-a="irCtl" data-args='{"f":"acl"}'>${R.acl} aclarado${R.acl === 1 ? '' : 's'}</button>` : ''}<span class="chip">${R.ctl.size} controles</span>`;
    // contadores por pestaña
    const porTab = {};
    for (const k of R.ctl.values()) if (k.diff !== 0n && !k.acl) porTab[k.tab] = (porTab[k.tab] || [0, 0]), porTab[k.tab][0]++;
    for (const a of [...R.av.filter(a => !a.acl), ...R.entradas]) (porTab[a.tab] = porTab[a.tab] || [0, 0])[1]++;
    for (const b of $$('nav.pestanas button')) {
      const p = porTab[b.dataset.tab];
      const sp = b.querySelector('.pt'); if (sp) sp.remove();
      if (p && (p[0] || p[1])) b.insertAdjacentHTML('beforeend', `<span class="pt ${p[0] ? '' : 'av'}">${p[0] || p[1]}</span>`);
    }
    listaControles();
  }

  const TABN = { datos: 'Datos', esp: 'ESP', er: 'ER', eepn: 'EEPN', efe: 'EFE', notas: 'Notas', bu: 'Bienes de uso', gas: 'Gastos', inf: 'Informe' };
  function listaControles() {
    const cont = $('#lista-ctl'); if (!cont) return;
    const fmt = R.fmt;
    const ctls = [...R.ctl.values()].filter(k => filtroCtl === 'todos' || (filtroCtl === 'mal' && k.diff !== 0n && !k.acl) || (filtroCtl === 'acl' && k.acl));
    const avs = [...R.entradas.map(e => ({ id: '', tab: e.tab, sec: 'Tipeo', txt: e.txt, path: e.path })), ...R.av];
    let h = '';
    if (filtroCtl === 'av' || filtroCtl === 'todos') {
      h += `<h3>Avisos para revisar</h3>` + (avs.length ? `<ul class="av-lista">${avs.map(a => `<li class="${a.acl ? 'acl' : ''}"><b>${esc(a.sec)}</b><span class="txt">${esc(a.txt)}${a.acl ? `<br><i>Aclarado: ${esc(a.acl)}</i>` : ''}</span>
        <button class="mini" data-a="ir" data-args='${esc(JSON.stringify({ tab: a.tab, path: a.path || '' }))}'>Ir</button>${a.id ? `<button class="mini" data-a="aclarar" data-args='${esc(JSON.stringify({ id: a.id }))}'>${a.acl ? 'Editar' : 'Aclarar'}</button>` : ''}</li>`).join('')}</ul>` : '<p class="vacio">No hay avisos.</p>');
    }
    if (filtroCtl !== 'av') {
      h += `<h3>${filtroCtl === 'mal' ? 'Controles con diferencia' : filtroCtl === 'acl' ? 'Diferencias aclaradas' : 'Todos los controles'}</h3>`;
      h += ctls.length ? `<table class="t"><tr><th>Pestaña</th><th>Sección</th><th>Control</th><th>Ejercicio</th><th class="n">Diferencia</th><th>Aclaración</th><th></th></tr>${ctls.map(k => `<tr><td>${TABN[k.tab] || k.tab}</td><td>${esc(k.sec)}</td><td>${esc(k.desc)}</td><td>${k.y ? 'Anterior' : 'Actual'}</td>
        <td class="c ${k.diff === 0n ? 'ok' : k.acl ? 'acl' : 'mal'}">${k.diff === 0n ? '0' : fmt(k.diff)}</td><td class="nota">${esc(k.acl)}</td>
        <td>${btn('Ir', 'ir', { tab: k.tab, id: k.id })} ${k.diff !== 0n ? btn(k.acl ? 'Editar' : 'Aclarar', 'aclarar', { id: k.id }) : ''}</td></tr>`).join('')}</table>`
        : `<p class="vacio">${filtroCtl === 'mal' ? 'No hay diferencias: todos los controles dan cero.' : 'Nada para mostrar.'}</p>`;
    }
    cont.innerHTML = h;
  }

  function ir(tab, id, path) {
    mostrar(tab);
    let el = id ? $(`td[data-c="${CSS.escape(id)}"]`) : path ? $(`[data-b="${CSS.escape(path)}"]`) : null;
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('resaltar'); void el.offsetWidth; el.classList.add('resaltar'); if (path) el.focus(); }
  }
  function mostrar(tab) {
    pestana = tab;
    for (const s of $$('section.panel')) s.classList.toggle('vis', s.id === 'p-' + tab);
    for (const b of $$('nav.pestanas button')) b.classList.toggle('act', b.dataset.tab === tab);
    try { history.replaceState(null, '', '#' + tab); } catch (e) {}
  }

  function aclarar(id) {
    const actual = S.acl[id] || '';
    const txt = prompt('Explicá por qué esta diferencia es correcta (queda registrado en el referencing). Dejalo vacío para quitar la aclaración.', actual);
    if (txt === null) return;
    if (txt.trim()) S.acl[id] = txt.trim(); else delete S.acl[id];
    guardarAuto(); recalcular();
  }

  // ---------- pegar desde Word ----------
  let destinoPegar = null;
  function abrirPegar(args) {
    destinoPegar = args;
    const d = $('#dlg-pegar');
    $('#txt-pegar').value = '';
    const ej = { esp: 'Caja y Bancos (Notas 2.1 y 3.1)   225.710.191,64   143.908.254,57', er: 'Costo de Bs. y Serv. Vendidos (Anexo II)   (8.695.103.257,48)   (3.047.777.547,76)', nota: 'Caja   155.201.379,88   64.218.074,83', efe: 'Aumento en Deudas Fiscales   1.304.567.351,66   325.894.221,63', bu: 'Rodados  349.288.501,97  145.251.788,97  -.-  494.540.290,94  204.575.672,25  65.228.565,22  -.-  269.804.237,47  224.736.053,47  144.712.829,72', gas: 'Honorarios   33.484.710,54   16.742.355,27   16.742.355,27   -.-   91.119.615,14' };
    $('#ej-pegar').textContent = ej[args.dest] || '';
    d.showModal();
    setTimeout(() => $('#txt-pegar').focus(), 50);
  }
  function aplicarPegar() {
    const a = destinoPegar; if (!a) return;
    const dec = +S.meta.dec;
    const lineas = $('#txt-pegar').value.split(/\r?\n/).map(l => Num.linea(l, dec)).filter(l => l.importes.length || l.etiqueta);
    const yy = S.meta.comp ? 2 : 1;
    const vv = imps => [imps[0] || '', S.meta.comp ? (imps[1] || '') : ''];
    const esTotal = l => !l.etiqueta || /^(total|subtotal)\b/i.test(l.etiqueta);
    const reemplazar = $('#modo-pegar').value === 'reemplazar';
    const conImp = lineas.filter(l => l.importes.length);
    if (a.dest === 'esp') {
      const b = S.esp.b[a.k], act = a.k === 'ac' || a.k === 'anc';
      const items = [];
      for (const l of conImp) { if (esTotal(l)) b.tot = vv(l.importes); else { const it = Modelo.item(l.etiqueta, act); it.v = vv(l.importes); items.push(it); } }
      b.items = reemplazar ? items : b.items.concat(items);
    } else if (a.dest === 'er') {
      const rows = conImp.map(l => ({ id: Modelo.uid(), label: l.etiqueta, v: vv(l.importes),
        t: /ganancia bruta|resultado bruto|resultado (antes|neto|del ejercicio|ordinario)|(ganancia|p[eé]rdida).*(del ejercicio|ordinaria)/i.test(l.etiqueta) ? 'subtotal' : 'linea',
        anexo: /^costo/i.test(l.etiqueta) ? 'costo' : /comercializ/i.test(l.etiqueta) ? 'comer' : /administraci/i.test(l.etiqueta) ? 'admin' : '' }));
      S.er.rows = reemplazar ? rows : S.er.rows.concat(rows);
    } else if (a.dest === 'nota') {
      const nt = S.notas[a.ni]; const ls = [];
      for (const l of conImp) {
        if (esTotal(l)) nt.tot = vv(l.importes);
        else ls.push({ id: Modelo.uid(), label: l.etiqueta, t: /^transporte/i.test(l.etiqueta) ? 'transporte' : 'item', v: vv(l.importes), nat: '', efe: '' });
      }
      nt.lines = reemplazar ? ls : nt.lines.concat(ls);
    } else if (a.dest === 'efe') {
      const sc = S.efe.s[a.s]; const rs = [];
      for (const l of conImp) { if (esTotal(l) || /^flujo neto|^(las )?actividades/i.test(l.etiqueta)) sc.sub = vv(l.importes); else rs.push({ id: Modelo.uid(), label: l.etiqueta, v: vv(l.importes), origen: '' }); }
      sc.rows = reemplazar ? rs : sc.rows.concat(rs);
    } else if (a.dest === 'bu') {
      const rows = [];
      for (const l of conImp) {
        const m = l.importes; let K;
        if (m.length >= 11) K = ['voi', 'alt', 'baj', 'tra', 'voc', 'ami', 'ame', 'amb', 'amc', 'vr1', 'vr0'];
        else if (m.length === 10) K = S.meta.comp ? ['voi', 'alt', 'baj', 'voc', 'ami', 'ame', 'amb', 'amc', 'vr1', 'vr0'] : ['voi', 'alt', 'baj', 'tra', 'voc', 'ami', 'ame', 'amb', 'amc', 'vr1'];
        else K = ['voi', 'alt', 'baj', 'voc', 'ami', 'ame', 'amb', 'amc', 'vr1', 'vr0'].slice(0, m.length);
        const cc = Object.fromEntries(K.map((k, i) => [k, m[i] || '']));
        if (/^totales?\b/i.test(l.etiqueta) || !l.etiqueta) S.bu.tot = cc; else rows.push({ id: Modelo.uid(), label: l.etiqueta, c: cc });
      }
      S.bu.rows = reemplazar ? rows : S.bu.rows.concat(rows);
    } else if (a.dest === 'gas') {
      const gc = ['costo', 'comer', 'admin', 'fin'].filter(k => S.gas.cols[k]);
      const rows = []; let vistoTotal = false;
      for (const l of conImp) {
        const m = l.importes;
        if (/^total/i.test(l.etiqueta)) {
          if (!vistoTotal) { S.gas.tot = Object.fromEntries(['tot', ...gc].map((k, i) => [k, m[i] || ''])); vistoTotal = true; }
          else S.gas.totAnt = Object.fromEntries([...gc, 'tot'].map((k, i) => [k, m[i] || '']));
          continue;
        }
        const K = ['tot', ...gc, 'ant'];
        rows.push({ id: Modelo.uid(), label: l.etiqueta, t: /^transporte/i.test(l.etiqueta) ? 'transporte' : 'item', v: Object.fromEntries(K.map((k, i) => [k, m[i] || ''])) });
      }
      S.gas.rows = reemplazar ? rows : S.gas.rows.concat(rows);
    }
    $('#dlg-pegar').close();
    guardarAuto(); renderTodo();
    const sinImp = lineas.length - conImp.length;
    if (sinImp) setTimeout(() => alert(`Se ignoraron ${sinImp} línea(s) sin importes (títulos o textos).`), 30);
  }

  // ---------- comparación con el año anterior ----------
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function claves(X) {
    const out = {};
    const add = (k, nom, act, ant) => { if (!out[k]) out[k] = { nom, act, ant }; };
    for (const b of ['ac', 'anc', 'pc', 'pnc']) { X.esp.b[b].items.forEach(it => add(`esp|${b}|${norm(it.label)}`, `ESP · ${NB[b]} · ${it.label}`, it.v[0], it.v[1])); add(`esp|${b}|total`, `ESP · Total ${NB[b]}`, X.esp.b[b].tot[0], X.esp.b[b].tot[1]); }
    for (const k of ['ta', 'tp', 'pn', 'tppn']) add(`esp|${k}`, `ESP · ${{ ta: 'Total activo', tp: 'Total pasivo', pn: 'Patrimonio neto', tppn: 'Total pasivo y PN' }[k]}`, X.esp[k][0], X.esp[k][1]);
    X.er.rows.forEach(r => add(`er|${norm(r.label)}`, `ER · ${r.label}`, r.v[0], r.v[1]));
    X.notas.forEach(nt => { nt.lines.filter(l => l.t !== 'transporte').forEach(l => add(`nota|${norm(nt.titulo)}|${norm(l.label)}`, `${nt.titulo} · ${l.label}`, l.v[0], l.v[1])); add(`nota|${norm(nt.titulo)}|total`, `${nt.titulo} · Total`, nt.tot[0], nt.tot[1]); });
    X.bu.rows.forEach(r => { add(`bu|${norm(r.label)}|vo`, `Bienes de uso · ${r.label} · V.O.`, r.c.voc, r.c.voi); add(`bu|${norm(r.label)}|am`, `Bienes de uso · ${r.label} · amortización acumulada`, r.c.amc, r.c.ami); add(`bu|${norm(r.label)}|vr`, `Bienes de uso · ${r.label} · valor residual`, r.c.vr1, r.c.vr0); });
    X.gas.rows.filter(r => r.t !== 'transporte').forEach(r => add(`gas|${norm(r.label)}`, `Gastos · ${r.label}`, r.v.tot, r.v.ant));
    const cie = X.eepn.filas.find(f => f.t === 'cie'); if (cie) add('eepn|pn', 'EEPN · PN al cierre', cie.tact, cie.tant);
    add('efe|cie', 'EFE · efectivo al cierre', X.efe.va.cie[0], X.efe.va.cie[1]);
    for (const s of ['oper', 'inv', 'fin']) X.efe.s[s].rows.forEach(r => add(`efe|${norm(r.label)}`, `EFE · ${r.label}`, r.v[0], r.v[1]));
    return out;
  }
  function comparar() {
    const cont = $('#res-comp');
    if (!previo) { cont.innerHTML = '<p class="vacio">Primero abrí el archivo del referencing anterior.</p>'; return; }
    if (!S.meta.comp) { cont.innerHTML = '<p class="vacio">Este referencing no tiene columna comparativa.</p>'; return; }
    const dec = +S.meta.dec, esc10 = 10n ** BigInt(dec);
    coefTxt0 = $('#coef').value; tolTxt0 = $('#tol').value;
    const coefTxt = (coefTxt0 || '1').trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(coefTxt)) { cont.innerHTML = '<p class="vacio">El coeficiente no es válido. Usá, por ejemplo, 1,2345.</p>'; return; }
    const [ce, cf = ''] = coefTxt.split('.');
    const coefNum = BigInt(ce + cf), coefDen = 10n ** BigInt(cf.length);
    const tol = Num.parse($('#tol').value || '0', dec).c;
    const decPrev = +previo.meta.dec;
    const Kc = claves(S), Kp = claves(previo);
    const filas = [];
    let ok = 0;
    for (const [k, cur] of Object.entries(Kc)) {
      const pr = Kp[k]; if (!pr) continue;
      const a = Num.parse(cur.ant, dec).c;
      let b = Num.parse(pr.act, decPrev).c;
      if (decPrev !== dec) b = decPrev > dec ? b / 10n ** BigInt(decPrev - dec) : b * 10n ** BigInt(dec - decPrev);
      // reexpresión con redondeo a la unidad mínima
      const num = b * coefNum, q = num / coefDen, r = num % coefDen;
      const bAj = (r * 2n >= coefDen ? q + 1n : r * 2n <= -coefDen ? q - 1n : q);
      const dif = a - bAj;
      if ((dif < 0n ? -dif : dif) <= tol) { ok++; continue; }
      filas.push({ nom: cur.nom, a, b, bAj, dif, coefImpl: b !== 0n ? (Number(a) / Number(b)) : null });
    }
    const faltan = Object.keys(Kp).filter(k => !Kc[k] && Num.parse(Kp[k].act, decPrev).c !== 0n).map(k => Kp[k].nom);
    const fmt = v => Num.fmt(v, dec);
    cont.innerHTML = `<p><b>${ok}</b> cifras coinciden${filas.length ? `, <b style="color:var(--mal)">${filas.length}</b> no coinciden` : ''}.</p>
      ${filas.length ? `<table class="t"><tr><th>Cifra</th><th class="n">Comparativo de este año</th><th class="n">Año anterior</th><th class="n">Año anterior × coef.</th><th class="n">Diferencia</th><th class="n">Coef. implícito</th></tr>
      ${filas.map(f => `<tr><td>${esc(f.nom)}</td><td class="n">${fmt(f.a)}</td><td class="n">${fmt(f.b)}</td><td class="n">${fmt(f.bAj)}</td><td class="c mal">${fmt(f.dif)}</td><td class="n">${f.coefImpl ? f.coefImpl.toFixed(6).replace('.', ',') : '—'}</td></tr>`).join('')}</table>
      <p class="nota">Si casi todas las cifras tienen el mismo coeficiente implícito, ese es el coeficiente de reexpresión: cargalo arriba y volvé a comparar. Las que quedan con diferencia son reclasificaciones o errores.</p>` : ''}
      ${faltan.length ? `<h3>Del año anterior, sin equivalente este año (por nombre)</h3><ul class="nota">${faltan.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`;
  }

  // ---------- vínculos automáticos (por parecido de nombres) ----------
  const VACIAS = new Set(['notas', 'nota', 'anexo', 'moneda', 'aumento', 'disminucion', 'variacion', 'actividades', 'ejercicio', 'para', 'con', 'del', 'las', 'los', 'por', 'otros', 'otras', 'cuentas', 'deudas', 'creditos', 'neto', 'efectivo']);
  const palabras = s => norm(s).split(' ').filter(w => w.length > 2 && !/^\d+$/.test(w));
  function parecido(a, b) {
    const A = palabras(a), Bs = new Set(palabras(b));
    const claveA = A.filter(w => !VACIAS.has(w));
    if (!claveA.length) return 0;
    const comunes = claveA.filter(w => Bs.has(w)).length;
    const extra = A.filter(w => VACIAS.has(w) && Bs.has(w)).length * 0.1;
    return comunes / claveA.length + extra;
  }
  function autoVincular() {
    let hechos = 0;
    const filas = []; for (const s of ['oper', 'inv', 'fin', 'rft']) S.efe.s[s].rows.forEach(r => filas.push({ r, s }));
    for (const k of ['ac', 'anc', 'pc', 'pnc']) for (const it of S.esp.b[k].items) {
      if (it.efe || it.nat === 'efectivo' || it.nat === 'bienes' || it.v.every(v => !String(v || '').trim())) continue;
      let mejor = null, pm = 0;
      for (const f of filas) { if (f.r.origen) continue; const p = parecido(it.label, f.r.label); if (p > pm) { pm = p; mejor = f; } }
      if (mejor && pm >= 0.6) { it.efe = mejor.r.id; hechos++; }
    }
    const erRes = S.er.rows.find(r => r.t === 'subtotal' && /antes/i.test(r.label));
    const erImp = S.er.rows.find(r => r.t !== 'subtotal' && /impuesto a las ganancias/i.test(r.label));
    const erFin = [...S.er.rows].reverse().find(r => r.t === 'subtotal');
    for (const { r } of filas) {
      if (r.origen) continue;
      const l = norm(r.label);
      const asignado = Object.values(S.esp.b).some(b => b.items.some(i => i.efe === r.id));
      if (asignado) continue;
      if (/amortiz|depreci/.test(l)) r.origen = 'bu:ame';
      else if (/(adquisicion|compra|altas).*bienes de uso/.test(l)) r.origen = 'bu:alt';
      else if (/baja.*amortiz/.test(l)) r.origen = 'bu:amb';
      else if (/(baja|venta).*bienes de uso/.test(l)) r.origen = 'bu:baj';
      else if (/impuesto a las ganancias/.test(l) && erImp) r.origen = 'er:' + erImp.id;
      else if (/resultado|ganancia|perdida/.test(l)) { const e = /antes|ordinari/.test(l) && erRes ? erRes : erFin; if (e) r.origen = 'er:' + e.id; }
      else { const f = S.eepn.filas.filter(f => f.t === 'mov').map(f => [f, parecido(f.label, r.label)]).sort((a, b) => b[1] - a[1])[0]; if (f && f[1] >= 0.5) r.origen = 'eepn:' + f[0].id; }
      if (r.origen) hechos++;
    }
    for (const nt of S.notas) {
      if (nt.link) continue;
      let mejor = null, pm = 0;
      for (const k of ['ac', 'anc', 'pc', 'pnc']) for (const it of S.esp.b[k].items) { const p = parecido(it.label, nt.titulo) + (norm(nt.titulo).includes('no corriente') === (k === 'anc' || k === 'pnc') ? 0.05 : 0); if (p > pm) { pm = p; mejor = it; } }
      if (mejor && pm >= 0.6) { nt.link = 'esp:' + mejor.id; hechos++; }
    }
    setTimeout(() => alert(hechos ? `Se hicieron ${hechos} vínculos. Revisalos: son una sugerencia por el parecido de los nombres.` : 'No se encontraron vínculos para sugerir.'), 30);
  }

  // ---------- acciones ----------
  const A = {
    addItem: ({ k }) => S.esp.b[k].items.push(Modelo.item('', k === 'ac' || k === 'anc')),
    delItem: ({ k, i }) => S.esp.b[k].items.splice(i, 1),
    addER: () => S.er.rows.push({ id: Modelo.uid(), label: '', t: 'linea', v: Modelo.V2(), anexo: '' }),
    delER: ({ i }) => S.er.rows.splice(i, 1),
    subirER: ({ i }) => { if (i > 0) [S.er.rows[i - 1], S.er.rows[i]] = [S.er.rows[i], S.er.rows[i - 1]]; },
    addCol: () => S.eepn.cols.push({ id: Modelo.uid(), label: 'Nueva columna', g: 'res' }),
    delCol: ({ j }) => { if (confirm('¿Quitar esta columna del EEPN?')) S.eepn.cols.splice(j, 1); },
    addFila: () => { const i = S.eepn.filas.findIndex(f => f.t === 'res'); S.eepn.filas.splice(i < 0 ? S.eepn.filas.length : i, 0, { id: Modelo.uid(), label: 'Nuevo movimiento', t: 'mov', v: {}, tap: '', tact: '', tant: '' }); },
    delFila: ({ i }) => S.eepn.filas.splice(i, 1),
    subirFila: ({ i }) => { if (i > 0) [S.eepn.filas[i - 1], S.eepn.filas[i]] = [S.eepn.filas[i], S.eepn.filas[i - 1]]; },
    addEFE: ({ s }) => S.efe.s[s].rows.push({ id: Modelo.uid(), label: '', v: Modelo.V2(), origen: '' }),
    delEFE: ({ s, i }) => S.efe.s[s].rows.splice(i, 1),
    subirEFE: ({ s, i }) => { const r = S.efe.s[s].rows; if (i > 0) [r[i - 1], r[i]] = [r[i], r[i - 1]]; },
    addNota: () => S.notas.push({ id: Modelo.uid(), titulo: `Nota ${S.notas.length + 1}`, link: '', lines: [], tot: Modelo.V2() }),
    notasDesdeESP: () => {
      const ya = new Set(S.notas.map(n => n.link));
      for (const k of ['ac', 'anc', 'pc', 'pnc']) for (const it of S.esp.b[k].items) if (!ya.has('esp:' + it.id) && it.nat !== 'bienes')
        S.notas.push({ id: Modelo.uid(), titulo: it.label + (k === 'anc' || k === 'pnc' ? ' (no corriente)' : ''), link: 'esp:' + it.id, lines: [], tot: Modelo.V2() });
    },
    delNota: ({ ni }) => { if (confirm('¿Quitar esta nota?')) S.notas.splice(ni, 1); },
    subirNota: ({ ni }) => { if (ni > 0) [S.notas[ni - 1], S.notas[ni]] = [S.notas[ni], S.notas[ni - 1]]; },
    addLinea: ({ ni }) => S.notas[ni].lines.push({ id: Modelo.uid(), label: '', t: 'item', v: Modelo.V2(), nat: '', efe: '' }),
    addTransp: ({ ni }) => S.notas[ni].lines.push({ id: Modelo.uid(), label: 'Transporte', t: 'transporte', v: Modelo.V2(), nat: '', efe: '' }),
    delLinea: ({ ni, li }) => S.notas[ni].lines.splice(li, 1),
    subirLinea: ({ ni, li }) => { const l = S.notas[ni].lines; if (li > 0) [l[li - 1], l[li]] = [l[li], l[li - 1]]; },
    addBU: () => S.bu.rows.push({ id: Modelo.uid(), label: '', c: {} }),
    delBU: ({ i }) => S.bu.rows.splice(i, 1),
    addGas: () => S.gas.rows.push({ id: Modelo.uid(), label: '', t: 'item', v: {} }),
    addGasTr: () => S.gas.rows.push({ id: Modelo.uid(), label: 'Transporte', t: 'transporte', v: {} }),
    delGas: ({ i }) => S.gas.rows.splice(i, 1),
    subirGas: ({ i }) => { const r = S.gas.rows; if (i > 0) [r[i - 1], r[i]] = [r[i], r[i - 1]]; },
    addInf: () => S.inf.rows.push({ id: Modelo.uid(), label: '', obj: 'suma', v: Modelo.V2(), refs: [] }),
    delInf: ({ i }) => S.inf.rows.splice(i, 1),
    pegar: a => { abrirPegar(a); return 'nada'; },
    filtro: ({ f }) => { filtroCtl = f; $('#p-controles').innerHTML = P.controles(); listaControles(); return 'nada'; },
    irCtl: ({ f }) => { filtroCtl = f; $('#p-controles').innerHTML = P.controles(); listaControles(); mostrar('controles'); return 'nada'; },
    ir: ({ tab, id, path }) => { ir(tab, id, path); return 'nada'; },
    aclarar: ({ id }) => { aclarar(id); return 'nada'; },
    guardarLocal: () => {
      const k = `${S.meta.empresa || 'Sin nombre'} · ${S.meta.fecha || 'sin fecha'}`;
      const l = almacen.leer(CLAVE_LISTA) || {}; l[k] = { cuando: Date.now(), S };
      if (!almacen.escribir(CLAVE_LISTA, l)) alert('No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento. Usá "Guardar archivo".');
    },
    abrirLocal: ({ k }) => { const l = almacen.leer(CLAVE_LISTA) || {}; if (l[k]) S = Modelo.normalizar(l[k].S); },
    borrarLocal: ({ k }) => { if (!confirm(`¿Borrar "${k}" de este navegador?`)) return 'nada'; const l = almacen.leer(CLAVE_LISTA) || {}; delete l[k]; almacen.escribir(CLAVE_LISTA, l); },
    exportar: () => {
      const nombre = `Referencing ${S.meta.empresa || 'sin nombre'} ${S.meta.fecha || ''}`.replace(/[^\p{L}\p{N} ._-]+/gu, '').trim() + '.json';
      descargar(nombre, JSON.stringify(S, null, 1), 'application/json'); return 'nada';
    },
    nuevo: () => { if (!confirm('¿Empezar un referencing en blanco? Lo actual se pierde si no lo guardaste.')) return 'nada'; S = Modelo.nuevo(); },
    ejemplo: () => { if (!confirm('¿Cargar el balance de demostración? Lo actual se pierde si no lo guardaste.')) return 'nada'; S = ejemploDemo(); },
    imprimir: () => { window.print(); return 'nada'; },
    csv: () => {
      const f = R.fmt, q = s => `"${String(s).replace(/"/g, '""')}"`;
      const lin = [['Pestaña', 'Sección', 'Control', 'Ejercicio', 'Diferencia', 'Estado', 'Aclaración'].map(q).join(';')];
      for (const k of R.ctl.values()) lin.push([TABN[k.tab] || k.tab, k.sec, k.desc, k.y ? 'Anterior' : 'Actual', k.diff === 0n ? '0' : f(k.diff), k.diff === 0n ? 'OK' : k.acl ? 'Aclarado' : 'Diferencia', k.acl].map(q).join(';'));
      for (const a of [...R.entradas, ...R.av]) lin.push([TABN[a.tab] || a.tab, a.sec || 'Tipeo', a.txt, '', '', a.acl ? 'Aviso aclarado' : 'Aviso', a.acl || ''].map(q).join(';'));
      descargar(`Controles ${S.meta.empresa || ''} ${S.meta.fecha || ''}.csv`.trim(), '\ufeff' + lin.join('\r\n'), 'text/csv'); return 'nada';
    },
    comparar: () => { comparar(); return 'nada'; },
    autoVincular: () => autoVincular()
  };
  function descargar(nombre, texto, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
    a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- eventos ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) {
      e.preventDefault();
      const fn = A[b.dataset.a]; if (!fn) return;
      const r = fn(JSON.parse(b.dataset.args || '{}'));
      if (r !== 'nada') { guardarAuto(); renderTodo(); }
      return;
    }
    const td = e.target.closest('td.c[data-c]');
    if (td && R) { const k = R.ctl.get(td.dataset.c); if (k && k.diff !== 0n) aclarar(k.id); return; }
    const tab = e.target.closest('nav.pestanas button');
    if (tab) mostrar(tab.dataset.tab);
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset || !el.dataset.b) return;
    if (el.type === 'checkbox') return;
    if (el.tagName === 'SELECT') return;
    poner(el.dataset.b, el.value);
    if (el.classList.contains('n')) recalcularPronto(); else guardarAuto();
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'abrir') return leerArchivo(el.files[0], X => { S = Modelo.normalizar(X); guardarAuto(); renderTodo(); });
    if (el.id === 'abrirPrevio') return leerArchivo(el.files[0], X => { previo = Modelo.normalizar(X); comparar(); });
    if (el.dataset.multi) { poner(el.dataset.multi, [...el.selectedOptions].map(o => o.value)); guardarAuto(); recalcular(); return; }
    if (!el.dataset.b) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.b === 'meta.comp') v = v === '1';
    if (el.dataset.b === 'meta.dec') v = +v;
    if (el.classList.contains('n')) {
      const r = Num.parse(el.value, +S.meta.dec);
      if (r.ok && !r.vacio && !r.extra) { v = Num.fmt(r.c, +S.meta.dec); el.value = v; }
      poner(el.dataset.b, v); recalcular(); guardarAuto(); return;
    }
    poner(el.dataset.b, v);
    guardarAuto();
    // cambiar un nombre o un vínculo cambia las listas desplegables: se vuelve a dibujar todo
    setTimeout(renderTodo, 0);
  });
  // pegar varias celdas de Excel/Word en una celda numérica: reparte hacia abajo
  document.addEventListener('paste', e => {
    const el = e.target;
    if (!el.classList || !el.classList.contains('n')) return;
    const txt = (e.clipboardData || window.clipboardData).getData('text');
    if (!/[\n\t]/.test(txt.trim())) return;
    e.preventDefault();
    const filas = txt.replace(/\r/g, '').split('\n').filter(f => f.trim() !== '');
    const todos = $$('input.n[data-b]', el.closest('section'));
    const col = el.closest('td').cellIndex;
    let tr = el.closest('tr');
    for (const f of filas) {
      if (!tr) break;
      const celdas = f.split('\t');
      let td = tr.cells[col];
      for (const v of celdas) { const inp = td && td.querySelector('input.n'); if (inp) { inp.value = v.trim(); poner(inp.dataset.b, inp.value); } td = td && td.nextElementSibling; }
      do { tr = tr.nextElementSibling; } while (tr && !(tr.cells[col] && tr.cells[col].querySelector('input.n')));
    }
    void todos; recalcular(); guardarAuto();
  });
  function leerArchivo(f, ok) {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const X = JSON.parse(r.result); if (!X.esp || !X.meta) throw new Error(); ok(X); } catch (e) { alert('El archivo no es un referencing válido.'); } };
    r.readAsText(f);
  }
  $('#btn-pegar-ok').addEventListener('click', aplicarPegar);
  $('#btn-pegar-no').addEventListener('click', () => $('#dlg-pegar').close());

  renderTodo();
  const h = (location.hash || '').slice(1);
  mostrar($('#p-' + h) ? h : 'datos');
  window.__ref = { get S() { return S; }, set S(v) { S = v; renderTodo(); }, get R() { return R; }, renderTodo, ejemploDemo };
})();
