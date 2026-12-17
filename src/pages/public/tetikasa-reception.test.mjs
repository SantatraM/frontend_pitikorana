import * as recordDisplay from '../../components/tetikasa/participationDisplay.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import * as router from 'react-router-dom'
import {renderToStaticMarkup} from 'react-dom/server'
import {createHash} from 'node:crypto'
import * as types from '../../types/tetikasaReception.ts'
import {receptionFr,receptionMg} from '../../i18n/tetikasaReception.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const h={recordDisplay,React,runtime,icons,router,types,language:'fr',user:{compte:{id:'admin-a',role:'ADMIN',statut:'ACTIF'},personne:{id:'person-a'}},financeGet:()=>{throw Error('No network')},api:{},settings:{FinancialPinInput:({value,onChange})=>runtime.jsx('input',{type:'password',value,onChange}),FinancialPinLink:()=>null,useFinancialSettingsWrite:()=>h.op},op:{busy:false,uncertain:false,error:'',notice:'',write:async()=>{throw Error('Unexpected write')},retry:async()=>{throw Error('Unexpected retry')}}}
globalThis.__reception=h
async function load(path){const code=ts.transpileModule(await read(path),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('.css'))return ''
 if(line.includes('participationDisplay'))return 'const {'+line.match(/\{([^}]+)\}/)[1]+'}=globalThis.__reception.recordDisplay;'
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__reception.runtime.jsx,_jsxs=globalThis.__reception.runtime.jsxs,_Fragment=globalThis.__reception.runtime.Fragment;'
 const names=line.match(/\{([^}]+)\}/)?.[1]
 if(line.includes("from 'react'"))return names.split(',').map(n=>n.trim()).map(n=>'const '+n+'=(...a)=>globalThis.__reception.React.'+n+'(...a);').join('')
 if(line.includes('react-router-dom'))return 'const {'+names+'}=globalThis.__reception.router;'
 if(line.includes('lucide-react'))return 'const {'+names+'}=globalThis.__reception.icons;'
 if(line.includes('hooks/useAuth'))return 'const useAuth=()=>({user:globalThis.__reception.user});'
 if(line.includes('hooks/useLanguage'))return 'const useLanguage=()=>({language:globalThis.__reception.language,t:k=>k});'
 if(line.includes('i18n/tetikasaReception'))return 'const {receptionFr,receptionMg}=globalThis.__reception.dict;'
 if(line.includes('types/tetikasaReception'))return 'const {'+names+'}=globalThis.__reception.types;'
 if(line.includes('receptionFormModel'))return 'const {'+names+'}=globalThis.__reception.model;'
 if(line.includes('TetikasaFinancialSettings'))return 'const {'+names+'}=globalThis.__reception.settings;'
 if(line.includes('TetikasaReceptionFields'))return 'const {'+names+'}=globalThis.__reception.fields;'
 if(line.includes('TetikasaUI'))return 'const ModuleHeading=({title})=>globalThis.__reception.runtime.jsx("h1",{children:title});'
 if(line.includes('api/apiClient'))return 'const ApiError=Error;'
 if(line.includes('api/tetikasaReception'))return names.split(',').map(n=>n.trim()).map(n=>'const '+n+'=(...a)=>globalThis.__reception.api.'+n+'(...a);').join('')
 if(line.includes("from './tetikasaParticipation'"))return 'const financeGet=(...a)=>globalThis.__reception.financeGet(...a);'
 throw Error('Unmapped import '+line)
}).join('\n');return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))}
h.dict={receptionFr,receptionMg};h.model=await load('../../components/tetikasa/receptionFormModel.ts');h.api=await load('../../api/tetikasaReception.ts');h.fields=await load('../../components/tetikasa/TetikasaReceptionFields.tsx');const page=await load('./TetikasaReceptionMeansPage.tsx')
const means=(scope='EGLISE')=>types.receptionModes.map(mode=>({mode,perimetre:scope,actif:['ESPECES','MVOLA'].includes(mode),revision:7}))
const destination={id:'destination-existing',libelle:'OFFICIAL LABEL',mode:'MVOLA',perimetre:'EGLISE',devise:'MGA',titulaire:'HOLDER',coordonnees_publiques:'PUBLISHED TEST TEXT',instructions:'INSTRUCTIONS',publie:true,actif:true,revision:5,identifiant_prive:'PRIVATE IDENTIFIER',id_decision:'prior-decision'}
const proposal=(patch={})=>({id:'proposal-existing',type:'DESTINATION',id_destination:'proposed-destination',mode:'MVOLA',perimetre:'EGLISE',revision_cible:null,avant:null,donnees:{...destination,libelle:'PENDING LABEL'},motif:'DECISION REASON',id_auteur:'other-account',personne_auteur:'other-person',date_creation:'2026-12-14',statut:'A_VALIDER',revision:3,...patch})
const configData=(patch={})=>({key:'EGLISE:1:1:0',status:'ready',means:means(),destinations:[destination],proposals:[proposal()],history:[],...patch})
const opts=(patch={})=>({status:'ready',means:means(),destinations:[],reload(){},...patch})
const realReact={...React,useState:v=>{const index=h.stateIndex++;return React.useState(h.initializer?h.initializer(index,v):v)}}
function render(Component,props={}){h.React=realReact;h.stateIndex=0;return renderToStaticMarkup(runtime.jsx(router.MemoryRouter,{children:runtime.jsx(Component,props)}))}
const reset=()=>{h.initializer=undefined;h.user={compte:{id:'admin-a',role:'ADMIN',statut:'ACTIF'},personne:{id:'person-a'}};h.language='fr';h.op={busy:false,uncertain:false,error:'',notice:'',write:async()=>{throw Error('Unexpected write')},retry:async()=>{throw Error('Unexpected retry')}}}
test.afterEach(reset)

