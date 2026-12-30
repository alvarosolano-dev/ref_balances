/* Números en centavos enteros (BigInt). Nunca se usan decimales binarios,
   así que no puede aparecer un "centavo fantasma" por redondeo interno. */
'use strict';
const Num = (() => {
  const RE_AR = /^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+(,\d+)?$/;
  const RE_PUNTO = /^\d+\.\d{1,2}$|^\d+\.\d{4,}$/; // 1234.5 / 1234.56 (estilo Excel en inglés)

  /** Interpreta un importe escrito como en un balance argentino.
   *  Acepta 1.234,56 · (1.234,56) · -1.234,56 · -.- · vacío · 1234,56 · 1234.56
   *  Devuelve {ok, c (BigInt en la unidad mínima), vacio, extra (tenía más decimales)} */
  function parse(s, dec) {
    const esc = 10n ** BigInt(dec);
    if (s === undefined || s === null) return { ok: true, c: 0n, vacio: true, extra: false };
    let t = String(s).replace(/[\s\u00a0$]/g, '');
    if (t === '') return { ok: true, c: 0n, vacio: true, extra: false };
    if (t === '-.-' || t === '-' || t === '—' || t === '–' || t === '-,-') return { ok: true, c: 0n, vacio: false, extra: false };
    let neg = false;
    if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
    if (t.startsWith('-')) { neg = !neg; t = t.slice(1); }
    let ent, fr = '';
    if (RE_AR.test(t)) {
      [ent, fr = ''] = t.replace(/\./g, '').split(',');
    } else if (RE_PUNTO.test(t)) {
      [ent, fr] = t.split('.');
    } else {
      return { ok: false, c: 0n, vacio: false, extra: false };
    }
    let extra = false;
    let c = BigInt(ent) * esc;
    if (fr.length) {
      const usado = fr.slice(0, dec).padEnd(dec, '0');
      if (dec > 0) c += BigInt(usado);
      const resto = fr.slice(dec);
      if (/[1-9]/.test(resto)) {
        extra = true;
        if (resto[0] >= '5') c += 1n; // redondeo a lo que se ve (mitad hacia arriba, en valor absoluto)
      }
    }
    return { ok: true, c: neg ? -c : c, vacio: false, extra };
  }

  /** Formatea centavos como 1.234,56 / (1.234,56) / -.- */
  function fmt(c, dec, { cero = '-.-', parentesis = true } = {}) {
    if (c === null || c === undefined) return '';
    if (c === 0n) return cero;
    const neg = c < 0n;
    let a = neg ? -c : c;
    const esc = 10n ** BigInt(dec);
    const ent = (a / esc).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const fr = dec > 0 ? ',' + (a % esc).toString().padStart(dec, '0') : '';
    const s = ent + fr;
    return neg ? (parentesis ? '(' + s + ')' : '-' + s) : s;
  }

  /** Busca importes dentro de una línea copiada de Word. Devuelve {etiqueta, importes[]} */
  // Con decimales se exige la coma, para no confundir "Ley N° 25.413" o un número de cuenta con un importe.
  const RE_CON_DEC = /\(\s*\d{1,3}(?:\.\d{3})*,\d+\s*\)|-?\d{1,3}(?:\.\d{3})*,\d+|-?\d+,\d+|-\.-/g;
  const RE_SIN_DEC = /\(\s*\d{1,3}(?:\.\d{3})*\s*\)|-?\d{1,3}(?:\.\d{3})+|-?\d+|-\.-/g;
  function linea(texto, dec = 2) {
    const RE_IMP = dec > 0 ? RE_CON_DEC : RE_SIN_DEC;
    const imps = [];
    let primero = -1, m;
    RE_IMP.lastIndex = 0;
    while ((m = RE_IMP.exec(texto))) {
      if (primero < 0) primero = m.index;
      imps.push(m[0].replace(/\s/g, ''));
    }
    let etiqueta = (primero < 0 ? texto : texto.slice(0, primero)).replace(/[\t|]+/g, ' ').replace(/\s+/g, ' ').trim();
    etiqueta = etiqueta.replace(/[.\s]+$/, '').trim();
    return { etiqueta, importes: imps };
  }

  return { parse, fmt, linea };
})();
if (typeof module !== 'undefined') module.exports = Num;
