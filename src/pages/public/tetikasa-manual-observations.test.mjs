import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import {renderToStaticMarkup} from 'react-dom/server'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
const mod=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
const history=await mod(compile(await read('../../components/tetikasa/tetikasaHistoryPresentation.ts')))
const soso=await mod(compile(await read('../../components/sosoKevitra/SosoObservationText.ts')))
const nodes=(n,type)=>Array.isArray(n)?n.flatMap(x=>nodes(x,type)):n&&typeof n==='object'?[...(n.type===type?[n]:[]),...nodes(n.props?.children,type)]:[]
const text=n=>Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):n==null?'':String(n)

test('consultation : heure exacte Madagascar, date absente, attente sans changement de statut et pluriels FR/MG',()=>{
 assert.match(soso.consultationDateTime('2026-12-15T10:12:34Z','fr'),/13:12:34/)
 assert.equal(soso.consultationDateTime('invalid','fr'),'—')
 const item={statut:{code:'EN_CONSULTATION'},date_fin_consultation:'2020-01-01',consultation_ouverte:false,decision_finale:null}
 const before=JSON.stringify(item);assert(soso.awaitingDecision(item));assert.equal(JSON.stringify(item),before)
 assert(!soso.awaitingDecision({...item,consultation_ouverte:true}));assert(!soso.awaitingDecision({...item,decision_finale:{decision:'ACCEPTE'}}));assert(!soso.awaitingDecision({...item,date_fin_consultation:null}))
 assert.equal(soso.supportCountLabel(1,'fr'),'soutien');assert.equal(soso.supportCountLabel(2,'fr'),'soutiens');assert.equal(soso.contributionCountLabel(1,'fr'),'contribution');assert.equal(soso.contributionCountLabel(2,'fr'),'contributions');assert(soso.awaitingLabel('mg'))
})
test('historique : fidélité avant/après, valeurs absentes, grands décimaux, aucune mutation ou clé privée',()=>{
 const before={titre:'Ancien',description:null,secret:'PRIVE',id_tetikasa:'00000000-0000-0000-0000-000000000001'},after={...before,titre:'Nouveau',description:'Description',secret:'PRIVE-MODIFIE'}
 const original=JSON.stringify([before,after]),changes=history.historyChanges(before,after,'fr')
 assert.deepEqual(changes,[{label:'Titre',before:'Ancien',after:'Nouveau'},{label:'Description',before:'Non renseignée',after:'Description'}]);assert.equal(JSON.stringify([before,after]),original);assert(!JSON.stringify(changes).includes('PRIVE'))
 assert.equal(history.safeHistoryValue('9999999999999999.99','fr'),'9999999999999999.99');assert(!history.safeHistoryValue(before.id_tetikasa,'fr').includes(before.id_tetikasa))
 assert.deepEqual(Object.keys(history.historyText.fr),Object.keys(history.historyText.mg))
})
test('historique : collections rapprochées par ID, réordre sans faux changement, ajouts/suppressions et ancien relevé sans ID',()=>{
 const a={id:'stable-a',designation:'Tables',quantite:'4.000',prix_unitaire_estime:'250000.00'},b={id:'stable-b',designation:'Chaises',quantite:'20.000'}
 assert.deepEqual(history.historyChanges({budget:[a,b]},{budget:[b,a]},'fr'),[])
 const changes=history.historyChanges({budget:[a,b]},{budget:[{...a,quantite:'4.125'},{id:'stable-c',designation:'Étagères',quantite:'2'}]},'fr')
 assert(changes.some(c=>c.label.includes('Tables')&&c.before==='4'&&c.after==='4.125'))
 assert(changes.some(c=>c.label.includes('Suppression')&&c.before==='Chaises'));assert(changes.some(c=>c.label.includes('Ajout')&&c.after==='Étagères'))
 const unknown=history.historyChanges({actions:[{titre:'Avant'}]},{actions:[{titre:'Après'}]},'fr');assert.equal(unknown.length,1);assert(unknown[0].label.includes('sans identité stable'));assert(!JSON.stringify(unknown).includes('Avant'))
 assert(history.historyChanges({}, {actions:[a]},'fr')[0].before.includes('certitude'))
})
test('chronologie rendue : auteur, date/heure, détails repliables et aucun JSON/UUID brut',async()=>{
 const code=compile(await read('../../components/tetikasa/TetikasaHistoryDisplay.tsx')).split('\n').map(line=>{
  if(!line.startsWith('import '))return line
  if(line.includes('jsx-runtime'))return 'const _jsx=globalThis.__history.runtime.jsx,_jsxs=globalThis.__history.runtime.jsxs,_Fragment=globalThis.__history.runtime.Fragment;'
  if(line.includes('tetikasaHistoryPresentation'))return 'const {historyChanges,historyText,safeHistoryValue}=globalThis.__history.history;'
  throw Error(line)
 }).join('\n');globalThis.__history={runtime,history}
 const {TetikasaHistoryDisplay}=await mod(code),event={acteur:{nom:'Auteur',prenom:'Test'},date_creation:'2026-12-15T10:12:34Z',donnees_avant:{titre:'Ancien'},donnees_apres:{titre:'Nouveau'},commentaire:null}
 const html=renderToStaticMarkup(React.createElement(TetikasaHistoryDisplay,{event,language:'fr',label:'Projet modifié'}));assert(html.includes('Auteur Test'));assert(html.includes('13:12:34'));assert(html.includes('<details>'));assert(html.includes('Ancien'));assert(html.includes('Nouveau'));assert(!html.includes('<pre'))
})
test('avertissement abandon : liens et fermeture, aucune écriture ; désabonnement',async()=>{
 const listeners={},removed=[],moves=[],old={window:globalThis.window,document:globalThis.document,Element:globalThis.Element};let effect,answer=false,prompt=0
 globalThis.__warning={effect:f=>{effect=f}};globalThis.Element=class Element{closest(){return this.link}}
 globalThis.window={location:{href:'http://localhost/tetikasa/p/modifier',pathname:'/tetikasa/p/modifier',search:''},history:{state:{idx:5},go:delta=>moves.push(delta)},confirm:()=>{prompt++;return answer},addEventListener:(n,f)=>listeners[n]=f,removeEventListener:(n)=>removed.push(n)}
 globalThis.document={addEventListener:(n,f)=>listeners[n]=f,removeEventListener:n=>removed.push(n)}
 try{
  const code=compile(await read('../../components/tetikasa/useUnsavedDraftWarning.ts')).replace(/import[^\n]+from 'react';/,'const useEffect=globalThis.__warning.effect;'),{useUnsavedDraftWarning}=await mod(code)
  useUnsavedDraftWarning(true,'Modifications non enregistrées');const cleanup=effect();const target=new globalThis.Element();target.link={href:'http://localhost/tetikasa',target:'',hasAttribute:()=>false}
  let prevented=0,stopped=0;const event={target,button:0,preventDefault(){prevented++},stopPropagation(){stopped++}}
  listeners.click(event);assert.equal(prevented,1);assert.equal(stopped,1);assert.equal(prompt,1)
  answer=true;listeners.click(event);assert.equal(prevented,1)
  const unload={preventDefault(){prevented++}};listeners.beforeunload(unload);assert.equal(unload.returnValue,'');answer=false;let intercepted=0;listeners.popstate({state:{idx:4},stopImmediatePropagation(){intercepted++}});assert.deepEqual(moves,[1]);listeners.popstate({state:{idx:5},stopImmediatePropagation(){intercepted++}});assert.deepEqual(moves,[1]);answer=true;listeners.popstate({state:{idx:4},stopImmediatePropagation(){intercepted++}});listeners.popstate({state:{idx:5},stopImmediatePropagation(){intercepted++}});assert.deepEqual(moves,[1,1,-1]);listeners.popstate({state:{idx:4},stopImmediatePropagation(){throw Error('Accepted navigation blocked')}});assert.equal(intercepted,4);cleanup();assert.deepEqual(removed,['beforeunload','popstate','click'])
 }finally{Object.assign(globalThis,old)}
})

