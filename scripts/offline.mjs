import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { parse } from 'acorn'

const read = file => readFileSync('dist/' + file, 'utf8')
const assets = readdirSync('dist/assets')
const bundle = ext => {
  const files = assets.filter(file => extname(file) === ext)
  if (files.length !== 1) throw new Error('Для автономной версии ожидается один файл ' + ext)
  return read('assets/' + files[0])
}

let js = bundle('.js')
let css = bundle('.css')
let html = read('index.html').replace('<html lang="ru">', '<html lang="ru" data-standalone>').replace(/<link rel="preload"[^>]+>/g, '')
const types = { '.jpg': 'image/jpeg', '.avif': 'image/avif', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' }
for (const path of ['favicon.svg', ...assets.map(name => 'assets/' + name)]) {
  const type = types[extname(path)]
  if (!type) continue
  const uri = 'data:' + type + ';base64,' + readFileSync('dist/' + path).toString('base64')
  css = css.replaceAll('/' + path, uri)
  js = js.replaceAll('/' + path, uri)
  html = html.replaceAll('/' + path, uri)
}
const licenses = [
  'public/OFL.txt', 'node_modules/lucide-react/LICENSE', 'node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE', 'node_modules/scheduler/LICENSE', 'node_modules/react-router/LICENSE.md',
  'node_modules/react-router-dom/LICENSE.md', 'CREDITS.md',
].map(path => readFileSync(path, 'utf8')).join('\n\n')

js = js.replace(/<\/script/gi, '<\\/script')
const ast = parse(js, { ecmaVersion: 'latest', sourceType: 'module' })
if (ast.body.some(node => node.type === 'ImportDeclaration')) throw new Error('Не все модули встроены')
html = html
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/, () => '<script type="module">' + js + '</script>')
  .replace('</body>', () => '<template id="licenses">' + licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</template></body>')

if (!html.includes('<style>') || !html.includes('<script type="module">') ||
    /["'\x60(]\/assets\/[^"'\x60() ]+\.(ttf|avif|jpg|css|js)/.test(html)) throw new Error('В HTML остались внешние ресурсы')
writeFileSync('dist/Sloy.html', html)
console.log('Готово — dist/Sloy.html')
