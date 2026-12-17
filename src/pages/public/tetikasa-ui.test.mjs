import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {renderToStaticMarkup} from 'react-dom/server'
import {formatBudgetAmount} from '../../utils/tetikasaBudget.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const source=await read('../../components/tetikasa/TetikasaUI.tsx')
const ast=ts.createSourceFile('ui.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
const literals={}
function visit(n){if(ts.isVariableDeclaration(n)&&['fr','mg'].includes(n.name.getText(ast)))literals[n.name.getText(ast)]=n.initializer.getText(ast);ts.forEachChild(n,visit)}visit(ast)
const dictionary=async lang=>(await import('data:text/javascript;base64,'+Buffer.from('export default '+literals[lang]).toString('base64'))).default
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('react/jsx-runtime'))return 'const {_jsx,_jsxs}={_jsx:globalThis.__tetUI.runtime.jsx,_jsxs:globalThis.__tetUI.runtime.jsxs};'
 if(line.includes("from 'react'"))return 'const {useState,useEffect}=globalThis.__tetUI.React;'
 if(line.includes('lucide-react'))return 'const {ArrowDownToLine,ArrowRight,Gift,ImageOff,Info,Layers,Target,Wallet}=globalThis.__tetUI.icons;'
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__tetUI.language});'
 if(line.includes('api/tetikasaDelivery'))return 'const getDelivery=()=>{throw Error("Network forbidden in local UI checks")},getDeliveryFile=getDelivery,getTransparency=getDelivery;'
 if(line.includes('tetikasaBudget'))return 'const {formatBudgetAmount}=globalThis.__tetUI;'
 if(line.includes('.css'))return ''
 throw Error('Unexpected import '+line)
}).join('\n')
globalThis.__tetUI={React,runtime,icons,formatBudgetAmount,language:'fr'}
const ui=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
const render=(Component,props)=>renderToStaticMarkup(runtime.jsx(Component,props))
test('UI FR/MG : parité complète, textes non vides et distinction promesse/réception',async()=>{
 const fr=await dictionary('fr'),mg=await dictionary('mg');assert.deepEqual(Object.keys(fr).sort(),Object.keys(mg).sort())
 for(const dict of [fr,mg])for(const text of Object.values(dict))assert.equal(typeof text,'string'),assert(text.trim())
 assert(fr.promiseHelp.includes('promesse'));assert(mg.promiseHelp.includes('fampanantenana'))
 for(const lang of ['fr','mg']){globalThis.__tetUI.language=lang;const html=render(ui.ParticipationGuide,{});const dict=lang==='fr'?fr:mg;assert(html.includes(dict.promiseHelp));assert(html.includes(dict.materialHelp));assert(!/<form|<input/.test(html))}
})
test('synthèse rendue : grands décimaux exacts et devises/périmètres séparés sans calcul client',()=>{
 globalThis.__tetUI.language='fr'
 const groups=[{projets:2,budget:'9999999999999999.99',monetaire_affecte:'1234567890123456.78',non_monetaire_affecte:'0.01',perimetre_financier:'EGLISE',devise:'MGA'},{projets:1,budget:'123.45',monetaire_affecte:'12.34',non_monetaire_affecte:'5.67',perimetre_financier:'ZA',devise:'EUR'}]
 const html=render(ui.ProjectSummary,{data:{groupes:groups}})
 for(const group of groups){assert(html.includes(group.perimetre_financier));assert(html.includes(group.devise));for(const key of ['budget','monetaire_affecte','non_monetaire_affecte'])assert(html.includes(formatBudgetAmount(group[key],group.devise)))}
 assert.equal((html.match(/tet-ui-scope-summary/g)||[]).length,2)
 assert(!/parseFloat|parseInt|reduce\(/.test(source))
})
test('indicateurs rendus : absence distincte de zéro, pourcentage officiel conservé',()=>{
 const absent=render(ui.Progress,{value:null,label:'Physique'});assert(absent.includes('Information indisponible'));assert(!absent.includes('role="meter"'));assert(!absent.includes('0 %'))
 const zero=render(ui.Progress,{value:'0',label:'Physique'});assert(zero.includes('0 %'));assert(zero.includes('role="meter"'))
 const exact=render(ui.Progress,{value:'37.5000',label:'Physique'});assert(exact.includes('37.5000 %'));assert(exact.includes('width:37.5%'))
})
test('documents : galerie et vignette excluent les justificatifs ; CSS locale et responsive',async()=>{
 const panel=await read('../../components/tetikasa/TetikasaDelivery.tsx'),css=await read('../../components/tetikasa/TetikasaUI.css')
 assert.match(source,/categorie!==\s*'JUSTIFICATIF'/);assert.match(source,/getDeliveryFile\(p.id\)/);assert.match(source,/URL.revokeObjectURL/)
 assert.match(panel,/\['AVANT','PENDANT','APRES'\]/);assert.match(panel,/categorie==='JUSTIFICATIF'/)
 assert(css.includes('@media(max-width:650px)'));assert(css.includes('@media(max-width:1100px)'));assert(css.includes('overflow-x:auto'));assert(css.includes('min-height:44px'))
 assert(!/(^|})\s*(body|:root|\.sidebar|\.app-header)\b/.test(css));assert(css.includes('.tet-ui [hidden]'))
})
test('navigation et droits : panneaux montés, engagements figés et validations indépendantes conservés',async()=>{
 const detail=await read('./TetikasaDetailPage.tsx'),tonona=await read('../../components/tetikasa/TononaPanel.tsx'),finance=await read('./TetikasaParticipationsPage.tsx'),cash=await read('./TetikasaCashPage.tsx')
 for(const view of ['overview','planning','participation','delivery'])assert(detail.includes(`hidden={view!=='${view}'}`))
 assert.match(tonona,/item.peut_modifier/);assert.match(tonona,/item.peut_annuler/);assert.match(tonona,/date_prevue/)
 assert.match(cash,/effectivePayer\(j.id_paiement\)!==user\?\.personne.id/)
 assert.match(finance,/disabled=\{!context.comptes_reception.some/)
 for(const page of [finance,cash])assert.match(page,/type="password"/)
})
