import {participationRecordsFr,participationRecordsMg} from '../../components/tetikasa/participationDisplay.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import { isDecimalWithin, calculateLineTotal, calculateBudgetTotal, formatBudgetTotal, formatBudgetAmount } from '../../utils/tetikasaBudget.ts'
import { validateCreation } from './tetikasaCreateValidation.ts'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
test('bornes SQL communes : partie entière, échelle, signe, zéro et zéros initiaux', () => {
  assert(isDecimalWithin('999999999.999', 12, 3, true))
  assert(isDecimalWithin('9999999999999999.99', 18, 2, false))
  assert(isDecimalWithin('000000000000.001', 12, 3, true))
  assert(isDecimalWithin('0', 18, 2, false))
  for (const value of ['1000000000', '0.0001', '0', '-1', '1e3']) assert(!isDecimalWithin(value, 12, 3, true))
  for (const value of ['10000000000000000', '0.001', '-1']) assert(!isDecimalWithin(value, 18, 2, false))
})

test('totaux exacts partagés : fraction de centime, grands montants et absence d’arrondi', () => {
  assert.equal(formatBudgetTotal(calculateLineTotal('0.001', '0.01')), '0,00001 Ar')
  assert.equal(formatBudgetAmount('9999999999999999.99'), '9 999 999 999 999 999,99 Ar')
  const max = calculateLineTotal('999999999.999', '9999999999999999.99')
  assert.equal(max, 999999999998999999000000000001n)
  const rows = [{ quantite: '3', prix_unitaire_estime: '0.10' }, { quantite: '0.001', prix_unitaire_estime: '0.01' }]
  assert.equal(formatBudgetTotal(calculateBudgetTotal(rows)), '0,30001 Ar')
  assert.equal(formatBudgetAmount('0.3000100000'), '—') // Invalid scale is not silently rounded.
  assert.equal(formatBudgetAmount('0.30001'), formatBudgetTotal(calculateBudgetTotal(rows)))
  assert.equal(formatBudgetTotal(calculateLineTotal('0', '1')), '—')
  assert.equal(formatBudgetTotal(0n, 'EUR'), '0 EUR')
})

test('création : mêmes limites SQL pour ressources et lignes budgétaires', () => {
  const form = { general: { titre: 'Projet', description: '', raison: '', objectif: '', beneficiaires: '', lieu: '', lieuUnknown: true, debut: '', fin: '' }, responsables: [], actions: [], resources: [], budget: [] }
  assert.equal(validateCreation({ ...form, budget: [{ designation: 'Ligne', quantite: '999999999.999', prix: '9999999999999999.99' }] }, 'BROUILLON'), null)
  for (const [quantite, prix] of [['1000000000', '1'], ['1', '10000000000000000'], ['0.0001', '1']]) {
    assert.equal(validateCreation({ ...form, budget: [{ designation: 'Ligne', quantite, prix }] }, 'BROUILLON').code, 'budget')
  }
  assert.equal(validateCreation({ ...form, resources: [{ type: 'OLONA', description: 'Aide', quantite: '1000000000', unite: '', observation: '' }] }, 'BROUILLON').code, 'resources')
})

test('fiche et éditeur utilisent le même calcul exact, sans multiplication flottante du budget', async () => {
  const detail = await read('./TetikasaDetailPage.tsx'), editor = await read('../../components/tetikasa/TetikasaBudgetEditor.tsx')
  assert.match(detail, /formatBudgetTotal\(calculateLineTotal\(line.quantite, line.prix_unitaire_estime\), item.devise\)/)
  assert.match(detail, /formatBudgetAmount\(item.total_budget_calcule, item.devise\)/)
  assert(!detail.includes('number(line.quantite) *'))
  assert.match(editor, /calculateLineTotal, formatBudgetTotal as formatMGA/)
})

