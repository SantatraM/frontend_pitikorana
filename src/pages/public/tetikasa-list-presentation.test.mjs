import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {Link,MemoryRouter} from 'react-router-dom'
import {renderToStaticMarkup} from 'react-dom/server'
import * as model from '../../components/tetikasa/tetikasaListData.ts'
import {trustFr,trustMg} from '../../components/tetikasa/tetikasaTrustText.ts'
import {formatBudgetAmount} from '../../utils/tetikasaBudget.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const page=(items,total,page=1)=>({items,pagination:{page,total,limit:20},groupes:[]})

test('catalogue autorisé complet avant filtre : toutes les pages, sans agrégation financière',async()=>{
 const items=Array.from({length:23},(_,i)=>({id:String(i),statut:'MISOKATRA',cloture_etat:i===22?'CLOTURE':'OUVERT',realisation_etat:i===21?'TERMINE':'EN_COURS'})),queries=[]
 const result=await model.collectProjectPages(async q=>{queries.push(q.toString());return q.get('page')==='1'?page(items.slice(0,20),23):page(items.slice(20),23,2)})
 assert.deepEqual(queries,['page=1','page=2']);assert.equal(result.items.length,23)
 assert.equal(result.items.filter(p=>model.matchesProjectFilter(p,'finished')).length,1)
 assert.equal(result.items.filter(model.isListedProjectOpen).length,22)
 assert.equal(result.items.filter(p=>model.matchesProjectFilter(p,'open')).some(p=>p.id==='22'),false)
})
test('catalogue incomplet/changeant : erreur explicite, aucune fausse liste vide',async()=>{
 await assert.rejects(model.collectProjectPages(async()=>page([{id:'unique'}],2)),/Incomplete/)
 let n=0;await assert.rejects(model.collectProjectPages(async()=>++n===1?page(Array.from({length:20},(_,id)=>({id})),21):page([{id:20}],22,2)),/changed/)
})
test('filtres : fermeture, réalisation et statut administratif distincts ; préparation de clôture encore ouverte',()=>{
 const row={statut:'MISOKATRA',cloture_etat:'PREPARATION',realisation_etat:'NON_COMMENCE'}
 assert(model.isListedProjectOpen(row));assert(!model.matchesProjectFilter(row,'finished'))
 assert(!model.isListedProjectOpen({...row,cloture_etat:'CLOTURE'}))
 assert(model.matchesProjectFilter({...row,realisation_etat:'TERMINE'},'finished'))
 assert(model.matchesProjectFilter({statut:'DRAFITRA',cloture_etat:'OUVERT',realisation_etat:'NON_COMMENCE'},'notOpen'))
 assert(!model.matchesProjectFilter({...row,cloture_etat:'CLOTURE'},'notOpen'))
 assert(!model.matchesProjectFilter(undefined,'open'));assert(model.matchesProjectFilter(undefined,'all'))
})

