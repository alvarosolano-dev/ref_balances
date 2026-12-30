/* Motor de controles: arma todos los controles de suma y de cruce entre estados.
   Cada control es "lo que debería dar cero". Todo se calcula en centavos enteros (BigInt). */
'use strict';
const Calculo = (() => {
  const ABS = x => (x < 0n ? -x : x);

  function calcular(S) {
    const dec = Number(S.meta.dec) || 0;
    const comp = !!S.meta.comp;
    const Y = comp ? [0, 1] : [0];
    const AN = y => (y === 0 ? 'actual' : 'anterior');
    const ctl = new Map();     // id -> control
    const av = [];             // avisos (no son diferencias aritméticas, sino cosas para revisar)
    const entradas = [];       // problemas de tipeo
    const P = s => Num.parse(s, dec);
    const V = s => P(s).c;
    const fmt = c => Num.fmt(c, dec);

    function ck(id, tab, sec, desc, diff, y, kind = 'cruce') {
      ctl.set(id, { id, tab, sec, desc, diff, y, kind, acl: S.acl[id] || '' });
    }
    function aviso(id, tab, sec, txt) { av.push({ id, tab, sec, txt, acl: S.acl[id] || '' }); }

    // ---------- revisar cada importe tipeado ----------
    function revisar(path, s, tab, donde) {
      const r = P(s);
      if (!r.ok) entradas.push({ path, tab, txt: `${donde}: "${s}" no es un importe válido` });
      else if (r.extra) entradas.push({ path, tab, txt: `${donde}: "${s}" tiene más decimales de los que se presentan (${dec}). Se toma ${fmt(r.c)}: ese es el centavo fantasma.` });
    }

    // ---------- ESP ----------
    const E = S.esp, B = E.b;
    const NB = { ac: 'Activo corriente', anc: 'Activo no corriente', pc: 'Pasivo corriente', pnc: 'Pasivo no corriente' };
    const todosItems = [];
    for (const k of ['ac', 'anc', 'pc', 'pnc']) {
      for (const it of B[k].items) { it._act = k === 'ac' || k === 'anc'; it._blk = k; todosItems.push(it); }
      for (const y of Y) {
        B[k].items.forEach((it, i) => revisar(`esp.b.${k}.items.${i}.v.${y}`, it.v[y], 'esp', `${NB[k]} · ${it.label} (${AN(y)})`));
        revisar(`esp.b.${k}.tot.${y}`, B[k].tot[y], 'esp', `Total ${NB[k]} (${AN(y)})`);
        const s = B[k].items.reduce((a, it) => a + V(it.v[y]), 0n);
        ck(`esp.${k}.${y}`, 'esp', 'ESP', `Suma del ${NB[k].toLowerCase()}`, s - V(B[k].tot[y]), y, 'suma');
      }
    }
    for (const y of Y) {
      for (const k of ['ta', 'tp', 'pn', 'tppn']) revisar(`esp.${k}.${y}`, E[k][y], 'esp', `Total ${k} (${AN(y)})`);
      ck(`esp.ta.${y}`, 'esp', 'ESP', 'Activo corriente + no corriente = Total del activo', V(B.ac.tot[y]) + V(B.anc.tot[y]) - V(E.ta[y]), y, 'suma');
      ck(`esp.tp.${y}`, 'esp', 'ESP', 'Pasivo corriente + no corriente = Total del pasivo', V(B.pc.tot[y]) + V(B.pnc.tot[y]) - V(E.tp[y]), y, 'suma');
      ck(`esp.tppn.${y}`, 'esp', 'ESP', 'Pasivo + Patrimonio neto = Total pasivo y PN', V(E.tp[y]) + V(E.pn[y]) - V(E.tppn[y]), y, 'suma');
      ck(`esp.igual.${y}`, 'esp', 'ESP', 'Total del activo = Total del pasivo y PN', V(E.ta[y]) - V(E.tppn[y]), y, 'cruce');
    }
    const itemPorId = Object.fromEntries(todosItems.map(i => [i.id, i]));

    // ---------- ER ----------
    const ER = S.er.rows;
    let resultadoFila = null;
    const erVal = {};
    ER.forEach((r, i) => { erVal[r.id] = r; Y.forEach(y => revisar(`er.rows.${i}.v.${y}`, r.v[y], 'er', `ER · ${r.label} (${AN(y)})`)); });
    for (const y of Y) {
      let acc = 0n;
      for (const r of ER) {
        if (r.t === 'subtotal') { ck(`er.${r.id}.${y}`, 'er', 'ER', `${r.label}: subtotal`, acc - V(r.v[y]), y, 'suma'); acc = V(r.v[y]); }
        else acc += V(r.v[y]);
      }
    }
    for (let i = ER.length - 1; i >= 0; i--) if (ER[i].t === 'subtotal') { resultadoFila = ER[i]; break; }
    const resultado = y => resultadoFila ? V(resultadoFila.v[y]) : ER.reduce((a, r) => a + V(r.v[y]), 0n);
    const positivos = y => ER.filter(r => r.t !== 'subtotal').reduce((a, r) => { const v = V(r.v[y]); return v > 0n ? a + v : a; }, 0n);
    const negativos = y => ER.filter(r => r.t !== 'subtotal').reduce((a, r) => { const v = V(r.v[y]); return v < 0n ? a - v : a; }, 0n);

    // ---------- EEPN ----------
    const EP = S.eepn, cols = EP.cols, F = EP.filas;
    const claves = [...cols.map(c => c.id), 'tap', 'tact'].concat(comp ? ['tant'] : []);
    const celda = (f, k) => (k === 'tap' || k === 'tact' || k === 'tant') ? f[k] : (f.v[k] || '');
    F.forEach((f, i) => claves.forEach(k => revisar(k.startsWith('t') && k.length < 5 ? `eepn.filas.${i}.${k}` : `eepn.filas.${i}.v.${k}`, celda(f, k), 'eepn', `EEPN · ${f.label}`)));
    const apCols = cols.filter(c => c.g === 'ap'), resCols = cols.filter(c => c.g === 'res');
    for (const f of F) {
      ck(`eepn.h1.${f.id}`, 'eepn', 'EEPN', `${f.label}: suma de aportes`, apCols.reduce((a, c) => a + V(f.v[c.id]), 0n) - V(f.tap), 0, 'suma');
      ck(`eepn.h2.${f.id}`, 'eepn', 'EEPN', `${f.label}: total aportes + resultados acumulados = total PN`, V(f.tap) + resCols.reduce((a, c) => a + V(f.v[c.id]), 0n) - V(f.tact), 0, 'suma');
    }
    const fIni = F.find(f => f.t === 'ini'), fMod = F.find(f => f.t === 'mod'), fInim = F.find(f => f.t === 'inim'), fCie = F.find(f => f.t === 'cie');
    const fRes = F.find(f => f.t === 'res');
    for (const k of claves) {
      const nombre = k === 'tap' ? 'Total aportes' : k === 'tact' ? 'Total PN actual' : k === 'tant' ? 'Total PN anterior' : (cols.find(c => c.id === k) || {}).label;
      if (fIni && fInim) ck(`eepn.v1.${k}`, 'eepn', 'EEPN', `${nombre}: inicio + modificaciones = inicio modificado`, V(celda(fIni, k)) + (fMod ? V(celda(fMod, k)) : 0n) - V(celda(fInim, k)), 0, 'suma');
      if (fCie) {
        const base = fInim || fIni;
        const desde = base ? F.indexOf(base) + 1 : 0;
        const hasta = F.indexOf(fCie);
        let s = base ? V(celda(base, k)) : 0n;
        for (let i = desde; i < hasta; i++) if (F[i].t === 'mov' || F[i].t === 'res') s += V(celda(F[i], k));
        ck(`eepn.v2.${k}`, 'eepn', 'EEPN', `${nombre}: saldo inicial + movimientos = saldo al cierre`, s - V(celda(fCie, k)), 0, 'suma');
      }
    }
    if (fCie) {
      ck('eepn.x.pn.0', 'eepn', 'EEPN', 'PN al cierre (EEPN) = Patrimonio neto del ESP (actual)', V(fCie.tact) - V(E.pn[0]), 0);
      if (comp) ck('eepn.x.pn.1', 'eepn', 'EEPN', 'PN al cierre del ej. anterior (EEPN) = Patrimonio neto del ESP (anterior)', V(fCie.tant) - V(E.pn[1]), 1);
      if (comp && fIni) ck('eepn.x.ini', 'eepn', 'EEPN', 'Saldo al inicio del ejercicio = PN al cierre del ejercicio anterior', V(fIni.tact) - V(fCie.tant), 0);
    }
    if (fRes) {
      ck('eepn.x.res.0', 'eepn', 'EEPN', 'Resultado del ejercicio (EEPN) = resultado del Estado de Resultados', V(fRes.tact) - resultado(0), 0);
      if (comp) ck('eepn.x.res.1', 'eepn', 'EEPN', 'Resultado del ej. anterior (EEPN) = resultado del ER anterior', V(fRes.tant) - resultado(1), 1);
    }

    // ---------- Anexo de bienes de uso ----------
    const BU = S.bu;
    const BUC = ['voi', 'alt', 'baj', 'tra', 'voc', 'ami', 'ame', 'amb', 'amc', 'vr1'].concat(comp ? ['vr0'] : []);
    const buTot = k => V(BU.tot[k]);
    BU.rows.forEach((r, i) => BUC.forEach(k => revisar(`bu.rows.${i}.c.${k}`, r.c[k], 'bu', `Bienes de uso · ${r.label}`)));
    const chkBU = (pref, c, nombre) => {
      const g = k => V(c[k]);
      ck(`${pref}.vo`, 'bu', 'Anexo BU', `${nombre}: V.O. inicio + altas − bajas ± transferencias = V.O. cierre`, g('voi') + g('alt') - g('baj') + g('tra') - g('voc'), 0, 'suma');
      ck(`${pref}.am`, 'bu', 'Anexo BU', `${nombre}: amort. inicio + del ejercicio − bajas = amort. cierre`, g('ami') + g('ame') - g('amb') - g('amc'), 0, 'suma');
      ck(`${pref}.vr1`, 'bu', 'Anexo BU', `${nombre}: V.O. cierre − amort. cierre = valor residual actual`, g('voc') - g('amc') - g('vr1'), 0, 'suma');
      if (comp) ck(`${pref}.vr0`, 'bu', 'Anexo BU', `${nombre}: V.O. inicio − amort. inicio = valor residual anterior`, g('voi') - g('ami') - g('vr0'), 1, 'suma');
    };
    if (BU.rows.length) {
      BU.rows.forEach(r => chkBU(`bu.r.${r.id}`, r.c, r.label));
      chkBU('bu.tot', BU.tot, 'Totales');
      BUC.forEach(k => { revisar(`bu.tot.${k}`, BU.tot[k], 'bu', 'Bienes de uso · Totales'); ck(`bu.col.${k}`, 'bu', 'Anexo BU', `Suma de la columna`, BU.rows.reduce((a, r) => a + V(r.c[k]), 0n) - buTot(k), 0, 'suma'); });
      const it = itemPorId[BU.esp];
      if (it) {
        ck('bu.x.esp.0', 'bu', 'Anexo BU', `Valor residual actual = ${it.label} del ESP`, buTot('vr1') - V(it.v[0]), 0);
        if (comp) ck('bu.x.esp.1', 'bu', 'Anexo BU', `Valor residual anterior = ${it.label} del ESP (anterior)`, buTot('vr0') - V(it.v[1]), 1);
      } else aviso('bu.sinesp', 'bu', 'Anexo BU', 'Elegí con qué rubro del ESP se cruza el valor residual del anexo.');
    }

    // ---------- Anexo de gastos (art. 64 inc. b, Ley 19.550) ----------
    const G = S.gas;
    const gcols = ['costo', 'comer', 'admin', 'fin'].filter(k => G.cols[k]);
    const gk = ['tot', ...gcols].concat(comp ? ['ant'] : []);
    G.rows.forEach((r, i) => gk.forEach(k => revisar(`gas.rows.${i}.v.${k}`, r.v[k], 'gas', `Gastos · ${r.label}`)));
    let gAmort = null;
    if (G.rows.length) {
      const run = Object.fromEntries(gk.map(k => [k, 0n]));
      for (const r of G.rows) {
        if (r.t === 'transporte') {
          gk.forEach(k => { ck(`gas.tr.${r.id}.${k}`, 'gas', 'Anexo gastos', `${r.label}: transporte`, run[k] - V(r.v[k]), k === 'ant' ? 1 : 0, 'suma'); run[k] = V(r.v[k]); });
        } else {
          gk.forEach(k => { run[k] += V(r.v[k]); });
          if (/amortiz|depreci/i.test(r.label)) gAmort = r;
        }
        ck(`gas.h.${r.id}`, 'gas', 'Anexo gastos', `${r.label}: suma de columnas = total`, gcols.reduce((a, k) => a + V(r.v[k]), 0n) - V(r.v.tot), 0, 'suma');
      }
      gk.filter(k => k !== 'ant').forEach(k => { revisar(`gas.tot.${k}`, G.tot[k], 'gas', 'Gastos · Total'); ck(`gas.col.${k}`, 'gas', 'Anexo gastos', 'Suma de la columna', run[k] - V(G.tot[k]), 0, 'suma'); });
      ck('gas.h.tot', 'gas', 'Anexo gastos', 'Total: suma de columnas = total', gcols.reduce((a, k) => a + V(G.tot[k]), 0n) - V(G.tot.tot), 0, 'suma');
      if (comp) {
        ['tot', ...gcols].forEach(k => revisar(`gas.totAnt.${k}`, G.totAnt[k], 'gas', 'Gastos · Total del ejercicio anterior'));
        ck('gas.h.ant', 'gas', 'Anexo gastos', 'Total del ejercicio anterior: suma de columnas = total', gcols.reduce((a, k) => a + V(G.totAnt[k]), 0n) - V(G.totAnt.tot), 1, 'suma');
        ck('gas.col.ant', 'gas', 'Anexo gastos', 'Suma de la columna del ejercicio anterior = total del ejercicio anterior', run.ant - V(G.totAnt.tot), 1, 'suma');
      }
      const NG = { costo: 'costo', comer: 'gastos de comercialización', admin: 'gastos de administración', fin: 'gastos de financiación' };
      for (const k of gcols) {
        const filas = ER.filter(r => r.anexo === k);
        if (!filas.length) { aviso(`gas.sinER.${k}`, 'er', 'ER', `Ninguna línea del Estado de Resultados está marcada como "${NG[k]}" del anexo de gastos.`); continue; }
        for (const y of Y) {
          const er = filas.reduce((a, r) => a + V(r.v[y]), 0n);
          const an = y === 0 ? V(G.tot[k]) : V(G.totAnt[k]);
          ck(`gas.x.${k}.${y}`, 'gas', 'Anexo gastos', `Total ${NG[k]} del anexo = Estado de Resultados (con signo contrario)`, an + er, y);
        }
      }
      if (gAmort && BU.rows.length) ck('gas.x.amort', 'gas', 'Anexo gastos', `${gAmort.label} = amortización del ejercicio del anexo de bienes de uso`, V(gAmort.v.tot) - buTot('ame'), 0);
    }

    // ---------- Notas ----------
    const lineasNota = [];
    S.notas.forEach((n, ni) => {
      n.lines.forEach((l, li) => Y.forEach(y => revisar(`notas.${ni}.lines.${li}.v.${y}`, l.v[y], 'notas', `${n.titulo} · ${l.label}`)));
      for (const y of Y) {
        let run = 0n;
        for (const l of n.lines) {
          if (l.t === 'transporte') { ck(`nota.${n.id}.tr.${l.id}.${y}`, 'notas', n.titulo, `${l.label || 'Transporte'}`, run - V(l.v[y]), y, 'suma'); run = V(l.v[y]); }
          else run += V(l.v[y]);
        }
        revisar(`notas.${ni}.tot.${y}`, n.tot[y], 'notas', `${n.titulo} · Total`);
        ck(`nota.${n.id}.s.${y}`, 'notas', n.titulo, 'Suma de la nota', run - V(n.tot[y]), y, 'suma');
        const [tipo, ref] = (n.link || '').split(':');
        if (tipo === 'esp' && itemPorId[ref]) ck(`nota.${n.id}.x.${y}`, 'notas', n.titulo, `Total de la nota = ${itemPorId[ref].label} del ESP`, V(n.tot[y]) - V(itemPorId[ref].v[y]), y);
        else if (tipo === 'er' && erVal[ref]) ck(`nota.${n.id}.x.${y}`, 'notas', n.titulo, `Total de la nota = ${erVal[ref].label} del ER`, V(n.tot[y]) - V(erVal[ref].v[y]), y);
        else if (tipo === 'efe' && y === 0) ck(`nota.${n.id}.x.0`, 'notas', n.titulo, 'Total de la nota = efectivo al cierre del EFE', V(n.tot[0]) - V(S.efe.va.cie[0]), 0);
      }
      if (!n.link) aviso(`nota.${n.id}.sinlink`, 'notas', n.titulo, 'La nota no está vinculada a ningún rubro: elegí con qué se cruza su total.');
      n.lines.forEach(l => { if (l.t !== 'transporte') lineasNota.push({ n, l }); });
    });

    // ---------- EFE ----------
    const EF = S.efe, va = EF.va;
    const SECS = ['oper', 'inv', 'fin'].concat(EF.s.rft.usar ? ['rft'] : []);
    const filaSec = {};
    for (const s of SECS) EF.s[s].rows.forEach(r => { filaSec[r.id] = s; });
    for (const y of Y) {
      ['ini', 'mod', 'inim', 'cie', 'aum'].forEach(k => revisar(`efe.va.${k}.${y}`, va[k][y], 'efe', `EFE · variación (${AN(y)})`));
      ck(`efe.inim.${y}`, 'efe', 'EFE', 'Efectivo al inicio + modificaciones = inicio modificado', V(va.ini[y]) + V(va.mod[y]) - V(va.inim[y]), y, 'suma');
      ck(`efe.aum.${y}`, 'efe', 'EFE', 'Efectivo al cierre − inicio modificado = aumento (disminución) neto', V(va.cie[y]) - V(va.inim[y]) - V(va.aum[y]), y, 'suma');
      const efItems = todosItems.filter(i => i.nat === 'efectivo');
      if (efItems.length) ck(`efe.x.esp.${y}`, 'efe', 'EFE', `Efectivo al cierre = ${efItems.map(i => i.label).join(' + ')} del ESP`, V(va.cie[y]) - efItems.reduce((a, i) => a + V(i.v[y]), 0n), y);
      else if (y === 0) aviso('efe.sinef', 'esp', 'ESP', 'Ningún rubro del ESP está marcado como "Efectivo y equivalentes": no se puede cruzar el efectivo al cierre del EFE.');
      let tot = 0n;
      for (const s of SECS) {
        EF.s[s].rows.forEach((r, i) => revisar(`efe.s.${s}.rows.${i}.v.${y}`, r.v[y], 'efe', `EFE · ${r.label}`));
        const sum = EF.s[s].rows.reduce((a, r) => a + V(r.v[y]), 0n);
        ck(`efe.sub.${s}.${y}`, 'efe', 'EFE', `Suma de ${Modelo.SEC[s].toLowerCase()}`, sum - V(EF.s[s].sub[y]), y, 'suma');
        tot += V(EF.s[s].sub[y]);
      }
      ck(`efe.tot.${y}`, 'efe', 'EFE', 'Operativas + inversión + financiación = aumento (disminución) neto de las causas', tot - V(EF.tot[y]), y, 'suma');
      ck(`efe.x.aum.${y}`, 'efe', 'EFE', 'Aumento neto según causas = aumento neto según variaciones', V(EF.tot[y]) - V(va.aum[y]), y);
    }
    if (comp) ck('efe.x.ini', 'efe', 'EFE', 'Efectivo al inicio modificado = efectivo al cierre del ejercicio anterior', V(va.inim[0]) - V(va.cie[1]), 0);

    // Aporte de las partidas del ESP a cada línea del EFE (solo ejercicio actual).
    const aporte = {};                     // filaId -> BigInt
    const detalle = {};                    // filaId -> [texto]
    const sumar = (fid, x, txt) => { aporte[fid] = (aporte[fid] || 0n) + x; detalle[fid] = detalle[fid] || []; if (x !== 0n) detalle[fid].push(txt); };
    const variacion = (v, act) => { const d = V(v[0]) - (comp ? V(v[1]) : 0n); return act ? -d : d; };
    const secNombre = s => Modelo.SEC[s] ? Modelo.SEC[s].replace('Actividades de ', '').replace('Actividades ', '') : 'sin asignar';
    for (const it of todosItems) {
      if (it.nat === 'efectivo' || it.nat === 'bienes') continue;
      const notasDe = S.notas.filter(n => n.link === 'esp:' + it.id);
      let resto = variacion(it.v, it._act);
      for (const n of notasDe) for (const l of n.lines) {
        if (l.t === 'transporte') continue;
        const natL = l.nat || (it.nat === 'operativa' ? Modelo.naturaleza(l.label, it._act) : it.nat);
        const destino = l.efe || it.efe;
        const varL = variacion(l.v, it._act);
        if (l.efe && l.efe !== it.efe) { sumar(l.efe, varL, `${l.label} (nota)`); resto -= varL; }
        const esperado = Modelo.NAT_SEC[natL];
        if (varL !== 0n && esperado && destino && filaSec[destino] && filaSec[destino] !== esperado && natL !== it.nat) {
          aviso(`efe.nat.l.${l.id}`, 'efe', 'EFE · clasificación', `"${l.label}" (${n.titulo}) parece ${Modelo.NAT[natL].split(' (')[0].toLowerCase()} pero su variación (${fmt(varL)}) va a ${secNombre(filaSec[destino])}. Asignala a una línea de ${secNombre(esperado)} desde la nota o aclarala.`);
        }
      }
      if (it.efe) sumar(it.efe, resto, it.label);
      const esperado = Modelo.NAT_SEC[it.nat];
      const v = variacion(it.v, it._act);
      if (v !== 0n && !it.efe) aviso(`efe.sin.${it.id}`, 'esp', 'EFE · clasificación', `La variación de "${it.label}" (${NB[it._blk]}, ${fmt(v)}) no está asignada a ninguna línea del EFE.`);
      else if (v !== 0n && it.efe && filaSec[it.efe] && esperado && filaSec[it.efe] !== esperado) {
        const msg = it.nat === 'financiacion' ? 'Los préstamos tomados (pasivos) van a actividades de financiación.' : it.nat === 'inversion' ? 'Los préstamos otorgados e inversiones que no son equivalentes de efectivo (activos) van a actividades de inversión.' : 'Esta partida es operativa.';
        aviso(`efe.nat.${it.id}`, 'efe', 'EFE · clasificación', `"${it.label}" (${NB[it._blk]}) está en ${secNombre(filaSec[it.efe])}. ${msg}`);
      }
    }
    // Control de cada línea del EFE
    const buOrig = { ame: ['Amortización del ejercicio (anexo)', k => buTot('ame')], alt: ['Altas del anexo, con signo negativo', k => -buTot('alt')], baj: ['Bajas a valor de origen (anexo)', k => buTot('baj')], amb: ['Bajas de amortizaciones (anexo), con signo negativo', k => -buTot('amb')] };
    for (const s of SECS) for (const r of EF.s[s].rows) {
      const [tipo, ref] = (r.origen || '').split(':');
      const tiene = aporte[r.id] !== undefined;
      for (const y of Y) {
        let esp = null, txt = [];
        if (tipo === 'er' && erVal[ref]) { esp = V(erVal[ref].v[y]); txt.push(erVal[ref].label + ' (ER)'); }
        else if (tipo === 'eepn') { const f = F.find(f => f.id === ref); if (f) { esp = V(y === 0 ? f.tact : f.tant); txt.push(f.label + ' (EEPN)'); } }
        else if (tipo === 'bu' && buOrig[ref] && y === 0 && BU.rows.length) { esp = buOrig[ref][1](); txt.push(buOrig[ref][0]); }
        if (y === 0 && tiene) { esp = (esp || 0n) + aporte[r.id]; txt.push(...(detalle[r.id].length ? detalle[r.id] : ['(sin variación)']).map(t => 'variación ' + t)); }
        if (esp !== null) ck(`efe.r.${r.id}.${y}`, 'efe', 'EFE', `${r.label} = ${txt.join(' + ')}`, V(r.v[y]) - esp, y);
      }
      if (!r.origen && !tiene && V(r.v[0]) !== 0n) aviso(`efe.libre.${r.id}`, 'efe', 'EFE', `"${r.label}" no tiene contra qué cruzarse: asignale un rubro del ESP, una línea del ER/EEPN o el anexo de bienes de uso.`);
    }
    for (const fid of Object.keys(aporte)) if (!filaSec[fid]) aviso(`efe.huerf.${fid}`, 'esp', 'EFE', 'Hay partidas asignadas a una línea del EFE que ya no existe. Revisá las asignaciones.');

    // ---------- Informe del auditor ----------
    const obj = {
      ta: ['Total del activo', y => V(E.ta[y])], tp: ['Total del pasivo', y => V(E.tp[y])], pn: ['Patrimonio neto', y => V(E.pn[y])],
      ac: ['Activo corriente', y => V(B.ac.tot[y])], anc: ['Activo no corriente', y => V(B.anc.tot[y])],
      pc: ['Pasivo corriente', y => V(B.pc.tot[y])], pnc: ['Pasivo no corriente', y => V(B.pnc.tot[y])],
      pos: ['Cuentas de resultado positivo (suma de líneas positivas del ER)', positivos], neg: ['Cuentas de resultado negativo (suma de líneas negativas del ER)', negativos],
      res: ['Resultado del ejercicio', resultado],
      suma: ['Suma de líneas de notas elegidas', null]
    };
    S.inf.rows.forEach((r, i) => {
      for (const y of Y) {
        if (r.v[y] === '' || r.v[y] === undefined) continue;
        revisar(`inf.rows.${i}.v.${y}`, r.v[y], 'inf', `Informe · ${r.label}`);
        let esp = null, txt = '';
        if (r.obj === 'suma') {
          if (!(r.refs || []).length) continue;
          const ls = lineasNota.filter(x => r.refs.includes(x.l.id));
          esp = ls.reduce((a, x) => a + V(x.l.v[y]), 0n); txt = ls.map(x => x.l.label).join(' + ');
        } else if (obj[r.obj]) { esp = obj[r.obj][1](y); txt = obj[r.obj][0]; }
        if (esp !== null) ck(`inf.${r.id}.${y}`, 'inf', 'Informe', `${r.label} = ${txt}`, V(r.v[y]) - esp, y);
      }
    });

    // ---------- Resumen ----------
    let ok = 0, mal = 0, acl = 0;
    for (const c of ctl.values()) { if (c.diff === 0n) ok++; else if (c.acl) acl++; else mal++; }
    const avAbiertos = av.filter(a => !a.acl).length + entradas.length;
    return { ctl, av, entradas, ok, mal, acl, avAbiertos, positivos, negativos, resultado, obj, comp, Y, dec, fmt, itemPorId, lineasNota, aporte, detalle };
  }
  return { calcular, ABS };
})();
