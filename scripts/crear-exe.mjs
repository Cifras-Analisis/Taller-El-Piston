// Empaca la carpeta dist en un solo .exe. Uso: npm run exe (compila el juego antes).
// Usa el compilador de C# que ya trae Windows: no descarga nada.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..');
const dist = join(raiz, 'dist');
const salida = join(raiz, 'Taller El Piston.exe');
const csc = join(process.env.WINDIR || 'C:/Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
if (!existsSync(csc)) throw new Error('No se encontró el compilador de .NET Framework 4 (csc.exe). Este paso solo funciona en Windows.');

// Los .woff son copia de los .woff2 para navegadores viejos: Edge no los usa.
const archivos = readdirSync(dist, { recursive: true }).map((f) => join(dist, f)).filter((f) => statSync(f).isFile() && !f.endsWith('.woff'));
const lista = join(mkdtempSync(join(tmpdir(), 'taller-')), 'opciones.rsp');
writeFileSync(lista, [
  '/nologo', '/target:winexe', '/optimize+', '/codepage:65001', '/r:System.Windows.Forms.dll',
  `/win32icon:"${join(raiz, 'escritorio/icono.ico')}"`, `/out:"${salida}"`,
  ...archivos.map((f) => `/resource:"${f}","${relative(dist, f).replaceAll('\\', '/')}"`),
  `"${join(raiz, 'escritorio/Juego.cs')}"`,
].join('\r\n'));
execFileSync(csc, [`@${lista}`], { stdio: 'inherit' });
console.log(`Listo: ${salida} (${(statSync(salida).size / 1048576).toFixed(1)} MB, ${archivos.length} archivos adentro)`);
