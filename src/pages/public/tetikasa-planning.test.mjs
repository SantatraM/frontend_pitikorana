import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {renderToStaticMarkup} from 'react-dom/server'
import * as budget from '../../utils/tetikasaBudget.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const source=await read('./TetikasaDetailPage.tsx'),ast=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
const declarations={},wanted=['resourceType','resourceIcons','personsById','groupedResources','personName','civilDate'];let section
function visit(n){
 if(ts.isVariableDeclaration(n)&&wanted.includes(n.name.getText(ast)))declarations[n.name.getText(ast)]=n.initializer.getText(ast)
 if(ts.isJsxElement(n)&&n.openingElement.attributes.properties.some(a=>ts.isJsxAttribute(a)&&a.name.getText(ast)==='id'&&a.initializer&&ts.isStringLiteral(a.initializer)&&a.initializer.text==='tet-project-planning'))section=n.getText(ast)
 ts.forEachChild(n,visit)
}visit(ast);assert(section);assert.equal(Object.keys(declarations).length,wanted.length)
const component=`export function Planning({item,t,view='planning',canDecide=false,setItem=()=>{}}){const ProjectFinancialScope=()=>null;const {Users,Wrench,Package,Truck,MapPin,Layers,ClipboardList,WalletCards}=globalThis.__planning.icons;const {formatBudgetQuantity,formatBudgetAmount,formatBudgetTotal,calculateLineTotal}=globalThis.__planning.budget;${wanted.map(k=>'const '+k+'='+declarations[k]+';').join('\n')}return (${section})}`
const compiled=ts.transpileModule(component,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.replace(/^import .*react\/jsx-runtime.*$/m,'const _jsx=globalThis.__planning.runtime.jsx,_jsxs=globalThis.__planning.runtime.jsxs,_Fragment=globalThis.__planning.runtime.Fragment;')
globalThis.__planning={runtime,icons,budget}
const {Planning}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
async function dictionary(language){const s=ts.createSourceFile('dict.ts',await read('../../i18n/'+language+'.ts'),ts.ScriptTarget.Latest,true);let literal;function find(n){if(ts.isPropertyAssignment(n)&&n.name.getText(s)==='tetikasa')literal=n.initializer.getText(s);ts.forEachChild(n,find)}find(s);assert(literal);return(await import('data:text/javascript;base64,'+Buffer.from('export default '+literal).toString('base64'))).default}
const fr=await dictionary('fr'),mg=await dictionary('mg')
const render=(item,dict=fr,view='planning')=>renderToStaticMarkup(runtime.jsx(Planning,{item,view,t:key=>{assert(key.startsWith('tetikasa.'));const text=dict[key.slice(9)];assert.equal(typeof text,'string',key);return text}}))
const empty=()=>({actions:[],responsables:[],ressources:[],budget:[],total_budget_calcule:'0',devise:'MGA'})

test('actions : ordre et numéros préservés, descriptions complètes, responsable réel et dates',()=>{
 const item=empty();item.responsables=[{personne:{id:'person',nom:'NomResponsable',prenom:'PrénomResponsable'}}];item.actions=[{id:'a',ordre:3,titre:'Action première dans les données',description:'Description complète très longue '.repeat(20),id_responsable:'person',date_debut_prevue:'2026-12-01',date_fin_prevue:'2027-01-20'},{id:'b',ordre:1,titre:'Action suivante',description:'Texte final intégral',id_responsable:'missing'}]
 const html=render(item);assert(html.indexOf(item.actions[0].titre)<html.indexOf(item.actions[1].titre));assert(html.includes('03'));assert(html.includes('01'));assert(html.includes(item.actions[0].description));assert(html.includes('NomResponsable PrénomResponsable'));assert(html.includes(fr.noResponsibleProvided));assert(html.includes('2026-12-01'));assert(html.includes('2027-01-20'));assert.equal((html.match(/<li(?:\s|>)/g)||[]).length,2)
})
test('ressources : toutes les catégories et toutes les lignes, quantités exactes et unités non inventées',()=>{
 const item=empty(),types=['FITAOVANA_ZAVATRA','OLONA','TOERANA','FAHAIZA_MANAO','FITATERANA','HAFA','FITAOVANA_ZAVATRA','FITAOVANA_ZAVATRA'];item.ressources=types.map((type_ressource,i)=>({id:String(i),type_ressource,description:'Ressource '+i,quantite:i===1?null:'1234.001',unite:i===1?null:'unités réelles',observation:'Observation complète '+i}));const html=render(item)
 assert.equal((html.match(/class="tet-plan-resource"/g)||[]).length,8);for(const resource of item.ressources){assert(html.includes(resource.description));assert(html.includes(resource.observation));assert(html.includes('data-resource-type="'+resource.type_ressource+'"'))}
 assert(html.includes(budget.formatBudgetQuantity('1234.001')));assert(html.includes('unités réelles'));assert(!html.includes('0 unités'))
 const unknown=render({...empty(),ressources:[{id:'unknown',type_ressource:'HAFA',description:'Sans quantité ni unité',quantite:null,unite:null,observation:null}]});assert(!unknown.includes('0</p>'));assert(!unknown.includes('unité inventée'))
 const unitOnly=render({...empty(),ressources:[{id:'u',type_ressource:'HAFA',description:'Unité connue',quantite:null,unite:'journées',observation:null}]});assert(unitOnly.includes('— journées'))
})
test('budget : quatre colonnes, produits exacts sans arrondi et total officiel dans tfoot',()=>{
 const item={...empty(),devise:'EUR',total_budget_calcule:'0.30001',budget:[{id:'a',designation:'Ligne A',quantite:'3',prix_unitaire_estime:'0.10'},{id:'b',designation:'Ligne B',quantite:'0.001',prix_unitaire_estime:'0.01'}]},html=render(item)
 assert.equal((html.match(/<col class=/g)||[]).length,4);assert(html.includes('<tfoot>'));assert(!html.includes('tetikasa-budget-total'));assert(html.includes(budget.formatBudgetTotal(budget.calculateLineTotal('0.001','0.01'),'EUR')));assert(html.includes('<strong>'+budget.formatBudgetAmount(item.total_budget_calcule,'EUR')+'</strong>'));assert(!html.includes(' Ar'))
 const large=render({...item,total_budget_calcule:'9999999999999999.99'});assert(large.includes(budget.formatBudgetAmount('9999999999999999.99','EUR')))
})
test('FR/MG : catégories et libellés métier existants, états vides, panneau conservé avec hidden',()=>{
 for(const dict of [fr,mg]){const html=render(empty(),dict);for(const key of ['actions','resources','budget','noAction','noResource','noBudget'])assert(html.includes(dict[key]));const hidden=render(empty(),dict,'overview');assert(hidden.includes('hidden=""'))}
})
test('styles : seulement Préparation, grille adaptative et suppression du trait de chronologie sans troncature',async()=>{
 const css=await read('./TetikasaPlanning.css');for(const rule of css.replace(/\/\*[\s\S]*?\*\//g,'').split('}')){const selector=rule.split('{').at(-2);if(selector&&!selector.trim().startsWith('@'))assert(selector.includes('#tet-project-planning'),selector)}
 assert(css.includes('repeat(3,minmax(0,1fr))'));assert(css.includes('repeat(2,minmax(0,1fr))'));assert(css.includes('@media(max-width:650px)'));assert(css.includes('grid-template-columns:1fr'));assert(css.includes('overflow-x:auto'));assert(css.includes('content:none'));assert(!/line-clamp|max-height|text-overflow/.test(css));assert(!/parseFloat|Number\(line|number\(line/.test(section))
})