test('FR/MG et sept identifiants stables, permissions natives et séparation des personnes',()=>{
 const keys=d=>Object.entries(d).flatMap(([k,v])=>typeof v==='object'?Object.keys(v).map(n=>k+'.'+n):k).sort();assert.deepEqual(keys(receptionFr),keys(receptionMg));assert.equal(types.receptionModes.length,7)
 for(const role of ['ADMIN','PASTEUR'])assert(h.model.canConfigureReception(role,'ACTIF'))
 for(const role of ['MEMBRE','BUREAU_ZANAKA_AMPIELEZANA','TRESORIER'])assert(!h.model.canConfigureReception(role,'ACTIF'))
 assert(!h.model.canConfigureReception('ADMIN','SUSPENDU'))
 assert(!h.model.canDecideReceptionProposal(proposal({personne_auteur:'person-a'}),'other-account-2','person-a'))
 assert(!h.model.canDecideReceptionProposal(proposal({id_auteur:'admin-a'}),'admin-a','different-person'))
 assert(h.model.canDecideReceptionProposal(proposal(),'admin-a','person-a'))
})
test('API : seuls GET existants, périmètre, gestion explicite et pagination',async()=>{
 const calls=[];h.financeGet=async path=>{calls.push(path);return[]}
 await h.api.getReceptionMeans('ZA');await h.api.getReceptionDestinations('EGLISE');await h.api.getManagedReceptionDestinations('ZA');await h.api.getReceptionProposals(3);await h.api.getReceptionConfigHistory(2)
 assert.deepEqual(calls,['/moyens?perimetre=ZA','/destinations?perimetre=EGLISE','/destinations?gestion=1&perimetre=ZA','/configuration/propositions?page=3','/configuration/historique?page=2'])
})
test('déclaration sans coordonnées autorisée, désactivation et erreur distinctes, destination obligatoire en confirmation',()=>{
 assert(h.model.monetaryFormReady('ready',means(),{mode:'MVOLA'}));assert(!h.model.monetaryFormReady('error',means(),{mode:'MVOLA'}));assert(!h.model.monetaryFormReady('loading',means(),{mode:'ESPECES'}))
 assert(!h.model.monetaryFormReady('ready',means(),{mode:'CHEQUE'}));assert(!h.model.monetaryFormReady('ready',means(),{mode:'MVOLA'},true))
 assert(h.model.monetaryFormReady('ready',means(),{mode:'CHEQUE',id_compte_reception:'known'},true,['CHEQUE']))
 assert(h.model.monetaryFormReady('error',[],{mode:'MVOLA',id_compte_reception:'historical'},true,[],true))
 assert(!h.model.monetaryFormReady('ready',means(),{mode:'AUTRE',id_compte_reception:'known'},true,['AUTRE']))
})
test('formulaire : sept moyens, coordonnées absentes, panneau public et confidentialité',()=>{
 for(const language of ['fr','mg']){h.language=language;const c=h.dict[language==='mg'?'receptionMg':'receptionFr'];const html=render(h.fields.ReceptionFields,{values:{mode:'MVOLA'},onChange(){},options:opts(),currency:'MGA'});assert.equal((html.match(/<option value="(?:ESPECES|MVOLA|ORANGE_MONEY|AIRTEL_MONEY|VIREMENT_BANCAIRE|CHEQUE|AUTRE)"/g)||[]).length,7);assert(html.includes(c.noCoordinates));assert(!html.includes(c.error));assert(!html.includes('select required'))}
 h.language='fr';const rows=[destination,{...destination,id:'private',publie:false,coordonnees_publiques:'UNPUBLISHED SECRET',identifiant_prive:'SECRET VALUE'},{...destination,id:'eur',devise:'EUR',coordonnees_publiques:'OTHER CURRENCY'}]
 const html=render(h.fields.ReceptionFields,{values:{mode:'MVOLA'},onChange(){},options:opts({destinations:rows}),currency:'MGA'});assert(html.includes(receptionFr.sendWhere));assert(html.includes('PUBLISHED TEST TEXT'));assert(!html.includes('UNPUBLISHED SECRET'));assert(!html.includes('SECRET VALUE'));assert(!html.includes('OTHER CURRENCY'));assert(!html.includes('PRIVATE IDENTIFIER'))
 const failed=render(h.fields.ReceptionFields,{values:{mode:'MVOLA'},onChange(){},options:opts({status:'error'}),currency:'MGA'});assert(failed.includes(receptionFr.error));assert(!failed.includes(receptionFr.noCoordinates))
})
test('confirmation : Autre, référence de chèque, destination historique figée et aucun envoi automatique',()=>{
 const html=render(h.fields.ReceptionFields,{values:{mode:'AUTRE',id_compte_reception:'known',reference_externe:'REF'},onChange(){},options:opts(),currency:'MGA',confirmation:true,correction:true,knownDestination:'known'});assert(html.includes(receptionFr.precision));assert.match(html,/readonly=""/i);assert(html.includes('value="known"'));assert(html.includes(receptionFr.historical))
 const cheque=render(h.fields.ReceptionFields,{values:{mode:'CHEQUE'},onChange(){},options:opts(),currency:'MGA',confirmation:true,historical:['CHEQUE']});assert(cheque.includes(receptionFr.chequeReference));assert(cheque.includes(receptionFr.noDestination));assert(cheque.includes(receptionFr.historicalMode));assert(cheque.includes('select required'))
})
test('écran gestion : refus complet hors ADMIN/PASTEUR, grand blanc et propositions distinctes des destinations',()=>{
 h.initializer=(index,value)=>index===0?'EGLISE':index===9?configData():value
 for(const role of ['MEMBRE','BUREAU_ZANAKA_AMPIELEZANA']){h.user.compte.role=role;const html=render(page.TetikasaReceptionMeansPage);assert(html.includes(receptionFr.forbidden));assert(!html.includes('OFFICIAL LABEL'));assert(!html.includes('<form'))}
 for(const role of ['ADMIN','PASTEUR']){h.user.compte.role=role;const html=render(page.TetikasaReceptionMeansPage);assert(html.includes('tet-reception-page'));assert(html.includes(receptionFr.title));assert(html.includes('OFFICIAL LABEL'));const official=html.slice(html.indexOf(receptionFr.destinations),html.indexOf(receptionFr.proposals));assert(!official.includes('PENDING LABEL'));assert(html.includes(receptionFr.proposalOnly));assert(html.includes('PENDING LABEL'))}
 h.user.compte.statut='SUSPENDU';assert(render(page.TetikasaReceptionMeansPage).includes(receptionFr.forbidden))
})

