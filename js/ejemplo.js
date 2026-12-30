/* Balance de demostración inventado (no corresponde a ninguna empresa real).
   Tiene todo cruzado salvo un centavo de diferencia a propósito en la Nota 3.4. */
'use strict';
function ejemploDemo() {
  const S = Modelo.nuevo();
  const u = Modelo.uid;
  S.meta = { empresa: 'EMPRESA DE DEMOSTRACIÓN S.R.L.', cuit: '', fecha: '2025-12-31', ejercicio: 'N° 5', comp: true, dec: 2, moneda: 'pesos en moneda de cierre', notas: 'Datos inventados para probar la página.' };
  const it = (l, a, b, act) => { const x = Modelo.item(l, act); x.v = [a, b]; return x; };
  const B = S.esp.b;
  B.ac.items = [it('Caja y Bancos', '1.250.000,00', '800.000,00', true), it('Inversiones Financieras', '300.000,00', '-.-', true),
    it('Cuentas por Cobrar a Clientes', '2.100.000,00', '1.900.000,00', true), it('Otras Cuentas por Cobrar', '450.000,00', '120.000,00', true)];
  B.ac.items[3].nat = 'operativa';
  B.ac.tot = ['4.100.000,00', '2.820.000,00'];
  B.anc.items = [it('Bienes de Uso (Anexo I)', '3.000.000,00', '3.200.000,00', true)]; B.anc.tot = ['3.000.000,00', '3.200.000,00'];
  B.pc.items = [it('Deudas con Proveedores', '900.000,00', '1.100.000,00', false), it('Préstamos Bancarios', '600.000,00', '400.000,00', false),
    it('Deudas Laborales y Previsionales', '350.000,00', '300.000,00', false), it('Deudas Fiscales', '250.000,00', '220.000,00', false)];
  B.pc.tot = ['2.100.000,00', '2.020.000,00'];
  B.pnc.items = [it('Préstamos Bancarios', '500.000,00', '800.000,00', false)]; B.pnc.tot = ['500.000,00', '800.000,00'];
  S.esp.ta = ['7.100.000,00', '6.020.000,00']; S.esp.tp = ['2.600.000,00', '2.820.000,00']; S.esp.pn = ['4.500.000,00', '3.200.000,00']; S.esp.tppn = ['7.100.000,00', '6.020.000,00'];

  const vals = [['10.000.000,00', '8.000.000,00'], ['(5.500.000,00)', '(4.600.000,00)'], ['4.500.000,00', '3.400.000,00'], ['(1.200.000,00)', '(1.000.000,00)'],
    ['(1.100.000,00)', '(950.000,00)'], ['(200.000,00)', '(300.000,00)'], ['50.000,00', '20.000,00'], ['2.050.000,00', '1.170.000,00'], ['(650.000,00)', '(400.000,00)'], ['1.400.000,00', '770.000,00']];
  S.er.rows.forEach((r, i) => { r.v = vals[i]; });

  const C = S.eepn.cols; // capital, ajuste, irrevocables, reserva legal, otras reservas, RNA
  const F = S.eepn.filas;
  const pon = (f, cap, aj, rl, rna, tap, tact, tant) => { f.v = { [C[0].id]: cap, [C[1].id]: aj, [C[3].id]: rl, [C[5].id]: rna }; f.tap = tap; f.tact = tact; f.tant = tant; };
  pon(F[0], '100.000,00', '900.000,00', '50.000,00', '2.150.000,00', '1.000.000,00', '3.200.000,00', '2.430.000,00');
  pon(F[1], '', '', '', '-.-', '', '-.-', '-.-');
  pon(F[2], '100.000,00', '900.000,00', '50.000,00', '2.150.000,00', '1.000.000,00', '3.200.000,00', '2.430.000,00');
  pon(F[3], '', '', '', '(100.000,00)', '', '(100.000,00)', '-.-');
  pon(F[4], '', '', '', '-.-', '', '-.-', '-.-');
  pon(F[5], '', '', '', '1.400.000,00', '', '1.400.000,00', '770.000,00');
  pon(F[6], '100.000,00', '900.000,00', '50.000,00', '3.450.000,00', '1.000.000,00', '4.500.000,00', '3.200.000,00');

  const E = S.efe;
  E.va = { ini: ['800.000,00', '500.000,00'], mod: ['-.-', '-.-'], inim: ['800.000,00', '500.000,00'], cie: ['1.250.000,00', '800.000,00'], aum: ['450.000,00', '300.000,00'] };
  const fr = (label, a, b, origen = '') => ({ id: u(), label, v: [a, b], origen });
  const [rRes, rImp, rDep] = E.s.oper.rows;
  rRes.v = ['2.050.000,00', '1.170.000,00']; rImp.v = ['(650.000,00)', '(400.000,00)']; rDep.v = ['400.000,00', '380.000,00'];
  const oCxC = fr('(Aumento) de cuentas por cobrar a clientes', '(200.000,00)', '(300.000,00)');
  const oOtr = fr('(Aumento) de otras cuentas por cobrar', '(30.000,00)', '(20.000,00)');
  const oPro = fr('(Disminución) Aumento de deudas con proveedores', '(200.000,00)', '150.000,00');
  const oLab = fr('Aumento de deudas laborales y previsionales', '50.000,00', '20.000,00');
  const oFis = fr('Aumento de deudas fiscales', '30.000,00', '10.000,00');
  E.s.oper.rows.push(oCxC, oOtr, oPro, oLab, oFis); E.s.oper.sub = ['1.450.000,00', '1.010.000,00'];
  const [iBU] = E.s.inv.rows; iBU.v = ['(200.000,00)', '(250.000,00)'];
  const iPre = fr('Préstamos otorgados a terceros', '(300.000,00)', '(50.000,00)');
  const iInv = fr('(Aumento) de inversiones que no son equivalentes de efectivo', '(300.000,00)', '-.-');
  E.s.inv.rows.push(iPre, iInv); E.s.inv.sub = ['(800.000,00)', '(300.000,00)'];
  const [fDiv, fHon] = E.s.fin.rows; fDiv.v = ['(100.000,00)', '-.-']; fHon.v = ['-.-', '-.-'];
  const fPre = fr('(Disminución) de préstamos bancarios', '(100.000,00)', '(410.000,00)');
  E.s.fin.rows.unshift(fPre); E.s.fin.sub = ['(200.000,00)', '(410.000,00)'];
  E.tot = ['450.000,00', '300.000,00'];
  B.ac.items[1].efe = iInv.id; B.ac.items[2].efe = oCxC.id; B.ac.items[3].efe = oOtr.id;
  B.pc.items[0].efe = oPro.id; B.pc.items[1].efe = fPre.id; B.pc.items[2].efe = oLab.id; B.pc.items[3].efe = oFis.id; B.pnc.items[0].efe = fPre.id;

  const ln = (label, a, b, extra = {}) => Object.assign({ id: u(), label, t: 'item', v: [a, b], nat: '', efe: '' }, extra);
  S.notas = [
    { id: u(), titulo: 'Nota 3.1 Caja y Bancos', link: 'esp:' + B.ac.items[0].id, lines: [ln('Caja', '150.000,00', '100.000,00'), ln('Banco Nación Cta. Cte.', '1.100.000,00', '700.000,00')], tot: ['1.250.000,00', '800.000,00'] },
    { id: u(), titulo: 'Nota 3.2 Otras Cuentas por Cobrar', link: 'esp:' + B.ac.items[3].id, lines: [ln('Préstamos a terceros', '350.000,00', '50.000,00', { nat: 'inversion', efe: iPre.id }), ln('Anticipos a proveedores', '100.000,00', '70.000,00')], tot: ['450.000,00', '120.000,00'] },
    { id: u(), titulo: 'Nota 3.3 Préstamos Bancarios (corriente)', link: 'esp:' + B.pc.items[1].id, lines: [ln('Préstamo Banco Nación', '600.000,00', '400.000,00')], tot: ['600.000,00', '400.000,00'] },
    { id: u(), titulo: 'Nota 3.4 Deudas Fiscales', link: 'esp:' + B.pc.items[3].id, lines: [ln('Impuesto a las Ganancias a Pagar', '200.000,00', '180.000,00'), ln('Ingresos Brutos a Pagar', '50.000,01', '40.000,00')], tot: ['250.000,00', '220.000,00'] }
  ];
  const bu = (label, voi, alt, voc, ami, ame, amc, vr1, vr0) => ({ id: u(), label, c: { voi, alt, baj: '-.-', tra: '-.-', voc, ami, ame, amb: '-.-', amc, vr1, vr0 } });
  S.bu.rows = [bu('Inmuebles', '2.000.000,00', '-.-', '2.000.000,00', '400.000,00', '40.000,00', '440.000,00', '1.560.000,00', '1.600.000,00'),
    bu('Rodados', '2.500.000,00', '200.000,00', '2.700.000,00', '1.000.000,00', '300.000,00', '1.300.000,00', '1.400.000,00', '1.500.000,00'),
    bu('Muebles y Útiles', '300.000,00', '-.-', '300.000,00', '200.000,00', '60.000,00', '260.000,00', '40.000,00', '100.000,00')];
  S.bu.tot = { voi: '4.800.000,00', alt: '200.000,00', baj: '-.-', tra: '-.-', voc: '5.000.000,00', ami: '1.600.000,00', ame: '400.000,00', amb: '-.-', amc: '2.000.000,00', vr1: '3.000.000,00', vr0: '3.200.000,00' };
  S.bu.esp = B.anc.items[0].id;
  const g = (label, tot, costo, comer, admin, ant) => ({ id: u(), label, t: 'item', v: { tot, costo, comer, admin, ant } });
  S.gas.rows = [g('Sueldos y Cargas Sociales', '4.000.000,00', '2.800.000,00', '600.000,00', '600.000,00', '3.300.000,00'),
    g('Materiales', '2.300.000,00', '2.300.000,00', '-.-', '-.-', '1.900.000,00'),
    g('Amortizaciones de Bienes de Uso', '400.000,00', '240.000,00', '80.000,00', '80.000,00', '380.000,00'),
    g('Impuestos y Tasas', '520.000,00', '-.-', '520.000,00', '-.-', '420.000,00'),
    g('Honorarios', '300.000,00', '-.-', '-.-', '300.000,00', '250.000,00'),
    g('Otros Gastos', '280.000,00', '160.000,00', '-.-', '120.000,00', '300.000,00')];
  S.gas.tot = { tot: '7.800.000,00', costo: '5.500.000,00', comer: '1.200.000,00', admin: '1.100.000,00' };
  S.gas.totAnt = { tot: '6.550.000,00', costo: '4.600.000,00', comer: '1.000.000,00', admin: '950.000,00' };
  const iv = { ta: '7.100.000,00', tp: '2.600.000,00', pn: '4.500.000,00', pos: '10.050.000,00', neg: '8.650.000,00', res: '1.400.000,00' };
  S.inf.rows.forEach(r => { r.v = [iv[r.obj] || '', '']; });
  return S;
}
