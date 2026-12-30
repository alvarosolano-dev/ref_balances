# Referencing de Estados Contables

Página web para controlar las **sumas y cruces** de un juego de estados contables
(Situación Patrimonial, Resultados, Evolución del Patrimonio Neto, Flujo de Efectivo,
notas, anexo de bienes de uso, anexo de gastos e informe del auditor), según la
RT 54 de la FACPCE.

- Cada control es una resta que tiene que dar **cero**; si no, se pone en rojo.
- Los importes se manejan como **enteros de centavos**: no hay aritmética de coma
  flotante, así que no aparecen *centavos fantasmas*. Una cifra con más decimales
  de los que se presentan se marca en amarillo.
- Avisa si un **préstamo tomado** (pasivo) no está en actividades de financiación o
  un **préstamo otorgado** (activo) no está en actividades de inversión, incluso
  cuando el préstamo está escondido dentro de un rubro operativo.
- Pegado desde Word, vínculos automáticos, diferencias aclaradas, cruce con el
  referencing del año anterior (con coeficiente de reexpresión), impresión y
  exportación de controles a CSV.
- La pestaña **Ayuda** explica todo, con las fuentes.

## Publicar en GitHub Pages

1. Subí al repositorio todo el contenido de esta carpeta (`index.html`, `css/`, `js/`, este `README.md`, `.gitignore` y `.nojekyll`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Elegí la rama (por ejemplo `main`) y la carpeta `/ (root)`. Guardá.
4. En uno o dos minutos la página queda en `https://<tu-usuario>.github.io/<repositorio>/`.

No hace falta instalar nada ni compilar: son archivos estáticos. También funciona
abriendo `index.html` directamente en el navegador.

## Dónde quedan los datos

Todo se procesa en el navegador. No hay servidor ni base de datos y nada se envía
por internet. El trabajo en curso se guarda en el almacenamiento local del
navegador; para archivarlo usá **Guardar archivo** (descarga un `.json`).

**No subas al repositorio los `.json` de clientes.** El `.gitignore` incluido ya
ignora los archivos `.json` para evitarlo.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura de la página y texto de la ayuda |
| `css/estilos.css` | Estilos (incluye estilos de impresión) |
| `js/numeros.js` | Lectura y formato de importes en centavos enteros |
| `js/modelo.js` | Plantilla inicial y clasificación sugerida para el flujo de efectivo |
| `js/calculo.js` | Todos los controles de suma y de cruce |
| `js/app.js` | Pantallas, pegado desde Word, guardado, comparación con el año anterior |
| `js/ejemplo.js` | Balance de demostración inventado |

## Fuentes

Ver la sección **Fuentes** de la ayuda. Principalmente: RT 54 (t.o. RT 59 y
modificatorias) de la FACPCE, la guía de controles formales del CPCE Salta, las
fichas del CPCE Santa Fe (Cámara II) sobre redondeo e información comparativa, y
artículos de Orieta y Oubiña sobre el EEPN y el Estado de Flujo de Efectivo.

La herramienta controla aritmética y coherencia; no reemplaza el juicio
profesional ni los demás procedimientos de auditoría.