test('contrat API principal : révision exacte envoyée avec le patch', async () => {
  const compiled = ts.transpileModule(await read('../../api/tetikasa.ts'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
    .replace("import { apiClient } from './apiClient';", 'const apiClient = globalThis.__tetikasaMock;')
  const calls = []
  globalThis.__tetikasaMock = async (...args) => { calls.push(args); return { success: true } }
  try {
    const api = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
    await api.updateTetikasa('p', { titre: 'Local' }, '2026-12-08T10:00:00.000001Z')
    assert.deepEqual(calls, [['/api/tetikasa/p', { method: 'PUT', body: { titre: 'Local', revision: '2026-12-08T10:00:00.000001Z' } }]])
  } finally { delete globalThis.__tetikasaMock }
})

globalThis.__draftResourceCopy={participationRecordsFr,participationRecordsMg}
const jsx = (type, props) => ({ type, props: props ?? {} })
const compiled = ts.transpileModule(await read('./TetikasaEditPage.tsx'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  .split('\n').map(line => {
    if (!line.startsWith('import ')) return line
    if (line.includes('participationDisplay')) return 'const {participationRecordsFr,participationRecordsMg}=globalThis.__draftResourceCopy;'
    if (line.includes('react/jsx-runtime')) return 'const _jsx=globalThis.__editHarness.jsx, _jsxs=_jsx;'
    if (line.includes("from 'react'")) return 'const useState=(...a)=>globalThis.__editHarness.state(...a), useEffect=(...a)=>globalThis.__editHarness.effect(...a), useMemo=f=>f(), useRef=v=>({current:v});'
    if (line.includes('react-router-dom')) return 'const Link="a", useParams=()=>({id:"p"}), useNavigate=()=>globalThis.__editHarness.navigate;'
    if (line.includes('lucide-react')) return 'const CalendarDays="icon", FileText="icon", MapPin="icon", Target="icon";'
    if (line.includes('api/apiClient')) return 'const ApiError=globalThis.__editHarness.ApiError;'
    if (line.includes('api/tetikasa')) return 'const getTetikasa=(...a)=>globalThis.__editHarness.load(...a), updateTetikasa=(...a)=>globalThis.__editHarness.save(...a);'
    if (line.includes('hooks/useAuth')) return 'const useAuth=()=>({user:{compte:{role:"ADMIN"}}});'
    if (line.includes('TetikasaDraftEditText')) return 'const useDraftEditText=()=>({general:"General",responsibles:"Responsibles",actions:"Actions",resources:"Resources",budget:"Budget",tabs:"Tabs",unsaved:"Unsaved"});'
    if (line.includes('useUnsavedDraftWarning')) return 'const useUnsavedDraftWarning=()=>{};' // The real warning hook is exercised in tetikasa-manual-observations.test.mjs.
    if (line.includes('hooks/useLanguage')) return 'const useLanguage=()=>({t:globalThis.__editHarness.t});'
    for (const name of ['TetikasaResponsablesEditor', 'TetikasaActionsEditor', 'TetikasaRessourcesEditor', 'TetikasaBudgetEditor']) if (line.includes(name)) return `const ${name}="${name}";`
    if (line.includes('TetikasaUI')) return 'const ModuleHeading="header";'
    if (line.includes('.css')) return ''
    throw Error(`Unexpected import: ${line}`)
  }).join('\n')
function nodes(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap(x => nodes(x, type))
  if (!tree || typeof tree !== 'object') return []
  return [...(tree.type === type ? [tree] : []), ...nodes(tree.props?.children, type)]
}

test('formulaire principal : conserve saisie/révision sur conflit ; ne reprend pas une révision masquant un changement distant', async () => {
  for (const remoteChanged of [true, false]) {
    const slots=[], effects=[], calls=[]; let cursor=0
    const fixture={id:'p',titre:'Initial',description:null,raison:null,objectif:null,beneficiaires:null,lieu:null,lieu_non_defini:false,date_debut_prevue:null,date_fin_prevue:null,statut:{code:'DRAFITRA'},revision:'2026-12-08T10:00:00.000001Z'}
    class FakeApiError extends Error { status=409 }
    const h={jsx,ApiError:FakeApiError,t:k=>k,navigate:()=>calls.push('navigate'),load:async()=>({data:fixture}),save:async(...a)=>{calls.push(a);if(remoteChanged)throw new FakeApiError('conflit')},state(v){const i=cursor++;if(!(i in slots))slots[i]=v;return[slots[i],n=>{slots[i]=typeof n==='function'?n(slots[i]):n}]},effect(fn,deps){const i=cursor++;if(!slots[i]||deps.some((d,n)=>d!==slots[i][n])){slots[i]=deps;effects.push(fn)}}}
    globalThis.__editHarness=h
    const page=await import(`data:text/javascript;base64,${Buffer.from(compiled+`\n// ${remoteChanged}`).toString('base64')}`)
    const render=()=>{cursor=0;return page.TetikasaEditPage()}
    render();effects.splice(0).forEach(fn=>fn());await new Promise(r=>setImmediate(r))
    nodes(render(),'input').find(x=>x.props.required).props.onChange({target:{value:'Saisie locale'}})
    nodes(render(),'TetikasaBudgetEditor')[0].props.onUpdated({...fixture,titre:remoteChanged?'Titre distant':'Initial',revision:'2026-12-08T10:00:00.000002Z'})
    const oldConsoleError=console.error
    try { console.error=()=>{};nodes(render(),'form')[0].props.onSubmit({preventDefault(){}});await new Promise(r=>setImmediate(r)) } finally { console.error=oldConsoleError }
    assert.deepEqual(calls[0],['p',{titre:'Saisie locale'},remoteChanged?fixture.revision:'2026-12-08T10:00:00.000002Z'])
    assert.equal(nodes(render(),'input').find(x=>x.props.required).props.value,'Saisie locale')
    if(remoteChanged){assert.equal(nodes(render(),'p').find(x=>x.props.role==='alert').props.children,'tetikasa.conflict');assert.equal(calls.length,1)}
    else assert.equal(calls[1],'navigate')
  }
  delete globalThis.__editHarness
})

test('cinq panneaux montés : saisie et dirty conservés en changeant d’onglet, texte source intact',async()=>{
 const slots=[],effects=[];let cursor=0;const source='Tables d’étude : 4\nChaises : vingt — description libre',fixture={id:'p',titre:'Initial',description:null,raison:null,objectif:null,beneficiaires:null,lieu:null,lieu_non_defini:false,date_debut_prevue:null,date_fin_prevue:null,statut:{code:'DRAFITRA'},revision:'r1',ressources_source_soso:source}
 const h={jsx,ApiError:Error,t:k=>k,navigate(){},load:async()=>({data:fixture}),save:async()=>{throw Error('No write')},state(v){const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return[slots[i],n=>slots[i]=typeof n==='function'?n(slots[i]):n]},effect(f,deps){const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i][n])){slots[i]=deps;effects.push(f)}}};globalThis.__editHarness=h
 const page=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`),render=()=>{cursor=0;return page.TetikasaEditPage()};render();effects.splice(0).forEach(f=>f());await new Promise(r=>setImmediate(r));nodes(render(),'input').find(n=>n.props.required).props.onChange({target:{value:'Titre non enregistré'}})
 let tree=render();const editors=['TetikasaResponsablesEditor','TetikasaActionsEditor','TetikasaRessourcesEditor','TetikasaBudgetEditor'];for(const name of editors)assert.equal(nodes(tree,name).length,1)
 nodes(tree,'TetikasaActionsEditor')[0].props.onDirtyChange(true);tree=render();const tabs=nodes(tree,'button').filter(n=>n.props.role==='tab');assert.equal(tabs.length,5)
 for(const tab of tabs){tab.props.onClick();tree=render();assert.equal(nodes(tree,'div').filter(n=>n.props.role==='tabpanel').length,5);assert.equal(nodes(tree,'div').filter(n=>n.props.role==='tabpanel'&&!n.props.hidden).length,1);assert.equal(nodes(tree,'input').find(n=>n.props.required).props.value,'Titre non enregistré');for(const name of editors)assert.equal(nodes(tree,name).length,1)}
 assert(nodes(tree,'span').some(n=>n.props.className==='tet-draft-dirty'));assert(nodes(tree,'div').some(n=>n.props.children===source));assert.equal(nodes(tree,'TetikasaBudgetEditor')[0].props.presentation,'table');assert.equal(nodes(tree,'TetikasaRessourcesEditor')[0].props.compact,true);delete globalThis.__editHarness
})