function hooks(initializer){const slots=[];let cursor=0,stateIndex=0;const effects=[];const mock={useState(v){const i=cursor++,n=stateIndex++;if(!(i in slots))slots[i]={value:initializer?initializer(n,v):typeof v==='function'?v():v};return[slots[i].value,next=>slots[i].value=typeof next==='function'?next(slots[i].value):next]},useRef(value){const i=cursor++;return slots[i]??={current:value}},useEffect(work,deps){const i=cursor++,old=slots[i];if(!old||deps.some((d,n)=>!Object.is(d,old.deps[n]))){slots[i]={deps,cleanup:old?.cleanup};effects.push(()=>{slots[i].cleanup?.();slots[i].cleanup=work()})}}};return{render(work){cursor=0;stateIndex=0;h.React=mock;return work()},flush(){for(const e of effects.splice(0))e()},slots}}
const treeNodes=(node,out=[])=>{if(Array.isArray(node))node.forEach(n=>treeNodes(n,out));else if(node&&typeof node==='object'){out.push(node);treeNodes(node.props?.children,out)}return out}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
test('vrais gestionnaires frontend : proposition motivée/PIN/révision et décision indépendante sans mutation officielle anticipée',async()=>{
 const calls=[];h.op.write=async(...args)=>{calls.push(args);return{id:'saved'}}
 const data=configData();const state=hooks((i,v)=>i===0?'EGLISE':i===9?data:v)
 const inner=state.render(()=>page.TetikasaReceptionMeansPage()).type
 let tree=state.render(()=>inner());let nodes=treeNodes(tree);nodes.find(n=>n.type==='button'&&n.props.children===receptionFr.deactivate).props.onClick();tree=state.render(()=>inner());nodes=treeNodes(tree)
 const textarea=nodes.find(n=>n.type==='textarea');textarea.props.onChange({target:{value:'Motif de proposition'}});nodes.find(n=>n.type===h.settings.FinancialPinInput).props.onChange('111111')
 tree=state.render(()=>inner());treeNodes(tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});await tick()
 assert.equal(calls[0][0],'/configuration/propositions');assert.equal(calls[0][1].revision,7);assert.equal(calls[0][1].pin,'111111');assert.equal(calls[0][1].motif,'Motif de proposition');assert.deepEqual(calls[0][1].donnees,{mode:'ESPECES',perimetre:'EGLISE',actif:false});assert.equal(data.means[0].actif,true)
 const dec=hooks((i,v)=>i===0?'EGLISE':i===9?configData():v);let view=dec.render(()=>inner());treeNodes(view).find(n=>n.type==='button'&&n.props.children===receptionFr.validate).props.onClick();view=dec.render(()=>inner());treeNodes(view).find(n=>n.type==='textarea').props.onChange({target:{value:'Motif indépendant'}});treeNodes(view).find(n=>n.type===h.settings.FinancialPinInput).props.onChange('222222');view=dec.render(()=>inner());treeNodes(view).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});await tick();assert.equal(calls[1][0],'/configuration/propositions/proposal-existing/decision');assert.equal(calls[1][1].revision,3);assert.equal(calls[1][1].action,'VALIDER');assert.equal(calls[1][1].pin,'222222')
})
test('création et modification : champs vides, activation explicite, identité figée et aucune publication optimiste',async()=>{
 const calls=[];h.op.write=async(...args)=>{calls.push(args);return{id:'saved'}};const data=configData(),state=hooks((i,v)=>i===0?'EGLISE':i===9?data:v)
 const inner=state.render(()=>page.TetikasaReceptionMeansPage()).type
 let view=state.render(()=>inner());treeNodes(view).find(n=>n.type==='button'&&n.props.children===receptionFr.create).props.onClick();view=state.render(()=>inner())
 let nodes=treeNodes(view);const inputs=nodes.filter(n=>n.type==='input');assert(inputs.every(n=>n.props.value===''||n.props.type==='checkbox'));assert(inputs.filter(n=>n.props.type==='checkbox').every(n=>n.props.checked===false))
 const change=(label,value)=>{view=state.render(()=>inner());const field=treeNodes(view).find(n=>n.type==='label'&&Array.isArray(n.props.children)&&n.props.children[0]===label);assert(field,label);field.props.children[1].props.onChange({target:{value}})}
 change(receptionFr.label,'NEW LABEL');change(receptionFr.identity,'PRIVATE TEST IDENTIFIER');change(receptionFr.holder,'TEST HOLDER');change(receptionFr.reason,'Motif nécessaire')
 view=state.render(()=>inner());treeNodes(view).find(n=>n.type===h.settings.FinancialPinInput).props.onChange('111111');view=state.render(()=>inner());treeNodes(view).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});await tick()
 assert.equal(calls[0][1].type,'DESTINATION');assert.equal(calls[0][1].donnees.actif,false);assert.equal(calls[0][1].donnees.publie,false);assert.equal(calls[0][1].donnees.coordonnees_publiques,null);assert.equal(calls[0][1].id_destination,undefined);assert.equal(data.destinations.length,1)
 const edited={original:destination,data:Object.fromEntries(['mode','perimetre','devise','libelle','identifiant_prive','titulaire','coordonnees_publiques','instructions','actif','publie'].map(k=>[k,destination[k]]))}
 const edit=hooks((i,v)=>i===0?'EGLISE':i===5?edited:i===8?'Motif de modification':i===9?configData():v)
 view=edit.render(()=>inner());nodes=treeNodes(view);for(const name of [receptionFr.identity,receptionFr.currency]){const field=nodes.find(n=>n.type==='label'&&Array.isArray(n.props.children)&&n.props.children[0]===name);assert.equal(field.props.children[1].props.readOnly,true)}
 nodes.find(n=>n.type===h.settings.FinancialPinInput).props.onChange('222222');view=edit.render(()=>inner());treeNodes(view).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});await tick();assert.equal(calls[1][1].id_destination,destination.id);assert.equal(calls[1][1].revision,5);assert.equal(destination.libelle,'OFFICIAL LABEL')
})
test('chargement : comptes/périmètres isolés, réponses tardives ignorées et panne affichée comme erreur',async()=>{
 const requests=[];h.financeGet=path=>new Promise((resolve,reject)=>requests.push({path,resolve,reject}));const state=hooks()
 state.render(()=>h.fields.useReceptionOptions('EGLISE'));state.flush();assert.equal(requests.length,2)
 state.render(()=>h.fields.useReceptionOptions('ZA'));state.flush();assert.equal(requests.length,4)
 requests.find(r=>r.path==='/moyens?perimetre=ZA').resolve(means('ZA'));requests.find(r=>r.path==='/destinations?perimetre=ZA').resolve([]);await tick();let value=state.render(()=>h.fields.useReceptionOptions('ZA'));assert.equal(value.status,'ready');assert(value.means.every(m=>m.perimetre==='ZA'))
 requests.find(r=>r.path==='/moyens?perimetre=EGLISE').resolve(means());requests.find(r=>r.path==='/destinations?perimetre=EGLISE').resolve([destination]);await tick();value=state.render(()=>h.fields.useReceptionOptions('ZA'));assert.equal(value.destinations.length,0)
 h.user.compte.id='other-account';value=state.render(()=>h.fields.useReceptionOptions('ZA'));assert.equal(value.status,'loading');assert.equal(value.destinations.length,0);state.flush();requests[4].reject(Error('Read failure'));requests[5].resolve([]);await tick();value=state.render(()=>h.fields.useReceptionOptions('ZA'));assert.equal(value.status,'error')
})
test('confirmation : liste gestion native uniquement et retrait des identifiants privés de la projection',async()=>{
 const requests=[];h.financeGet=async path=>{requests.push(path);return path.includes('/moyens')?means():[destination]}
 const state=hooks();state.render(()=>h.fields.useReceptionOptions('EGLISE',true,true));state.flush();await tick();const result=state.render(()=>h.fields.useReceptionOptions('EGLISE',true,true));assert.equal(result.status,'ready');assert(requests.some(p=>p.includes('gestion=1')));assert(!('identifiant_prive' in result.destinations[0]))
 requests.length=0;h.user.compte.role='MEMBRE';const memberState=hooks();memberState.render(()=>h.fields.useReceptionOptions('EGLISE',true,true));memberState.flush();await tick();assert(!requests.some(p=>p.includes('gestion=1')))
})
test('009 : panne des destinations identifiée, aucune disponibilité déduite, reprise manuelle uniquement',async()=>{
 let calls=0,failed=true;h.financeGet=async path=>{calls++;if(path.includes('destinations')&&failed)throw Object.assign(Error('Read failed'),{status:503,code:'PART_NOT_FOUND'});return path.includes('moyens')?means():[]};const state=hooks();state.render(()=>h.fields.useReceptionOptions('EGLISE'));state.flush();await tick();let result=state.render(()=>h.fields.useReceptionOptions('EGLISE'));assert.equal(result.status,'error');assert.equal(result.error.source,'destinations');assert.equal(result.error.status,503);assert.deepEqual(result.means,[]);assert.deepEqual(result.destinations,[]);assert.equal(calls,2);state.render(()=>h.fields.useReceptionOptions('EGLISE'));state.flush();await tick();assert.equal(calls,2);failed=false;result.reload();state.render(()=>h.fields.useReceptionOptions('EGLISE'));state.flush();await tick();result=state.render(()=>h.fields.useReceptionOptions('EGLISE'));assert.equal(result.status,'ready');assert.equal(calls,4)
});
test('raccordement et vérificateur : gardes, preuves conditionnelles, reprise stable et seule normalisation CRLF',async()=>{
 const source=await read('./TetikasaParticipationsPage.tsx'),route=await read('../../routes/AppRouter.tsx'),menu=await read('../../components/tetikasa/TetikasaNavigation.tsx'),shared=await read('../../components/tetikasa/TetikasaFinancialSettings.tsx')
 assert(source.includes('encaissement_effectif_verifie:checked'));assert(source.includes('reception_effective_verifiee:checked'));assert(source.includes('absence_reception_verifiee:checked'));assert(source.includes('selected.permissions.valider'));assert(source.includes("r.id_confirmateur!==user?.personne.id"));assert(source.includes('!uncertain&&!declarationReady'));assert(source.includes('!uncertain&&!receptionReady'))
 assert(menu.includes("...(access.grants?"));assert(menu.includes('/tetikasa/moyens-reception'));assert(route.includes('path="tetikasa/moyens-reception"'));assert(route.includes('role={["ADMIN", "PASTEUR"]}'))
 assert(shared.includes('attempt.current??='));assert(shared.includes('key:crypto.randomUUID()'));assert(shared.includes('const{pin,mot_de_passe,...safe}=body'))
 const sql=await read('../../../../backend_pitikorana/docs/modules/tetikasa-moyens-reception-verifications.sql');assert(sql.includes('md5(p.prosrc) as corps_md5_brut'));assert(sql.includes("replace(p.prosrc,chr(13)||chr(10),chr(10))=attendu.corps_lf"));assert(!sql.includes('trim(p.prosrc)'));assert(sql.includes('$corps_sql42$'))
 const migration=await read('../../../../backend_pitikorana/database/42_tetikasa_moyens_reception.sql'),expected=sql.match(/\$corps_sql42\$([\s\S]*?)\$corps_sql42\$/)[1],body=migration.match(/create or replace function public\.tetikasa_participation_integrite\(\)[\s\S]*?as \$integrite\$([\s\S]*?)\$integrite\$/)[1],lf=s=>s.replace(/\r\n/g,'\n');assert.equal(lf(expected),lf(body));assert.equal(createHash('md5').update(lf(expected)).digest('hex'),'546c67e5e1bdb8e19fa7156f19607496');assert.equal(lf(body),lf(lf(body).replace(/\n/g,'\r\n')))
})

