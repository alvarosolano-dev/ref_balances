/* Modelo de datos del referencing: plantilla inicial y ayudas de clasificación. */
'use strict';
const Modelo = (() => {
  const uid = () => Math.random().toString(36).slice(2, 9);
  const V2 = () => ['', ''];

  /** Naturaleza sugerida de una partida a partir de su nombre, para el Estado de Flujo de Efectivo.
   *  efectivo · operativa · inversion · financiacion · bienes (se controla con el anexo) */
  function naturaleza(nombre, esActivo) {
    const n = (nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (esActivo) {
      if (/\b(caja|bancos?|efectivo|disponibilidades|equivalentes)\b/.test(n) && !/prestamo/.test(n)) return 'efectivo';
      if (/bienes de uso|propiedad(es)?,? planta|intangible|propiedades de inversion|activos? biologic/.test(n)) return 'bienes';
      if (/prestamo|mutuo|inversion|inversiones|plazo fijo|fondo comun|titulos|acciones|bonos/.test(n)) return 'inversion';
      return 'operativa';
    }
    if (/prestamo|financier|bancari|descubierto|pagare|obligaciones negociables|leasing|arrendamiento financiero|mutuo/.test(n)) return 'financiacion';
    return 'operativa';
  }
  const NAT = {
    operativa: 'Operativa', efectivo: 'Efectivo y equivalentes', inversion: 'Inversión (préstamos otorgados, inversiones)',
    financiacion: 'Financiación (préstamos tomados)', bienes: 'Bienes de uso / intangibles (se controla con el anexo)'
  };
  const NAT_SEC = { operativa: 'oper', inversion: 'inv', financiacion: 'fin' };
  const SEC = { oper: 'Actividades operativas', inv: 'Actividades de inversión', fin: 'Actividades de financiación', rft: 'Resultados financieros y por tenencia generados por el efectivo' };

  function item(label, esActivo) { return { id: uid(), label, v: V2(), nat: naturaleza(label, esActivo), efe: '' }; }

  function nuevo() {
    const S = {
      version: 1,
      meta: { empresa: '', cuit: '', fecha: '', ejercicio: '', comp: true, dec: 2, moneda: 'pesos en moneda de cierre', notas: '' },
      esp: {
        b: {
          ac: { items: ['Caja y Bancos', 'Inversiones Financieras', 'Cuentas por Cobrar a Clientes', 'Créditos Impositivos', 'Otras Cuentas por Cobrar', 'Inventarios'].map(l => item(l, true)), tot: V2() },
          anc: { items: ['Otras Cuentas por Cobrar', 'Bienes de Uso'].map(l => item(l, true)), tot: V2() },
          pc: { items: ['Deudas con Proveedores', 'Préstamos y Otros Pasivos Financieros', 'Deudas Laborales y Previsionales', 'Deudas Fiscales', 'Otras Deudas'].map(l => item(l, false)), tot: V2() },
          pnc: { items: ['Préstamos y Otros Pasivos Financieros', 'Deudas Fiscales'].map(l => item(l, false)), tot: V2() }
        },
        ta: V2(), tp: V2(), pn: V2(), tppn: V2()
      },
      er: { rows: [] },
      eepn: { cols: [], filas: [] },
      efe: { va: { ini: V2(), mod: V2(), inim: V2(), cie: V2(), aum: V2() }, s: { oper: { rows: [], sub: V2() }, inv: { rows: [], sub: V2() }, fin: { rows: [], sub: V2() }, rft: { rows: [], sub: V2(), usar: false } }, tot: V2() },
      notas: [],
      bu: { rows: [], tot: {}, esp: '' },
      gas: { cols: { costo: true, comer: true, admin: true, fin: false }, rows: [], tot: {}, totAnt: {} },
      inf: { rows: [] },
      acl: {}
    };
    const er = (label, t = 'linea', anexo = '') => ({ id: uid(), label, t, v: V2(), anexo });
    S.er.rows = [
      er('Ingresos por Ventas de Bienes y Servicios'), er('Costo de Bienes y Servicios Vendidos (Anexo)', 'linea', 'costo'),
      er('Ganancia Bruta', 'subtotal'), er('Gastos de Comercialización (Anexo)', 'linea', 'comer'), er('Gastos de Administración (Anexo)', 'linea', 'admin'),
      er('Resultados Financieros y por Tenencia (incluido RECPAM)'), er('Otros Ingresos y Egresos'),
      er('Resultado antes del Impuesto a las Ganancias', 'subtotal'), er('Impuesto a las Ganancias'), er('Resultado del Ejercicio', 'subtotal')
    ];
    const col = (label, g) => ({ id: uid(), label, g });
    S.eepn.cols = [col('Capital Suscripto', 'ap'), col('Ajuste de Capital', 'ap'), col('Aportes Irrevocables', 'ap'), col('Reserva Legal', 'res'), col('Otras Reservas', 'res'), col('Resultados No Asignados', 'res')];
    const fila = (label, t) => ({ id: uid(), label, t, v: {}, tap: '', tact: '', tant: '' });
    S.eepn.filas = [fila('Saldos al inicio del ejercicio', 'ini'), fila('Modificación de saldos iniciales', 'mod'), fila('Saldos al inicio modificados', 'inim'),
      fila('Distribución de dividendos', 'mov'), fila('Honorarios a directores / gerentes', 'mov'), fila('Resultado del ejercicio', 'res'), fila('Saldos al cierre del ejercicio', 'cie')];
    const fr = (label, origen = '') => ({ id: uid(), label, v: V2(), origen });
    const rRes = S.er.rows.find(r => /antes del impuesto/i.test(r.label));
    const rImp = S.er.rows.find(r => /^impuesto/i.test(r.label));
    S.efe.s.oper.rows = [fr('Resultado del ejercicio antes del impuesto', 'er:' + rRes.id), fr('Impuesto a las ganancias', 'er:' + rImp.id), fr('Depreciación de bienes de uso', 'bu:ame')];
    S.efe.s.inv.rows = [fr('Adquisición de bienes de uso', 'bu:alt')];
    S.efe.s.fin.rows = [fr('Distribución de dividendos', 'eepn:' + S.eepn.filas[3].id), fr('Honorarios a directores / gerentes', 'eepn:' + S.eepn.filas[4].id)];
    S.bu.esp = S.esp.b.anc.items[1].id;
    S.inf.rows = [
      { id: uid(), label: 'Activo', obj: 'ta', v: V2(), refs: [] }, { id: uid(), label: 'Pasivo', obj: 'tp', v: V2(), refs: [] },
      { id: uid(), label: 'Patrimonio Neto', obj: 'pn', v: V2(), refs: [] }, { id: uid(), label: 'Cuentas de resultado positivo', obj: 'pos', v: V2(), refs: [] },
      { id: uid(), label: 'Cuentas de resultado negativo', obj: 'neg', v: V2(), refs: [] }, { id: uid(), label: 'Resultado del ejercicio', obj: 'res', v: V2(), refs: [] }
    ];
    return S;
  }

  /** Completa campos que falten (por ejemplo, al abrir un archivo de una versión anterior). */
  function normalizar(S) {
    const base = nuevo();
    for (const k of Object.keys(base)) if (S[k] === undefined) S[k] = base[k];
    for (const k of Object.keys(base.meta)) if (S.meta[k] === undefined) S.meta[k] = base.meta[k];
    S.efe.s.rft = S.efe.s.rft || { rows: [], sub: V2(), usar: false };
    S.acl = S.acl || {};
    return S;
  }

  return { uid, V2, nuevo, normalizar, naturaleza, NAT, NAT_SEC, SEC, item };
})();
