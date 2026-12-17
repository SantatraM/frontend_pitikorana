import {localParticipationDate} from '../../components/tetikasa/participationDisplay.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {renderToStaticMarkup} from 'react-dom/server'
import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const ctx={language:'fr',runtime,icons,formatBudgetAmount,formatBudgetQuantity}
globalThis.__partView=ctx
globalThis.__participationDate=localParticipationDate
const source=await read('../../components/tetikasa/TetikasaParticipationPresentation.tsx')
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('participationDisplay'))return 'const localParticipationDate=globalThis.__participationDate;'
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__partView.runtime.jsx,_jsxs=globalThis.__partView.runtime.jsxs,_Fragment=globalThis.__partView.runtime.Fragment;'
 if(line.includes('lucide-react'))return 'const {'+line.match(/\{([^}]+)\}/)[1]+'}=globalThis.__partView.icons;'
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__partView.language,t:k=>k});'
 if(line.includes('TetikasaUI'))return 'const ProjectPhoto=({id})=>globalThis.__partView.runtime.jsx("span",{"data-photo-project":id});'
 if(line.includes('TetikasaFunding'))return 'const TetikasaFunding=p=>globalThis.__partView.runtime.jsx("span",{"data-funding-project":p.id,"data-funding-currency":p.currency});'
 if(line.includes('tetikasaBudget'))return 'const {formatBudgetAmount,formatBudgetQuantity}=globalThis.__partView;'
 throw Error('Unexpected import '+line)
}).join('\n')
const view=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))
const render=(C,p)=>renderToStaticMarkup(runtime.jsx(C,p))
const nodes=(n,a=[])=>{if(Array.isArray(n))n.forEach(x=>nodes(x,a));else if(n&&typeof n==='object'){a.push(n);nodes(n.props?.children,a)}return a}

test('M4 : quatre natures, libellés FR/MG, sélection et passage monétaire sans écriture',()=>{
 assert.deepEqual(Object.keys(view.participationFr),Object.keys(view.participationMg))
 assert.deepEqual(view.contributionNatures,['FITAOVANA_ZAVATRA','ASA_FAHAIZA_MANAO','FITATERANA','HAFA'])
 for(const language of ['fr','mg']){ctx.language=language;for(const nature of view.contributionNatures){const html=render(view.ParticipationNatureCards,{value:nature,label:n=>n,onChange(){}});assert.equal((html.match(/type="radio"/g)||[]).length,4);assert.equal((html.match(/checked=""/g)||[]).length,1);assert.equal((html.match(/type="button"/g)||[]).length,1);assert(!html.includes('<form'))}}
 const calls=[],tree=view.ParticipationNatureCards({value:'FITATERANA',label:n=>n,onChange:n=>calls.push(n)});nodes(tree).find(n=>n.type==='input'&&n.props.value==='ASA_FAHAIZA_MANAO').props.onChange();nodes(tree).find(n=>n.type==='button').props.onClick();assert.deepEqual(calls,['ASA_FAHAIZA_MANAO','LELA_VOLA'])
})

test('récapitulatif : décimales exactes, quantité absente distincte de zéro, estimation jamais présentée comme encaissée',()=>{
 for(const language of ['fr','mg']){ctx.language=language;const c=language==='fr'?view.participationFr:view.participationMg
 const money=render(view.ParticipationRecap,{values:{nature:'LELA_VOLA',montant_declare:'9007199254740991.99'},currency:'MGA',natureLabel:n=>n});assert(money.includes('9 007 199 254 740 991,99 Ar'));assert(money.includes(c.announced));assert(money.includes(c.pending))
 const unknown=render(view.ParticipationRecap,{values:{nature:'HAFA'},currency:'MGA',natureLabel:n=>n});assert(unknown.includes(c.unknown));assert(unknown.includes(c.valuation));assert(!unknown.includes('0 Ar'))
 const quantity=render(view.ParticipationRecap,{values:{nature:'FITAOVANA_ZAVATRA',quantite_declaree:'1.125',unite:'sac'},currency:'MGA',natureLabel:n=>n});assert(quantity.includes('1,125'));assert(quantity.includes('sac'));assert(!quantity.includes(' Ar'))
 }
})

test('résumé de projet : photo autorisée réutilisée, budget exact et indicateurs serveur, description complète',()=>{
 ctx.language='fr';const p={id:'project-local',titre:'Titre complet',description:'Description complète\nDeuxième ligne',date_creation:'2026-12-14',statut:{code:'MISOKATRA'},devise:'EUR',total_budget_calcule:'9007199254740991.99'}
 const html=render(view.ParticipationProjectSummary,{project:p});assert(html.includes('9 007 199 254 740 991,99 EUR'));assert(html.includes('data-photo-project="project-local"'));assert(html.includes('data-funding-project="project-local"'));assert(html.includes('data-funding-currency="EUR"'));assert(html.includes(p.description));assert(!html.includes('<form'));assert(!/fetch\(|financeWrite|Number\(|parseFloat\(/.test(source))
})

test('raccordement ciblé M3/M4 : fermeture, formulaires et écrans administratifs préservés',async()=>{
 const page=await read('./TetikasaParticipationsPage.tsx'),css=await read('../../components/tetikasa/TetikasaParticipationPresentation.css')
 assert(page.includes('designed=!!projectId&&!gestion&&!trust&&!returnFlow'));assert(page.includes('project?.participations_ouvertes||trust||!!returnFlow'));assert(page.includes("presentation={styled?'cards':'select'}"));assert(page.includes('disabled={busy||uncertain||review}'));assert(page.includes("if(!review){setReview(true);return}"));assert(page.includes('<ParticipationRecap'));assert(page.includes('id_tonona:form.id_tonona||null'));assert(page.includes("input('quantite_declaree','quantity')"));assert(page.includes("input('unite','unit')"));assert(!page.includes("write('/habilitations"));assert(!page.includes("write('/pin'"));assert(css.includes('background:#fff'));assert(css.includes('minmax(0,1.85fr) minmax(0,1fr)'));assert(css.includes('@media(max-width:850px)'));assert(css.includes('@media(max-width:540px)'))
})