const h={jsx:(type,props)=>({type,props:props??{}}),t:k=>k,apiCalls:[],language:'fr',latest:{startRequest:()=>1,isCurrentRequest:()=>true}}
globalThis.__manual=h
function hooks(){const slots=[],effects=[];let cursor=0;h.state=v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return[slots[i],n=>slots[i]=typeof n==='function'?n(slots[i]):n]};h.ref=v=>{const i=cursor++;return slots[i]??(slots[i]={current:v})};h.effect=(f,deps)=>{const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i][n])){slots[i]=deps;effects.push(f)}};return{render:f=>{cursor=0;return f()},async flush(){effects.splice(0).forEach(f=>f());await new Promise(r=>setImmediate(r))}}}
async function loadSoso(){let code=compile((await read('./SosoKevitraDetailPage.tsx')).replace('function SosoKevitraDetailContent(){','export function SosoKevitraDetailContent(){'))
 return mod(code.split('\n').map(line=>{
  if(!line.startsWith('import '))return line
  if(line.includes('jsx-runtime'))return 'const _jsx=globalThis.__manual.jsx,_jsxs=_jsx,_Fragment="fragment";'
  if(line.includes("from 'react'"))return 'const useEffect=(...a)=>globalThis.__manual.effect(...a),useState=(...a)=>globalThis.__manual.state(...a),useRef=(...a)=>globalThis.__manual.ref(...a);'
  if(line.includes('lucide-react'))return 'const '+line.match(/\{[^}]+\}/)[0].replace(/ as /g,':')+'=new Proxy({},{get:(_,n)=>n});'
  if(line.includes('react-router-dom'))return 'const Link="a",useLocation=()=>({key:"test",state:null}),useParams=()=>({id:"suggestion"}),useNavigate=()=>globalThis.__manual.navigate;'
  if(line.includes('api/sosoKevitra'))return 'const '+line.match(/\{[^}]+\}/)[0]+'=globalThis.__manual.api;'
  if(line.includes('apiClient'))return 'const ApiError=Error;'
  if(line.includes('useAuth'))return 'const useAuth=()=>({user:{personne:{id:"manager"},compte:{id:"admin",role:"ADMIN"}}});'
  if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__manual.language,t:globalThis.__manual.t});'
  if(line.includes('useLatestRequest'))return 'const useLatestRequest=()=>globalThis.__manual.latest;'
  if(line.includes('types/auth'))return 'const isBusinessManagerRole=r=>["ADMIN","PASTEUR"].includes(r);'
  if(line.includes('SosoObservationText'))return 'const {consultationDateTime,awaitingDecision,awaitingLabel,supportCountLabel,contributionCountLabel}=globalThis.__manual.soso;'
  if(line.includes('SosoKevitraShared'))return 'const StatusBadge="badge",formatDate=()=>"DATE",personName=p=>p?.nom??"";'
  if(line.includes('SosoConversionConfirmation'))return 'const SosoConversionConfirmation="confirmation";'
  if(line.includes('.css'))return ''
  throw Error('Unknown import '+line)
 }).join('\n'))
}
const fixture={id:'suggestion',id_auteur:'author',auteur:{id:'author',nom:'Auteur'},titre:'Suggestion',statut:{code:'EN_CONSULTATION'},consultation_ouverte:true,date_fin_consultation:'2099-01-01T10:12:34Z',photos:[],actions:[],budget:[],soutiens:[],contributions:[],nombre_soutiens:1,nombre_contributions:0,decision_finale:null,total_budget_calcule:'0',devise:'MGA'}
async function sosoTree(item){h.item=item;h.apiCalls=[];h.soso=soso;h.navigate=(...a)=>h.apiCalls.push(['navigate',...a]);h.api=new Proxy({getSosoDetail:async()=>({data:h.item}),getContributionCategories:async()=>({data:[]})},{get:(obj,n)=>obj[n]??(async(...a)=>{h.apiCalls.push([n,...a]);return{data:{tetikasa:{id:'project'},created:true}}})});const state=hooks(),ui=await loadSoso(),render=()=>state.render(()=>ui.SosoKevitraDetailContent());render();await state.flush();return{render,state}}
test('fiche Soso : un soutien principal, décision refusée avant terme, un seul Annuler pour contribution',async()=>{
 const {render}=await sosoTree(fixture);let tree=render();assert.equal(nodes(tree,'button').filter(b=>text(b)==='soso.support').length,1);assert.equal(nodes(tree,'button').filter(b=>text(b)==='soso.decision').length,0)
 nodes(tree,'button').find(b=>text(b)==='soso.addContribution').props.onClick();tree=render();assert.equal(nodes(tree,'button').filter(b=>text(b)==='soso.cancel').length,1);assert.equal(nodes(tree,'button').filter(b=>b.props.className==='primary soso-add-contribution').length,0);assert.equal(nodes(tree,'form').filter(f=>f.props.className==='soso-contribution-form').length,1);assert.equal(h.apiCalls.length,0)
})
test('transformation : confirmation intégrée explicite puis appel et navigation existants',async()=>{
 const {render}=await sosoTree({...fixture,statut:{code:'ACCEPTE'},consultation_ouverte:false,decision_finale:{decision:'ACCEPTE'}})
 let tree=render();const button=nodes(tree,'button').find(b=>text(b)==='soso.createTetikasa');assert(button);button.props.onClick();tree=render();const confirmation=nodes(tree,'confirmation')[0];assert.equal(confirmation.props.open,true);assert.equal(h.apiCalls.length,0);confirmation.props.onConfirm();await new Promise(r=>setImmediate(r));assert.deepEqual(h.apiCalls[0],['creerTetikasa','suggestion']);assert.equal(h.apiCalls[1][1],'/tetikasa/project')
})
test('contrats préservés : création sans changement de champs, galerie source séparée, historique restreint',async()=>{
 const create=await read('./TetikasaCreatePage.tsx'),detail=await read('./TetikasaDetailPage.tsx'),source=await read('../../components/tetikasa/TetikasaSourceSuggestion.tsx'),edit=await read('./TetikasaEditPage.tsx')
 assert(create.includes('createTetikasa(creationPayload(form, action))'));assert(!create.includes('role="tab"'));assert(!source.includes('upload'));assert(source.includes('getSosoDetail(id,language)'));assert(source.includes('photos.filter(p=>p.url_photo)'));assert(source.includes('setState(\'unavailable\')'))
 assert(detail.includes('!item.date_debut_prevue&&!item.date_fin_prevue&&item.periode_source_soso'));assert(!detail.includes('JSON.stringify(data'));assert(detail.includes('isBusinessManagerRole(user?.compte.role) && <section'));assert(edit.includes('hidden={tab!=='));assert(edit.includes('useUnsavedDraftWarning(dirty||Object.values(collectionDirty).some(Boolean)'))
})

