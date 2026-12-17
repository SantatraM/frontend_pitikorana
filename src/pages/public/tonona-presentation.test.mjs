import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {renderToStaticMarkup} from 'react-dom/server'
import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget.ts'
const h={runtime,icons,language:'fr',formatBudgetAmount,formatBudgetQuantity};globalThis.__tononaView=h
const source=await readFile(new URL('../../components/tetikasa/TononaPresentation.tsx',import.meta.url),'utf8')
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__tononaView.runtime.jsx,_jsxs=globalThis.__tononaView.runtime.jsxs,_Fragment=globalThis.__tononaView.runtime.Fragment;'
 if(line.includes('lucide-react'))return 'const {'+line.match(/\{([^}]+)\}/)[1]+'}=globalThis.__tononaView.icons;'
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__tononaView.language,t:k=>k});'
 if(line.includes('TetikasaUI'))return 'const ProjectPhoto=({id})=>globalThis.__tononaView.runtime.jsx("span",{"data-photo":id});'
 if(line.includes('TetikasaFunding'))return 'const TetikasaFunding=({id})=>globalThis.__tononaView.runtime.jsx("span",{"data-indicators":id});'
 if(line.includes('tetikasaBudget'))return 'const {formatBudgetAmount,formatBudgetQuantity}=globalThis.__tononaView;'
 throw Error('Import non préparé '+line)
}).join('\n')
const p=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')),render=(C,props)=>renderToStaticMarkup(runtime.jsx(C,props))
test('M5 : parité FR/MG, cinq radios, sélection et conseils sans expiration automatique',()=>{
 assert.deepEqual(Object.keys(p.tononaViewFr),Object.keys(p.tononaViewMg));const natures=['LELA_VOLA','FITAOVANA_ZAVATRA','ASA_FAHAIZA_MANAO','FITATERANA','HAFA']
 for(const language of ['fr','mg']){h.language=language;for(const value of natures){const html=render(p.TononaNatureCards,{value,natures,label:n=>n,onChange(){}});assert.equal((html.match(/type="radio"/g)||[]).length,5);assert.equal((html.match(/checked=""/g)||[]).length,1)}const c=language==='fr'?p.tononaViewFr:p.tononaViewMg,advice=render(p.TononaAdvice,{});assert(advice.includes(c.guide));assert(advice.includes(c.dates))}
})
test('réalisation/reliquat officiels : exactitude, dépassement visible sans recalcul, inconnu distinct de zéro',()=>{
 const item={nature:'LELA_VOLA',devise:'MGA',montant:'100.00',realise_montant:'9007199254740991.99',reliquat:'0.00'}
 assert(render(p.TononaRealization,{item}).includes('9 007 199 254 740 991,99 Ar'));assert(render(p.TononaRealization,{item,remaining:true}).includes('0 Ar'))
 const unknown=render(p.TononaRealization,{item:{nature:'HAFA'}});assert.equal(unknown,'—');assert(!unknown.includes('0'))
 const quantity=render(p.TononaRealization,{item:{nature:'FITAOVANA_ZAVATRA',realise_quantite:'1.125',unite:'sac'}});assert(quantity.includes('1,125'));assert(quantity.includes('sac'))
 const cancelled=render(p.TononaRealization,{item:{...item,reliquat_annule:true},remaining:true});assert(cancelled.includes('tonona.remainderCancelled'));assert(!/Number\(|parseFloat\(|\.reduce\(/.test(source))
})
test('résumé du projet : budget exact, photographie et indicateurs existants, sans écriture ni coordonnées',()=>{
 const html=render(p.TononaProjectSummary,{project:{id:'p',titre:'Projet réel autorisé',lieu:'Lieu',total_budget_calcule:'1234567890123456.78',devise:'EUR'}});assert(html.includes('1 234 567 890 123 456,78 EUR'));assert(html.includes('data-photo="p"'));assert(html.includes('data-indicators="p"'));assert(!/createTonona|financeWrite|fetch\(|MVOLA|password/i.test(source))
})