const source=await read('../../components/tetikasa/TetikasaListPresentation.tsx')
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__listUI.runtime.jsx,_jsxs=globalThis.__listUI.runtime.jsxs,_Fragment=globalThis.__listUI.runtime.Fragment;'
 if(line.includes("from 'react'"))return 'const {useState}=globalThis.__listUI.React;'
 if(line.includes('react-router-dom'))return 'const {Link}=globalThis.__listUI;'
 if(line.includes('lucide-react'))return 'const '+line.match(/import (\{.*\})/)[1]+'=globalThis.__listUI.icons;'
 if(line.includes('hooks/useLanguage'))return 'const useLanguage=()=>({language:globalThis.__listUI.language});'
 if(line.includes('tetikasaBudget'))return 'const {formatBudgetAmount}=globalThis.__listUI;'
 if(line.includes("'./TetikasaUI'"))return 'const Progress=()=>null;'
 if(line.includes("'./TetikasaDelivery'"))return 'const useDeliveryText=()=>({CLOTURE:"Nakatona",NON_COMMENCE:"Non commencé",EN_COURS:"En cours",TERMINE:"Vita"});'
 if(line.includes("'./tetikasaTrustText'"))return 'const {trustFr,trustMg}=globalThis.__listUI;'
 if(line.includes("'./tetikasaListData'"))return 'const {listFr,listMg}=globalThis.__listUI.model;'
 if(line.includes('.css'))return ''
 throw Error('Unexpected import '+line)
}).join('\n')
globalThis.__listUI={React,runtime,icons,Link,model,trustFr,trustMg,formatBudgetAmount,language:'fr'}
const ui=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
const render=(Component,props)=>renderToStaticMarkup(runtime.jsx(MemoryRouter,{children:runtime.jsx(Component,props)}))
test('FR/MG : parité et textes exacts de la référence, sans langue imposée',()=>{
 assert.deepEqual(Object.keys(model.listFr).sort(),Object.keys(model.listMg).sort())
 for(const d of [model.listFr,model.listMg])for(const text of Object.values(d))assert.equal(typeof text,'string'),assert(text.trim())
 assert.equal(model.listMg.subtitle,'Ity pejy ity dia mampiseho ny tetikasan’ny fiangonana sy ny fomba ahafahan’ny mpikambana manohana azy.')
 for(const language of ['fr','mg']){globalThis.__listUI.language=language;const c=language==='fr'?model.listFr:model.listMg;const html=render(ui.ListEducation,{});assert(html.includes(c.workHelp));assert(html.includes(c.promiseNote));assert(html.includes(c.remember))}
})
test('indicateurs : un seul groupe sélectionné, quatre valeurs exactes, périmètre nul conservé',()=>{
 globalThis.__listUI.language='fr'
 const groups=[{projets:3,budget:'9999999999999999.99',monetaire_affecte:'1234567890123456.78',non_monetaire_affecte:'20.00001',devise:'MGA',perimetre_financier:null},{projets:2,budget:'987.65',monetaire_affecte:'12.34',non_monetaire_affecte:'0.01',devise:'EUR',perimetre_financier:'ZA'}]
 const html=render(ui.ListIndicators,{data:{groupes:groups}})
 assert.equal((html.match(/class="tet-list-metric /g)||[]).length,4);assert(html.includes(model.listFr.unassigned));assert(html.includes('ZA · EUR'))
 for(const key of ['budget','monetaire_affecte','non_monetaire_affecte'])assert(html.includes(formatBudgetAmount(groups[0][key],'MGA')))
 assert(!html.includes(formatBudgetAmount(groups[1].budget,'EUR')));assert(html.includes(model.listFr.count));assert(!html.includes('Projets en cours'))
})
test('panneaux : quatre actions sans opération fictive, liste partielle explicite, aucun besoin inventé',()=>{
 const html=render(ui.ListParticipation,{onChoose(){}});assert.equal((html.match(/class="tet-list-action /g)||[]).length,4)
 assert(html.includes('Fanomezana hafa'));assert(html.includes(model.listFr.otherHelp));assert(html.includes('TONONA'));assert.equal((html.match(/<button/g)||[]).length,3);assert.equal((html.match(/<a /g)||[]).length,1);assert(html.includes('href="/tetikasa/participations?tahirim=1"'));assert(html.includes('Fanomezana ampitokisana'));assert(source.includes("onChoose('promise')"));assert(!/<form|<input/.test(html))
 const projects=Array.from({length:4},(_,i)=>({id:String(i),titre:'Projet '+i}))
 const open=render(ui.ListOpenProjects,{projects,onViewAll(){}});assert.equal((open.match(/tet-list-open-dot/g)||[]).length,3);assert(open.includes('3 / 4'));assert(open.includes(model.listFr.unavailable));assert(!open.includes('0 Ar'))
})
test('raccordement et portée CSS : conteneur blanc, six colonnes, noms lisibles, aucun style des autres écrans',async()=>{
 const list=await read('./TetikasaListPage.tsx'),css=await read('../../components/tetikasa/TetikasaListPresentation.css')
 assert(list.includes('tet-ui tet-list-page'));assert(list.includes('collectProjectPages'));assert(list.includes('isListedProjectOpen'));assert(list.includes('isBusinessManagerRole(user.compte.role)'))
 const navigation=await read('../../components/tetikasa/TetikasaNavigation.tsx');assert(list.includes('<TetikasaSpaceLinks'));
 for(const path of ['/tetikasa/mangarahara/projets','/tetikasa/finances','/tetikasa/tononako','/tetikasa/participations','/tetikasa/participations/gestion'])assert(navigation.includes(path))
 assert(css.includes('background:#fff'));assert(css.includes('63fr'));assert(css.includes('37fr'));assert(css.includes('table-layout:fixed'));assert(css.includes('word-break:normal'));assert(css.includes('width:31%'));assert(css.includes('min-width:620px'))
 assert(!/parseFloat|decimalToScaled|calculateBudgetTotal/.test(source+list));assert(!/\.sidebar|\.app-header|(^|})\s*body\b/.test(css))
 for(const rule of css.replace(/\/\*[\s\S]*?\*\//g,'').split('}')){const selector=rule.split('{').at(-2);if(selector&&!selector.trim().startsWith('@'))assert(selector.trim().startsWith('.tet-'),selector)}
})

test('quatre parcours : trois sélecteurs conservés, lien direct du don en confiance sans sélection',()=>{
 const calls=[],tree=ui.ListParticipation({onChoose:path=>calls.push(path)}),children=tree.props.children.flat(Infinity),buttons=children.filter(n=>n?.type==='button'),link=children.find(n=>n?.type===Link)
 assert.equal(buttons.length,3);buttons.forEach(b=>b.props.onClick());assert.deepEqual(calls,['money','other','promise']);assert.equal(link.props.to,'/tetikasa/participations?tahirim=1');assert.equal(link.props.onClick,undefined)
})
