import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
const raiz = join(import.meta.dirname, '..');
const paginas = [...readdirSync(raiz).filter((f) => f.endsWith('.html')), ...readdirSync(join(raiz, 'casos')).map((f) => `casos/${f}`)];

for (const p of paginas) {
  const html = readFileSync(join(raiz, p), 'utf8');
  test(`${p}: los enlaces internos existen`, () => {
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(url)) continue;
      const [ruta, ancla] = url.split('#');
      const destino = ruta ? join(raiz, dirname(p), ruta) : join(raiz, p);
      assert.ok(existsSync(destino), `falta ${url}`);
      if (ancla) assert.match(readFileSync(destino, 'utf8'), new RegExp(`id="${ancla}"`), `falta el ancla ${url}`);
    }
  });
  test(`${p}: no publica direcciones internas, teléfono ni nombres reservados`, () => {
    assert.doesNotMatch(html, /\b(192\.168|10\.\d+|172\.(1[6-9]|2\d|3[01]))\.\d+|\+52|forrajes|vigia|mimir|ac_?dc|muninn|olimpo|andvari|yata/i);
  });
}

const textos = [...paginas, ...['js', 'react', 'ejemplos'].flatMap((d) => readdirSync(join(raiz, d)).filter((f) => /\.(js|jsx|py)$/.test(f) && f !== 'datos.bundle.js').map((f) => `${d}/${f}`))];
test('ningún producto, insumo, importe ni volumen puede confundirse con datos reales', () => {
  for (const f of textos) {
    const t = readFileSync(join(raiz, f), 'utf8');
    assert.doesNotMatch(t, /caballo|\bgallos?\b|engorda|ponedora|\bcerdos?\b|borrego|conejo|\bpollos?\b|\bma[ií]z\b|sorgo|\bsoya\b|\bavena\b|mostrador|mayoreo|300 mil|297 mil|634/i, f);
    assert.doesNotMatch(t, /\$\s?\d|currency|MXN/, `${f}: importe en dinero`);
  }
});

test('los módulos tampoco contienen nombres reservados ni direcciones internas', () => {
  for (const f of readdirSync(join(raiz, 'js'))) assert.doesNotMatch(readFileSync(join(raiz, 'js', f), 'utf8'), /192\.168|rtsp:|forrajes|vigia|mimir|ac_?dc|muninn|olimpo|andvari|yata/i, f);
});
