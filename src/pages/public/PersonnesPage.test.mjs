import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
const source = path => readFile(new URL(path, import.meta.url), 'utf8')
const url = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
const compile = code => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX } }).outputText
const messagesStub = url('export const vaovaoFr={};export const vaovaoMg={};export const tetiaranaFr={};export const tetiaranaMg={};export const cashFr={};export const cashMg={};export const financeFr={};export const financeMg={};')
const dictionaries = {}
for (const language of ['fr', 'mg']) {
  const compiled = compile(await source(`../../i18n/${language}.ts`)).replace(/from (["'])([^"']+)\1/g, () => `from ${JSON.stringify(messagesStub)}`)
  dictionaries[language] = (await import(url(compiled))).default
}
const roles = await import(url(compile(await source('../../types/auth.ts'))))
const deps = {
  react: url('export const useState=v=>globalThis.__peopleHarness.state(v);export const useEffect=(f,d)=>globalThis.__peopleHarness.effect(f,d);export const useMemo=f=>f();'),
  'react/jsx-runtime': url("export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment='fragment';"),
  'react-router-dom': url("export const Link='a';"),
  'lucide-react': url("export const Eye='icon',Search='icon',UsersRound='icon',Plus='icon',MoreHorizontal='icon',RotateCcw='icon',ChevronLeft='icon',ChevronRight='icon';"),
  '../../api/apiClient': url('export class ApiError extends Error{};'),
  '../../api/personnes': url('export const getPersonnes=(...args)=>globalThis.__peopleHarness.people(...args);'),
  '../../api/referentielsInscription': url('export const getElements=(...args)=>globalThis.__peopleHarness.references(...args);'),
  '../../hooks/useAuth': url('export const useAuth=()=>({user:globalThis.__peopleHarness.user});'),
  '../../hooks/useLanguage': url('export const useLanguage=()=>({t:globalThis.__peopleHarness.t});'),
  '../../types/auth': url(`export const isBusinessManagerRole=${roles.isBusinessManagerRole.toString()};`),
}
let compiled = compile(await source('./PersonnesPage.tsx')).replace(/import ['"][^'"]+\.css['"];?/g, '')
compiled = compiled.replace(/from (["'])([^"']+)\1/g, (_, quote, name) => { assert(deps[name], name); return `from ${JSON.stringify(deps[name])}` })
const { PersonnesPage } = await import(url(compiled))
const refs = [{ id: 'r', nom: 'Racine fixture', parent: null }, { id: 't', nom: 'Enfant fixture', parent: { id: 'r' } }, { id: 's', nom: 'Branche fixture', parent: { id: 't' } }]
const person = (n, extra = {}) => ({ id: `fixture-${n}`, nom: `Nom ${n}`, prenom: `Prénom ${n}`, nom_usage: null, autres_appellations: null, razambe: null, taranaka: null, sampana: null, ville: null, statut: null, ...extra })
function harness({ items = [], elements = refs, role = 'ADMIN', language = 'fr', fail = false } = {}) {
  const slots = [], calls = []; let cursor = 0; const pending = []
  const h = {
    user: role ? { compte: { role } } : null,
    t: key => key.split('.').reduce((value, part) => value?.[part], dictionaries[language]) ?? key,
    state(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value }] },
    effect(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((d, n) => d !== slots[i][n])) { slots[i] = deps; pending.push(fn) } },
    async people(...args) { calls.push(['people', args]); if (fail) throw Error('Fixture failure'); return { data: items } },
    async references(...args) { calls.push(['elements', args]); return { data: elements } },
  }
  const render = () => { globalThis.__peopleHarness = h; cursor = 0; return PersonnesPage() }
  const load = async () => { render(); pending.splice(0).forEach(fn => fn()); await new Promise(resolve => setImmediate(resolve)); return render() }
  return { render, load, calls, h }
}
function nodes(tree, type) {
  if (!tree) return []
  if (Array.isArray(tree)) return tree.flatMap(node => nodes(node, type))
  if (typeof tree !== 'object') return []
  if (typeof tree.type === 'function') return nodes(tree.type(tree.props), type)
  return [...(tree.type === type ? [tree] : []), ...nodes(tree.props?.children, type)]
}
function text(tree) {
  if (tree == null || typeof tree === 'boolean') return ''
  if (Array.isArray(tree)) return tree.map(text).join(' ')
  if (typeof tree !== 'object') return String(tree)
  if (typeof tree.type === 'function') return text(tree.type(tree.props))
  return text(tree.props?.children)
}
const rows = tree => nodes(nodes(tree, 'tbody')[0], 'tr')
test('données API dynamiques, UUID, champs et pagination initiale de huit lignes conservés', async () => {
  const data = Array.from({ length: 17 }, (_, n) => person(n, { ville: { nom: 'Commune fixture' }, photo: { url_photo: 'https://private.invalid/photo' }, contact: { email: 'private@example.invalid' } }))
  const h = harness({ items: data }); const tree = await h.load()
  assert.deepEqual(h.calls, [['people', []], ['elements', []]])
  assert.equal(rows(tree).length, 8); assert.equal(nodes(tree, 'th').length, 6)
  assert(text(rows(tree)[0]).includes('Nom 0')); assert(text(rows(tree)[0]).includes('Prénom 0')); assert(text(tree).includes('Commune fixture'))
  assert(nodes(tree, 'a').some(a => a.props.to === '/personnes/fixture-0'))
  assert(!text(tree).includes('private@example.invalid')); assert.equal(nodes(tree, 'img').length, 0)
})
test('recherche locale par nom, prénom, nom d’usage et appellation, sans nouvel appel API', async () => {
  const h = harness({ items: [person(1, { nom: 'Rabe', prenom: 'Élie', nom_usage: 'Anarana', autres_appellations: 'Tiana' }), person(2)] }); await h.load()
  for (const term of ['rabe', 'Élie', 'Anarana', 'Tiana']) {
    nodes(h.render(), 'input')[0].props.onChange({ target: { value: term } }); assert.equal(rows(h.render()).length, 1)
  }
  nodes(h.render(), 'input')[0].props.onChange({ target: { value: 'introuvable' } }); assert.equal(rows(h.render()).length, 0); assert.equal(h.calls.length, 2)
})
test('filtres hiérarchiques, réinitialisation des descendants et remise à zéro préservés', async () => {
  const h = harness({ items: [person(1, { razambe: { id: 'r', nom: 'Racine' }, taranaka: { id: 't', nom: 'Enfant' }, sampana: { id: 's', nom: 'Branche' } }), person(2)] }); await h.load()
  let selects = nodes(h.render(), 'select'); assert.equal(selects[1].props.disabled, true); assert.equal(selects[2].props.disabled, true)
  selects[0].props.onChange({ target: { value: 'r' } }); selects = nodes(h.render(), 'select'); assert.equal(selects[1].props.disabled, false); assert.equal(rows(h.render()).length, 1)
  selects[1].props.onChange({ target: { value: 't' } }); nodes(h.render(), 'select')[2].props.onChange({ target: { value: 's' } })
  nodes(h.render(), 'select')[0].props.onChange({ target: { value: '' } }); selects = nodes(h.render(), 'select'); assert.equal(selects[1].props.value, ''); assert.equal(selects[2].props.value, '')
  selects[0].props.onChange({ target: { value: 'r' } }); nodes(h.render(), 'button').find(b => b.props.className === 'admin-reset-filter').props.onClick()
  assert(nodes(h.render(), 'select').every(s => s.props.value === '')); assert.equal(rows(h.render()).length, 2); assert.equal(h.calls.length, 2)
})
test('pagination existante : pages, bornes, retour et recherche reviennent aux résultats attendus', async () => {
  const h = harness({ items: Array.from({ length: 17 }, (_, n) => person(n)) }); await h.load()
  const nav = () => nodes(h.render(), 'button').filter(b => b.props['aria-label'])
  assert.equal(nav()[0].props.disabled, true); nav()[1].props.onClick(); assert(text(rows(h.render())[0]).includes('Nom 8'))
  nav()[1].props.onClick(); assert.equal(rows(h.render()).length, 1); assert.equal(nav()[1].props.disabled, true)
  nav()[0].props.onClick(); assert.equal(rows(h.render()).length, 8)
  nodes(h.render(), 'input')[0].props.onChange({ target: { value: 'Nom' } }); assert(text(rows(h.render())[0]).includes('Nom 0')); assert.equal(h.calls.length, 2)
})
test('actions et rôles conservés sur tableau et cartes, sans menu métier ajouté', async () => {
  for (const role of ['MEMBRE', 'BUREAU_ZANAKA_AMPIELEZANA', 'ADMIN', 'PASTEUR', null]) {
    const h = harness({ items: [person(1)], role }); const tree = await h.load(); const links = nodes(tree, 'a')
    assert.equal(links.some(a => a.props.to === '/personnes/nouvelle'), Boolean(role))
    assert.equal(links.filter(a => a.props.to === '/personnes/fixture-1/modifier').length, ['ADMIN', 'PASTEUR'].includes(role) ? 2 : 0)
    assert.equal(nodes(tree, 'select').length, 3)
  }
})
test('statuts de vie : libellé réel conservé, badges neutres pour absence ou statut de compte', async () => {
  const values = ['Vivant', 'Décédé', 'Velona', 'Nodimandry', null, 'Actif', 'En attente']
  const h = harness({ items: values.map((value, n) => person(n, { nom: n === 4 ? 'Nom Décédé' : 'Nom', statut: value == null ? null : { id: String(n), libelle: value } })) }); const tree = await h.load()
  const badges = rows(tree).map(row => nodes(row, 'span').find(span => span.props.className?.includes('people-life-badge')))
  assert.deepEqual(badges.map(b => b.props.className.split(' ').at(-1)), ['people-life-living', 'people-life-deceased', 'people-life-living', 'people-life-deceased', 'people-life-neutral', 'people-life-neutral', 'people-life-neutral'])
  badges.forEach((b, n) => assert.equal(text(b), values[n] ?? '—'))
})
test('chargement, erreur et absence de résultat conservent leurs messages', async () => {
  const empty = harness(); assert.equal(empty.render().props['aria-busy'], 'true'); assert(nodes(empty.render(), 'p').some(p => p.props.role === 'status'))
  const tree = await empty.load(); assert(text(tree).includes(dictionaries.fr.admin.noPeople)); assert.equal(nodes(tree, 'table').length, 0)
  const failure = harness({ fail: true }); const failed = await failure.load(); assert.equal(nodes(failed, 'p').find(p => p.props.role === 'alert').props.children, dictionaries.fr.admin.peopleLoadError)
})
test('FR/MG : libellés existants réutilisés, noms longs et rattachements complets conservés', async () => {
  for (const language of ['fr', 'mg']) {
    const h = harness({ language, items: [person(1, { nom: 'Anarana lava '.repeat(12), razambe: { id: 'r', nom: 'Racine longue' }, taranaka: { id: 't', nom: 'Enfant long' }, sampana: { id: 's', nom: 'Branche longue' } })] }); const tree = await h.load()
    assert(text(tree).includes(dictionaries[language].admin.peopleMenu)); assert(text(tree).includes(dictionaries[language].admin.resetFilters)); assert(text(tree).includes('Racine longue / Enfant long / Branche longue'))
    assert(text(rows(tree)[0]).includes('Anarana lava '.repeat(12))); assert(nodes(tree, 'button').some(b => b.props['aria-current'] === 'page'))
  }
})
