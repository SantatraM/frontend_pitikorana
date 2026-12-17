import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import { formatBudgetAmount, formatBudgetQuantity, isDecimalWithin } from '../../utils/tetikasaBudget.ts'

const read=p=>readFile(new URL(p,import.meta.url),'utf8')
async function dictionary(lang){
  const s=ts.createSourceFile('dict.ts',await read(`../../i18n/${lang}.ts`),ts.ScriptTarget.Latest,true);let literal
  const visit=n=>{if(ts.isPropertyAssignment(n)&&n.name.getText(s)==='tonona')literal=n.initializer.getText(s);ts.forEachChild(n,visit)};visit(s)
  return(await import(`data:text/javascript;base64,${Buffer.from('export default '+literal).toString('base64')}`)).default
}
test('FR/MG : mêmes clés TONONA, promesse séparée des réceptions et aucun PIN demandé',async()=>{
  const fr=await dictionary('fr'),mg=await dictionary('mg');const keys=o=>Object.entries(o).flatMap(([k,v])=>typeof v==='string'?[k]:keys(v).map(x=>k+'.'+x)).sort();assert.deepEqual(keys(fr),keys(mg))
  assert.match(fr.promiseOnly,/promesse/);assert.match(mg.promiseOnly,/Fampanantenana/)
  const section=await read('../../components/tetikasa/TetikasaParticipationSection.tsx');assert.equal((section.match(/<Link to=/g)||[]).length,5);assert.match(section,/<TononaPanel project=\{project\}/)
  const source=await read('../../components/tetikasa/TononaPanel.tsx');assert(!/pin|paiement|mvola/i.test(source))
})
test('API : propriétaire jamais transmis, clé stable et révision dans modification/annulation',async()=>{
  const source=ts.transpileModule(await read('../../api/tonona.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace("import { apiClient } from './apiClient';",'const apiClient=globalThis.__tononaApi;')
  const calls=[];globalThis.__tononaApi=async(...a)=>{calls.push(a);return{success:true}}
  try{const api=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);const data={nature:'LELA_VOLA',montant:'0.01'};await api.createTonona('p',data,'key');await api.createTonona('p',data,'key');assert.deepEqual(calls[0],calls[1]);assert.equal(calls[0][1].headers['Idempotency-Key'],'key');assert.equal(calls[0][1].retryAfterRefresh,false);await api.updateTonona('n',data,3);assert.equal(calls[2][1].body.revision,3);await api.cancelTonona('n','Motif',4);assert.deepEqual(calls[3][1].body,{motif_annulation:'Motif',revision:4});await api.getMyTonona();assert(!calls.at(-1)[0].includes('id_compte'))}finally{delete globalThis.__tononaApi}
})

const jsx=(type,props)=>({type,props:props??{}})
const compiled=ts.transpileModule(await read('../../components/tetikasa/TononaPanel.tsx'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
  if(!line.startsWith('import '))return line
  if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__tononaHarness.jsx,_jsxs=_jsx,_Fragment="fragment";'
  if(line.includes("from 'react'"))return 'const useState=(...a)=>globalThis.__tononaHarness.state(...a),useEffect=(...a)=>globalThis.__tononaHarness.effect(...a),useRef=v=>globalThis.__tononaHarness.ref(v);'
  if(line.includes('react-router-dom'))return 'const Link="a";'
  if(line.includes('api/tonona'))return 'const createTonona=(...a)=>globalThis.__tononaHarness.create(...a),getMyTonona=(...a)=>globalThis.__tononaHarness.mine(...a),getTonona=()=>{},updateTonona=()=>{},cancelTonona=()=>{};'
  if(line.includes('api/tetikasa'))return 'const getTetikasa=()=>{};'
  if(line.includes('api/apiClient'))return 'const ApiError=globalThis.__tononaHarness.ApiError;'
  if(line.includes('useLanguage'))return 'const useLanguage=()=>({t:globalThis.__tononaHarness.t});'
  if(line.includes('utils/tetikasaBudget'))return 'const {formatBudgetAmount,formatBudgetQuantity,isDecimalWithin}=globalThis.__tononaHarness;'
  if(line.includes('lucide-react'))return 'const Handshake=()=>null,ClipboardList=Handshake;'
  if(line.includes('TononaPresentation')&&!line.includes('.css'))return 'const TononaNatureCards=()=>null,TononaProjectSummary=()=>null,TononaRealization=()=>null,TononaAdvice=()=>null,useTononaViewText=()=>({pageHelp:"Scope",list:"Promises",listHelp:"Details"});'
  if(line.includes('TetikasaUI'))return 'const useTetikasaUI=()=>({realized:"Réalisation effective"}),Metric=()=>null,ParticipationGuide=()=>null;'
  if(line.includes('.css'))return ''
  throw Error('Unexpected import: '+line)
}).join('\n')
function nodes(tree,type){if(Array.isArray(tree))return tree.flatMap(x=>nodes(x,type));if(!tree||typeof tree!=='object')return[];return[...(tree.type===type?[tree]:[]),...nodes(tree.props.children,type)]}
const tick=()=>new Promise(r=>setImmediate(r))
test('formulaire : récapitulatif avant création, double clic bloqué, erreur réseau puis rejeu identique',async()=>{
  const dict=await dictionary('fr'),slots=[],effects=[],calls=[];let cursor=0,rejectFirst
  class ApiError extends Error{}
  const h={jsx,ApiError,formatBudgetAmount,formatBudgetQuantity,isDecimalWithin,t:k=>{const v=k.split('.').slice(1).reduce((o,p)=>o?.[p],dict);assert.equal(typeof v,'string',k);return v},state(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],n=>{slots[i]=typeof n==='function'?n(slots[i]):n}]},ref(value){return this.state({current:value})[0]},effect(fn,deps){const i=cursor++;if(!slots[i]||deps.some((d,n)=>d!==slots[i][n])){slots[i]=deps;effects.push(fn)}},mine:async()=>({data:{items:[],pagination:{total:0,page:1,limit:20}}}),create:async(...a)=>{calls.push(a);if(calls.length===1)return new Promise((_,reject)=>{rejectFirst=reject});return{data:{tonona:{reference:'TON-TEST-REFERENCE'}}}}}
  globalThis.__tononaHarness=h
  const {TononaPanel}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
  const project={id:'project-id',titre:'Projet fixture',devise:'MGA',participations_ouvertes:true,ressources:[],budget:[]}
  const render=()=>{cursor=0;return TononaPanel({project})};render();effects.splice(0).forEach(fn=>fn());await tick()
  nodes(render(),'input').find(n=>n.props.inputMode==='decimal').props.onChange({target:{value:'0.01'}})
  const submit=()=>nodes(render(),'form')[0].props.onSubmit({preventDefault(){}})
  submit();await tick();assert.equal(calls.length,0);assert(!nodes(render(),'section').some(s=>s.props['aria-label']===dict.review))
  const date=nodes(render(),'input').find(n=>n.props.type==='date');assert(date.props.required);assert.equal(date.props.min,undefined);date.props.onChange({target:{value:'2026-01-01'}})
  submit();await tick();assert.equal(calls.length,0);assert(nodes(render(),'section').some(s=>s.props['aria-label']===dict.review))
  submit();submit();assert.equal(calls.length,1);assert.equal(calls[0][1].montant,'0.01');assert(!('id_compte'in calls[0][1]));rejectFirst(Error('Network lost'));await tick()
  assert(nodes(render(),'fieldset')[0].props.disabled);assert(nodes(render(),'p').some(p=>p.props.children===dict.uncertain));submit();await tick();assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);assert(nodes(render(),'p').some(p=>String(p.props.children).includes('TON-TEST-REFERENCE')))
  delete globalThis.__tononaHarness
})
test('navigation : entrée Ny Tononako dans TETIKASA uniquement, pas de réception ou suppression',async()=>{
  const router=await read('../../routes/AppRouter.tsx'),list=await read('./TetikasaListPage.tsx'),navigation=await read('../../components/tetikasa/TetikasaNavigation.tsx');assert(router.includes('tetikasa/tononako'));assert(list.includes('<TetikasaSpaceLinks'));assert(navigation.includes('/tetikasa/tononako'))
  const api=await read('../../api/tonona.ts');assert(!api.includes("method:'DELETE'"));assert(!/fandraisan|encaisse|reception/i.test(api))
})

