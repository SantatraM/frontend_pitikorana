import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import { jsx, jsxs } from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
async function dictionary(language) {
  const source = ts.createSourceFile('dictionary.ts', await read(`../../i18n/${language}.ts`), ts.ScriptTarget.Latest, true)
  let literal
  function visit(node) {
    if (ts.isPropertyAssignment(node) && node.name.getText(source) === 'tetikasaParticipation') literal = node.initializer.getText(source)
    ts.forEachChild(node, visit)
  }
  visit(source)
  assert(literal, 'Traductions absentes')
  return (await import(`data:text/javascript;base64,${Buffer.from(`export default ${literal}`).toString('base64')}`)).default
}
const source = await read('../../components/tetikasa/TetikasaParticipationSection.tsx')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  .split('\n').map(line => {
    if (!line.startsWith('import ')) return line
    if (line.includes('react/jsx-runtime')) return 'const _jsx=globalThis.__tetParticipation.jsx, _jsxs=globalThis.__tetParticipation.jsxs;'
    if (line.includes('lucide-react')) return 'const Banknote=()=>null, HandHelping=Banknote, MoreHorizontal=Banknote, Package=Banknote, Truck=Banknote, Wrench=Banknote;'
    if (line.includes('useLanguage')) return 'const useLanguage=()=>({t:globalThis.__tetParticipation.t});'
    if (line.includes('react-router-dom')) return 'const Link=({to,children})=>globalThis.__tetParticipation.jsx("a",{href:to,children});'
    if (line.includes('TononaPanel')) return 'const TononaPanel=()=>null;'
    if (line.includes('TetikasaUI')) return 'const useTetikasaUI=()=>({categories:globalThis.__tetParticipation.categories});'
    if (line.includes('.css')) return ''
    throw Error(`Import inattendu : ${line}`)
  }).join('\n')

test('FR/MG : cinq parcours réels, TONONA séparée et aucun montant fictif', async () => {
  const keys = []
  for (const language of ['fr', 'mg']) {
    const dict = await dictionary(language); keys.push(Object.keys(dict).sort())
    globalThis.__tetParticipation = { jsx, jsxs, categories: language==='fr'?'Choisissez votre forme de participation':'Safidio ny fomba handraisana anjara', t: key => {
      const value = key === 'tonona.create' ? 'TONONA' : dict[key.split('.').at(-1)]
      assert.equal(typeof value, 'string', key)
      return value
    } }
    const { TetikasaParticipationSection } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
    const html = renderToStaticMarkup(jsx(TetikasaParticipationSection, {project:{id:'projet-fixture'}}))
    assert.equal((html.match(/<a /g) ?? []).length, 5)
    assert.equal((html.match(/disabled=""/g) ?? []).length, 0)
    for (const label of ['Handray anjara', 'Lela-vola', 'Fitaovana / Zavatra', 'Asa / Fahaiza-manao', 'Fitaterana', 'Hafa', 'TONONA']) assert(html.includes(label))
    assert(html.includes(dict.receiptsUnknown))
    assert(!/<form\b|<input\b|\b[0-9]+\s*(Ar|MGA|%)/.test(html))
    assert(!/onClick|onSubmit|fetch\(|apiClient|fandraisan/i.test(source))
    assert.match(html, /tetikasa-participation-promise/)
  }
  assert.deepEqual(keys[0], keys[1]); delete globalThis.__tetParticipation
})

test('fiche existante : point d’entrée selon contrat serveur, besoins et budget exacts conservés', async () => {
  const detail = await read('./TetikasaDetailPage.tsx')
  assert.match(detail, /item\.participations_ouvertes && <TetikasaParticipationSection/)
  assert.match(detail, /item\.actions\.map/); assert.match(detail, /item\.ressources\.reduce/); assert.match(detail, /item\.budget\.map/)
  assert.match(detail, /key=\{resource\.id\}/); assert.match(detail, /key=\{line\.id\}/)
  assert.match(detail, /formatBudgetAmount\(item.total_budget_calcule, item.devise\)/)
  assert.match(detail, /formatBudgetTotal\(calculateLineTotal\(line.quantite, line.prix_unitaire_estime\), item.devise\)/)
})