test('cartes monétaires FR/MG : sept radios accessibles, états et champs conditionnels inchangés',()=>{
 for(const language of ['fr','mg']){h.language=language;const c=language==='fr'?receptionFr:receptionMg;for(const mode of types.receptionModes){const html=render(h.fields.ReceptionFields,{values:{mode},onChange(){},options:opts(),currency:'MGA',presentation:'cards'});assert.equal((html.match(/type="radio"/g)||[]).length,7);assert.equal((html.match(/checked=""/g)||[]).length,1);assert.equal((html.match(/type="radio"[^>]*disabled=""/g)||[]).length,5);assert(html.includes(c.modes[mode]));assert(html.includes(mode==='AUTRE'?c.precision:mode==='CHEQUE'?c.chequeReference:mode==='ESPECES'?c.paperReference:c.reference));assert(!html.includes('PRIVATE IDENTIFIER'))}}
 const c=render(h.fields.ReceptionFields,{values:{mode:'MVOLA'},onChange(){},options:opts({destinations:[destination]}),currency:'MGA',presentation:'cards'});assert(c.includes(receptionMg.sendWhere));assert(c.includes('PUBLISHED TEST TEXT'))
 for(const status of ['loading','error','idle']){const html=render(h.fields.ReceptionFields,{values:{mode:'MVOLA'},onChange(){},options:opts({status}),currency:'MGA',presentation:'cards'});assert.equal((html.match(/type="radio"[^>]*disabled=""/g)||[]).length,7);assert(!html.includes(receptionMg.noCoordinates))}
})

test('sélection par carte : même patch de réception, aucune écriture, verrou de correction conservé',()=>{
 const calls=[],view=h.fields.ReceptionFields({values:{mode:'MVOLA',id_compte_reception:'old'},onChange:p=>calls.push(p),options:opts(),currency:'MGA',presentation:'cards'}),radio=treeNodes(view).find(n=>n.type==='input'&&n.props.value==='ESPECES');radio.props.onChange();assert.deepEqual(calls,[{mode:'ESPECES',id_compte_reception:'',precision_moyen:''}]);assert.equal(radio.props.disabled,false)
 const locked=h.fields.ReceptionFields({values:{mode:'MVOLA'},onChange(){},options:opts(),currency:'MGA',presentation:'cards',confirmation:true,correction:true});assert(treeNodes(locked).filter(n=>n.type==='input'&&n.props.type==='radio').every(n=>n.props.disabled))
})