test('contribution : champs, contrat et enregistrement conservés après réorganisation',async()=>{
 const {render}=await sosoTree(fixture);let tree=render();nodes(tree,'button').find(b=>text(b)==='soso.addContribution').props.onClick();tree=render();let form=nodes(tree,'form').find(f=>f.props.className==='soso-contribution-form')
 nodes(form,'select')[0].props.onChange({target:{value:'MATERIEL'}});tree=render();form=nodes(tree,'form').find(f=>f.props.className==='soso-contribution-form');nodes(form,'input')[0].props.onChange({target:{value:'Titre complet'}});tree=render();form=nodes(tree,'form').find(f=>f.props.className==='soso-contribution-form');nodes(form,'textarea')[0].props.onChange({target:{value:'Description complète'}});tree=render();form=nodes(tree,'form').find(f=>f.props.className==='soso-contribution-form');form.props.onSubmit({preventDefault(){}});await new Promise(r=>setImmediate(r))
 assert.deepEqual(h.apiCalls,[['createContribution','suggestion',{categorie:'MATERIEL',titre:'Titre complet',description:'Description complète'},'fr']])
})
test('expiration : attente visible et décision disponible seulement après fin sans décision enregistrée',async()=>{
 const {render}=await sosoTree({...fixture,date_fin_consultation:'2020-01-01',consultation_ouverte:false});const tree=render();assert.equal(nodes(tree,'button').filter(b=>text(b)==='soso.decision').length,1)
 const statusNodes=[];function visit(n){if(Array.isArray(n))n.forEach(visit);else if(n&&typeof n==='object'){if(n.props?.label===soso.awaitingLabel('fr'))statusNodes.push(n);visit(n.props?.children)}}visit(tree);assert(statusNodes.length>0);assert.equal(nodes(tree,'button').filter(b=>text(b)==='soso.support').length,0)
})
test('source : lecture autorisée, titre sans UUID, illustrations distinctes et erreur sans fuite',async()=>{
 const code=compile(await read('../../components/tetikasa/TetikasaSourceSuggestion.tsx')).split('\n').map(line=>{
  if(!line.startsWith('import '))return line
  if(line.includes('jsx-runtime'))return 'const _jsx=globalThis.__manual.jsx,_jsxs=_jsx,_Fragment="fragment";'
  if(line.includes("from 'react'"))return 'const useEffect=(...a)=>globalThis.__manual.effect(...a),useState=(...a)=>globalThis.__manual.state(...a);'
  if(line.includes('react-router-dom'))return 'const Link="a";'
  if(line.includes('api/sosoKevitra'))return 'const getSosoDetail=(...a)=>globalThis.__manual.source(...a);'
  if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__manual.language,t:globalThis.__manual.t});'
  throw Error(line)
 }).join('\n'),{TetikasaSourceSuggestion}=await mod(code)
 h.source=async()=>({data:{titre:'Suggestion source autorisée',photos:[{id:'photo',url_photo:'/image-autorisee'},{id:'no-url'}],secret:'DONATEUR PRIVE'}})
 let state=hooks(),render=()=>state.render(()=>TetikasaSourceSuggestion({id:'source-id'}));render();await state.flush();let tree=render();assert(text(tree).includes('Suggestion source autorisée'));assert(!text(tree).includes('source-id'));assert(!text(tree).includes('DONATEUR PRIVE'));assert.equal(nodes(tree,'img').length,1);assert(text(tree).includes('distinctes du suivi'))
 h.source=async()=>{throw Error('403 SECRET')};state=hooks();render=()=>state.render(()=>TetikasaSourceSuggestion({id:'denied'}));render();await state.flush();tree=render();assert.equal(nodes(tree,'img').length,0);assert.equal(nodes(tree,'a').length,0);assert(text(tree).includes('indisponible'));assert(!text(tree).includes('SECRET'))
})