function localPanelHarness(dict,items=[]){
 const slots=[],effects=[];let cursor=0
 class ApiError extends Error{}
 const h={jsx,ApiError,formatBudgetAmount,formatBudgetQuantity,isDecimalWithin,t:k=>k==='finance.declare'?'Déclarer une participation':k.split('.').slice(1).reduce((o,p)=>o?.[p],dict)??k,state(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],n=>slots[i]=typeof n==='function'?n(slots[i]):n]},ref(v){return this.state({current:v})[0]},effect(fn,deps){const i=cursor++;if(!slots[i]||deps.some((d,n)=>d!==slots[i][n])){slots[i]=deps;effects.push(fn)}},mine:async()=>({data:{items,pagination:{total:items.length,page:1,limit:20}}}),create:async()=>{throw Error('Unexpected write')}}
 globalThis.__tononaHarness=h
 return{h,render(Panel,project){cursor=0;return Panel({project})},async flush(){effects.splice(0).forEach(fn=>fn());await tick()}}
}

test('cinq cartes : champs conditionnels, date obligatoire, quantité facultative et absence de moyen/PIN',async()=>{
 const dict=await dictionary('fr'),h=localPanelHarness(dict),{TononaPanel}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`),project={id:'p',titre:'Projet local',devise:'MGA',participations_ouvertes:true,ressources:[],budget:[]},render=()=>h.render(TononaPanel,project)
 for(const nature of ['LELA_VOLA','FITAOVANA_ZAVATRA','ASA_FAHAIZA_MANAO','FITATERANA','HAFA']){
  const cards=nodes(render(),'fieldset')[0].props.children[0];assert.equal(cards.props.natures.length,5);cards.props.onChange(nature)
  const tree=render(),inputs=nodes(tree,'input'),date=inputs.find(n=>n.props.type==='date');assert(date.props.required);assert.equal(date.props.min,undefined)
  if(nature==='LELA_VOLA'){assert.equal(inputs.filter(n=>n.props.inputMode==='decimal').length,1);assert(inputs.find(n=>n.props.inputMode==='decimal').props.required)}else{assert.equal(inputs.filter(n=>n.props.inputMode==='decimal').length,1);assert(!inputs.find(n=>n.props.inputMode==='decimal').props.required);assert(inputs.some(n=>n.props.maxLength===100))}
  assert(!inputs.some(n=>n.props.type==='password'));assert.equal(nodes(tree,'select').length,1);assert.equal(nodes(tree,'select')[0].props.children[0].props.children,dict.general)
 }
 delete globalThis.__tononaHarness
})

test('réalisation partielle : promesse figée, actions serveur et reliquat annulable conservés',async()=>{
 const dict=await dictionary('fr'),base={id_tetikasa:'p',projet:{titre:'Projet',statut:'MISOKATRA'},nature:'LELA_VOLA',montant:'100.00',date_prevue:'2026-01-01',date_creation:'2026-01-01',devise:'MGA'},items=[{...base,id:'part',reference:'PART',statut:'PARTIELLEMENT_REALISE',realise_montant:'40.00',reliquat:'60.00',peut_modifier:false,peut_annuler:true},{...base,id:'full',reference:'FULL',statut:'REALISE',realise_montant:'120.00',reliquat:'0.00',peut_modifier:false,peut_annuler:false},{...base,id:'cancelled',reference:'CANCELLED',statut:'PARTIELLEMENT_REALISE',realise_montant:'20.00',reliquat:'80.00',reliquat_annule:true,peut_modifier:false,peut_annuler:false}],h=localPanelHarness(dict,items),{TononaPanel}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
 h.render(TononaPanel);await h.flush();const tree=h.render(TononaPanel),rows=nodes(tree,'tr').filter(r=>r.props.className!==undefined||nodes(r,'td').length)
 assert.equal(rows.length,3)
 for(const row of rows)assert(!nodes(row,'button').some(b=>b.props.children===dict.edit))
 assert(nodes(rows[0],'button').some(b=>b.props.children===dict.cancel));assert(!nodes(rows[1],'button').some(b=>b.props.children===dict.cancel));assert(!nodes(rows[2],'button').some(b=>b.props.children===dict.cancel));assert.equal(rows[0].props.className,'tonona-promise-open');assert.equal(rows[2].props.className,undefined)
 assert(nodes(tree,'th').some(n=>n.props.children===dict.realized));assert(nodes(tree,'th').some(n=>n.props.children===dict.remainder));assert(!nodes(tree,'form').length)
 delete globalThis.__tononaHarness
})