test('six étapes Soso : champs toujours montés, saisie conservée, progression sans nouvelle validation ni écriture',async()=>{
 h.categories=(await mod(compile(await read('../../types/sosoKevitra.ts')))).sosoSuggestionCategoryCodes
 const code=compile(await read('../../components/sosoKevitra/SosoKevitraForm.tsx')).split('\n').map(line=>{
  if(!line.startsWith('import '))return line
  if(line.includes('jsx-runtime'))return 'const _jsx=globalThis.__manual.jsx,_jsxs=_jsx,_Fragment="fragment";'
  if(line.includes("from 'react'"))return 'const useEffect=(...a)=>globalThis.__manual.effect(...a),useState=(...a)=>globalThis.__manual.state(...a),useRef=(...a)=>globalThis.__manual.ref(...a),useMemo=f=>f();'
  if(line.includes('lucide-react'))return 'const '+line.match(/\{[^}]+\}/)[0]+'=new Proxy({},{get:(_,n)=>n});'
  if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__manual.language,t:globalThis.__manual.t});'
  if(line.includes('SosoListVisuals'))return 'const SosoCategoryGlyph="glyph";'
  if(line.includes('types/sosoKevitra'))return 'const sosoSuggestionCategoryCodes=globalThis.__manual.categories;'
  throw Error(line)
 }).join('\n'),{SosoKevitraForm}=await mod(code),state=hooks(),calls=[]
 const props={initial:{titre:'Titre initial',description:'Description',categorie_code:'TETIKASA'},stepped:true,saving:false,onSave:async(...a)=>{calls.push(a)},onCancel(){},submitLabel:'Brouillon',labels:new Proxy({},{get:(_,n)=>String(n)})},render=()=>state.render(()=>SosoKevitraForm(props))
 let tree=render();nodes(tree,'input').find(i=>i.props.name==='titre').props.onChange({target:{value:'Titre conservé entre six étapes'}})
 for(let i=1;i<6;i++){tree=render();nodes(tree,'button').find(b=>b.props.className==='soso-step-next').props.onClick();tree=render();assert.equal(nodes(tree,'input').find(n=>n.props.name==='titre').props.value,'Titre conservé entre six étapes');assert.equal(nodes(tree,'button').filter(b=>b.props['aria-current']==='step').length,1)}
 assert.equal(calls.length,0);tree=render();tree.props.onSubmit({preventDefault(){},nativeEvent:{submitter:{getAttribute:()=> 'draft'}}});await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert.equal(calls[0][0].titre,'Titre conservé entre six étapes');assert.equal(calls[0][1],'draft')
})
