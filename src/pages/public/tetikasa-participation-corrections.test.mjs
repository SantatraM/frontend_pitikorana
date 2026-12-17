import {workspaceFr,workspaceMg} from '../../components/tetikasa/receptionWorkspaceText.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import {renderToStaticMarkup} from 'react-dom/server'
import * as display from '../../components/tetikasa/participationDisplay.ts'
import * as budget from '../../utils/tetikasaBudget.ts'
import {receptionModes} from '../../types/tetikasaReception.ts'
import {receptionFr,receptionMg} from '../../i18n/tetikasaReception.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8'),compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,mod=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
const h={workspaceFr,workspaceMg,...display,...budget,language:'fr',receptionModes,readCalls:[],writeCalls:[],fileCalls:[],moves:[],runtime}
globalThis.__partFix=h
const model=await mod(compile(await read('../../components/tetikasa/receptionFormModel.ts')).replace(/import[^\n]+from[^\n]+;/,'const {receptionModes}=globalThis.__partFix;'));Object.assign(h,model)
const readinessCode=compile(await read('../../components/tetikasa/receptionWorkspaceModel.ts')).split('\n').map(line=>line.startsWith('import ')?(line.includes('tetikasaBudget')?'const {isDecimalWithin}=globalThis.__partFix;':line.includes('receptionFormModel')?'const {monetaryFormReady}=globalThis.__partFix;':''):line).join('\n');Object.assign(h,await mod(readinessCode))
const cash=await mod(compile(await read('../../i18n/tetikasaCash.ts')));h.cash=cash;const finance=await mod(compile(await read('../../i18n/tetikasaFinance.ts')).replace(/import[^\n]+from[^\n]+;/,'const {cashEventsFr,cashEventsMg}=globalThis.__partFix.cash;').replace('globalThis.__partFix.cash','globalThis.__partFix.cash'))

h.finance=finance;h.dict=()=>h.language==='mg'?finance.financeMg:finance.financeFr
const lookup=(dict,path)=>path.split('.').reduce((v,k)=>v?.[k],dict)
h.t=key=>key.startsWith('finance.')?lookup(h.dict(),key.slice(8))??key:key.startsWith('tonona.natures.')?key.slice(14):key
const jsx=(type,props)=>{if(props?.id==='tet-participation-detail'&&props.ref)props.ref.current={scrollIntoView:()=>h.moves.push('scroll'),focus:()=>h.moves.push('focus')};return{type,props:props??{}}};h.jsx=jsx
const nodes=(n,type)=>Array.isArray(n)?n.flatMap(x=>nodes(x,type)):n&&typeof n==='object'?[...(n.type===type?[n]:[]),...nodes(n.props?.children,type)]:[]
const text=n=>Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):n==null?'':String(n)
const tick=()=>new Promise(r=>setImmediate(r)),deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}}
class ApiError extends Error{constructor(status){super('Local test');this.status=status}}h.ApiError=ApiError
function hooks(){let cursor=0;const slots=[],effects=[];h.state=v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return[slots[i],n=>slots[i]=typeof n==='function'?n(slots[i]):n]};h.ref=v=>{const i=cursor++;return slots[i]??(slots[i]={current:v})};h.callback=(f,deps)=>{const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i].deps[n]))slots[i]={deps,value:f};return slots[i].value};h.effect=(f,deps)=>{const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i].deps[n])){const previous=slots[i];slots[i]={deps};effects.push(()=>{previous?.cleanup?.();slots[i].cleanup=f()})}};return{render:f=>{cursor=0;return f()},async flush(){effects.splice(0).forEach(f=>f());await tick()}}}
const source=await read('./TetikasaParticipationsPage.tsx')
const pageCode=compile(source.replace('function ParticipationContent(', 'export function ParticipationContent(')).split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('.css'))return ''
 const names=line.match(/\{([^}]+)\}/)?.[1]
 if(line.includes('jsx-runtime'))return 'const _jsx=globalThis.__partFix.jsx,_jsxs=_jsx,_Fragment="fragment";'
 if(line.includes("from 'react'"))return 'const useState=(...a)=>globalThis.__partFix.state(...a),useRef=(...a)=>globalThis.__partFix.ref(...a),useCallback=(...a)=>globalThis.__partFix.callback(...a),useEffect=(...a)=>globalThis.__partFix.effect(...a);'
 if(line.includes('react-router-dom'))return 'const Link="a",useParams=()=>({}),useSearchParams=()=>[globalThis.__partFix.query];'
 if(line.includes('lucide-react'))return 'const {'+names+'}=new Proxy({},{get:(_,key)=>key});'
 if(line.includes('useAuth'))return 'const useAuth=()=>({user:globalThis.__partFix.user});'
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__partFix.language,t:globalThis.__partFix.t});'
 if(line.includes('apiClient'))return 'const ApiError=globalThis.__partFix.ApiError;'
 if(line.includes('TetikasaReceptionWorkspace'))return 'const ReceptionFilters="filters",useWorkspaceText=()=>globalThis.__partFix.language==="mg"?globalThis.__partFix.workspaceMg:globalThis.__partFix.workspaceFr;'
 if(line.includes('receptionWorkspaceModel'))return 'const {missingConfirmation,ordinaryReceptionOpen}=globalThis.__partFix;'
 if(line.includes('participationDisplay'))return 'const {'+names+'}=globalThis.__partFix;'
 if(line.includes('ParticipationHistory'))return 'const ParticipationHistory="history";'
 if(line.includes('tetikasaTrustText'))return 'const trustFr={title:"Confiance",explanation:"Sans projet"},trustMg=trustFr;'
 if(line.includes('TetikasaParticipationPresentation'))return 'const ParticipationNatureCards="natures",ParticipationProjectSummary="summary",ParticipationRecap="recap",useParticipationText=()=>({money:"Lela-vola",formMoney:"Money",formOther:"Other"});'
 if(line.includes('TetikasaReceptionFields'))return 'const ReceptionFields="reception-fields",useReceptionText=()=>globalThis.__partFix.language==="mg"?globalThis.__partFix.receptionMg:globalThis.__partFix.receptionFr,useReceptionOptions=scope=>globalThis.__partFix.options(scope);'
 if(line.includes('receptionFormModel'))return 'const {'+names+'}=globalThis.__partFix;'
 if(line.includes('TetikasaUI'))return 'const ModuleHeading="heading",ParticipationGuide="guide",ProjectPhoto="photo",useTetikasaUI=()=>({management:"OLD TITLE",personal:"Personnel",pending:"Déclarations et suivi",validated:"Réceptions officielles"});'
 if(line.includes('TetikasaFinancialSettings'))return 'const FinancialPinLink="pin-link";'
 if(line.includes('TetikasaFunding'))return 'const TetikasaFunding="funding";'
 if(line.includes('tetikasaBudget'))return 'const {'+names+'}=globalThis.__partFix;'
 if(line.includes('/api/'))return names.split(',').map(n=>n.trim()).map(n=>'const '+n+'=(...a)=>globalThis.__partFix.api.'+n+'(...a);').join('')
 throw Error('Unmapped import '+line)
}).join('\n')
const page=await mod(pageCode);Object.assign(h,{receptionFr,receptionMg})
const project={id:'project-local',titre:'Projet local autorisé',statut:{code:'MISOKATRA'},perimetre_financier:'EGLISE',devise:'MGA',participations_ouvertes:true,responsables:[],ressources:[{id:'resource-local',description:'Ressource liée'}],budget:[{id:'budget-local',designation:'Ligne liée'}],total_budget_calcule:'1800000.00'}
const detail=(id,patch={})=>({id,reference:'PAR-LOCAL-'+id,statut:'DECLAREE',contributeur:'Contributeur local '+id,id_projet:project.id,projet:{titre:project.titre,perimetre_financier:'EGLISE'},nature:'LELA_VOLA',devise:'MGA',montant_declare:'200000.00',quantite_declaree:null,date_declaree:'2026-12-15',mode:'ESPECES',reference_externe_declaree:'PAPIER-LOCAL-'+id,permissions:{confirmer:true,valider:true},pieces:[],receptions:[],historique:[],...patch})
const row=id=>({id,reference:'PAR-LOCAL-'+id,id_projet:project.id,titre:project.titre,nature:'LELA_VOLA',statut:'DECLAREE',date_creation:'2026-12-15T06:00:00Z',officielle:false})
async function setup({gestion=true,projectId,query='',language='fr',reader=id=>Promise.resolve(detail(id)),manager=true}={}){
 h.language=language;h.query=new URLSearchParams(query);h.user={compte:{id:'account-local',role:manager?'ADMIN':'MEMBRE',statut:'ACTIF'},personne:{id:'person-local',nom:'Nom local'}};h.readCalls=[];h.writeCalls=[];h.fileCalls=[];h.moves=[];h.options=scope=>({status:scope?'ready':'idle',means:receptionModes.map(mode=>({mode,actif:true,perimetre:'EGLISE'})),destinations:[],reload(){}})
 h.write=async()=>{throw Error('Unexpected write')};h.upload=async()=>({id:'piece-local',etat:'DISPONIBLE'})
 h.api={getFinanceContext:async()=>({gestionnaire:manager,pin_eligible:manager,habilitations:[]}),getParticipations:async(...args)=>{h.readCalls.push(['list',...args]);return{items:[row('A'),row('B')],page:1}},getPersonalReceipts:async()=>[],financeGet:async()=>[],getTetikasa:async()=>({data:project}),getMyTonona:async()=>({data:{items:[]}}),cashGet:async()=>({id_projet:project.id,titre:project.titre,perimetre_financier:'EGLISE',devise:'MGA'}),getParticipation:async id=>{h.readCalls.push(['detail',id]);return reader(id)},financeWrite:async(...a)=>{h.writeCalls.push(a);return h.write(...a)},sendPiece:async(...a)=>{h.fileCalls.push(a);return h.upload(...a)},downloadFinance:async(...a)=>h.fileCalls.push(a)}
 const state=hooks(),render=()=>state.render(()=>page.ParticipationContent({gestion,projectId}));render();await state.flush();render();await state.flush();return{state,render}
}
const consult=(tree,id)=>nodes(nodes(tree,'tr').find(r=>text(r).includes('PAR-LOCAL-'+id)),'button').find(b=>b.props.className==='tet-consult')
const panel=tree=>nodes(tree,'section').find(s=>s.props.id==='tet-participation-detail')
const button=(tree,label)=>nodes(tree,'button').find(b=>label===finance.financeFr.confirm?b.props['data-action']==='open-reception':text(b)===label)
const formOf=tree=>nodes(tree,'form')[0]

test('032 : Consulter ouvre la bonne fiche au-dessus du tableau, chargement, focus et défilement explicites',async()=>{
 const pending=deferred(),{state,render}=await setup({reader:()=>pending.promise});let tree=render();consult(tree,'A').props.onClick();tree=render();assert.equal(panel(tree).props['aria-busy'],true);assert(text(panel(tree)).includes(display.participationRecordsFr.loading));assert(!button(panel(tree),finance.financeFr.confirm));await state.flush();assert(h.moves.includes('scroll'));assert(h.moves.includes('focus'));pending.resolve(detail('A'));await tick();tree=render();assert(text(panel(tree)).includes('PAR-LOCAL-A'));assert(!text(panel(tree)).includes('PAR-LOCAL-B'));assert.deepEqual(h.readCalls.filter(r=>r[0]==='detail'),[['detail','A']]);assert.equal(h.writeCalls.length,0);assert.equal(nodes(tree,'pin-link').length,1)
 assert(source.indexOf('id="tet-participation-detail"')<source.indexOf('className="tet-declaration-list"'));assert.equal(panel(tree).props.tabIndex,-1)
})
test('032 : sélection A puis B, réponse A tardive ignorée ; ancienne fiche inaccessible pendant le chargement',async()=>{
 const a=deferred(),b=deferred(),{render}=await setup({reader:id=>id==='A'?a.promise:b.promise});let tree=render();consult(tree,'A').props.onClick();tree=render();consult(tree,'B').props.onClick();tree=render();b.resolve(detail('B'));await tick();tree=render();assert(text(panel(tree)).includes('PAR-LOCAL-B'));a.resolve(detail('A'));await tick();tree=render();assert(text(panel(tree)).includes('PAR-LOCAL-B'));assert(!text(panel(tree)).includes('PAR-LOCAL-A'))
})
for(const status of [403,404,503])test('032 : erreur '+status+' visible, aucun accès financier ni ancienne fiche',async()=>{
 const {render}=await setup({reader:()=>Promise.reject(new ApiError(status))});let tree=render();consult(tree,'A').props.onClick();await tick();tree=render();assert.equal(panel(tree).props['aria-busy'],false);assert.equal(nodes(panel(tree),'div').filter(n=>n.props.role==='alert').length,1);assert(!button(panel(tree),finance.financeFr.confirm));assert(button(panel(tree),display.participationRecordsFr.retry));assert(!text(panel(tree)).includes('PAPIER-LOCAL-A'));assert.equal(h.writeCalls.length,0)
})
test('032 : une réponse avec un autre identifiant est refusée',async()=>{
 const {render}=await setup({reader:()=>Promise.resolve(detail('WRONG'))});consult(render(),'A').props.onClick();await tick();const tree=render();assert(text(panel(tree)).includes(display.participationRecordsFr.mismatch));assert(!button(tree,finance.financeFr.confirm))
})
test('droits de confirmation et validation indépendante inchangés, PIN personnel et preuve privée conservés',async()=>{
 let current=detail('A',{permissions:{confirmer:false,valider:true},receptions:[{id:'r',reference:'REC-LOCAL',statut:'A_VALIDER',montant:'200000.00',id_confirmateur:'person-local',date_reception:'2026-12-15',source_valeur:'INCONNUE'}]});const {render}=await setup({reader:()=>Promise.resolve(current)});consult(render(),'A').props.onClick();await tick();let tree=render();assert(!button(tree,finance.financeFr.confirm));assert(!button(tree,finance.financeFr.validate));current=detail('A');consult(tree,'A').props.onClick();await tick();tree=render();button(tree,finance.financeFr.confirm).props.onClick();tree=render();const pin=nodes(tree,'input').find(n=>n.props.type==='password');assert(pin);assert.equal(pin.props.pattern,'[0-9]{6}');assert.equal(pin.props.maxLength,6);assert.equal(nodes(tree,'reception-fields')[0].props.confirmation,true);assert.equal(h.writeCalls.length,0)
})
test('020–031 : onglet suivi via lien profond, références distinctes, dépôt et état vide selon le circuit existant',async()=>{
 const {render}=await setup({gestion:false,manager:false,query:'section=declarations&dossier=A'});let tree=render();assert(button(tree,'Déclarations et suivi').props['aria-pressed']);assert(!nodes(tree,'a').some(a=>a.props.to==='/tetikasa/participations'));assert(text(panel(tree)).includes('PAR-LOCAL-A'));assert(text(panel(tree)).includes('PAPIER-LOCAL-A'));assert(text(panel(tree)).includes(display.participationRecordsFr.proofEmpty));const proof=nodes(panel(tree),'details').find(d=>d.props.className==='tet-private-proof');assert(nodes(proof,'input').some(n=>n.props.type==='file'));assert(!button(tree,finance.financeFr.confirm));assert(!text(tree).includes(finance.financeFr.reference));assert.equal(h.writeCalls.length,0)
})
test('031 : dépôt privé réutilise la déclaration sélectionnée, le fichier et une clé stable ; aucun téléchargement public',async()=>{
 const {render}=await setup({gestion:false,manager:false,query:'section=declarations&dossier=A'});let tree=render();const proof=nodes(tree,'details').find(d=>d.props.className==='tet-private-proof'),file={name:'preuve-locale.pdf',type:'application/pdf',size:20};nodes(proof,'input')[0].props.onChange({target:{files:[file]}});tree=render();const updated=nodes(tree,'details').find(d=>d.props.className==='tet-private-proof');button(updated,finance.financeFr.upload).props.onClick();await tick();assert.equal(h.fileCalls[0][0],'A');assert.equal(h.fileCalls[0][1],file);assert.match(h.fileCalls[0][2],/^[a-f0-9-]{36}$/);assert.equal(h.writeCalls.length,0)
})
async function readyDeclaration({query='',scope=true}={}){
 const page=await setup({gestion:false,projectId:query.includes('tahirim')?undefined:project.id,query,manager:false});if(!scope)h.options=()=>({status:'idle',means:[],destinations:[],reload(){}})
 let tree=page.render(),form=formOf(tree);nodes(form,'input').find(n=>n.props.required&&n.props.type==='text').props.onChange({target:{value:'200000.00'}});tree=page.render();nodes(tree,'reception-fields')[0].props.onChange({reference_externe_declaree:'PAPIER-LOCAL'});return page
}
test('013–019 : vérification avant envoi, projet/affectation, montant exact, référence générée et formulaire retiré après succès',async()=>{
 const {render}=await readyDeclaration();h.write=async()=>({id:'NEW-LOCAL',reference:'PAR-NEW-LOCAL'});let tree=render();await formOf(tree).props.onSubmit({preventDefault(){}});tree=render();assert(text(tree).includes('200 000 Ar'));assert(text(tree).includes(project.titre));assert(text(tree).includes(display.participationRecordsFr.general));assert(text(tree).includes(display.participationRecordsFr.paperReference));assert(!text(tree).includes(finance.financeFr.reference));await formOf(tree).props.onSubmit({preventDefault(){}});tree=render();assert.equal(nodes(tree,'form').length,0);assert(text(tree).includes('PAR-NEW-LOCAL'));const follow=nodes(tree,'a').find(a=>text(a)===display.participationRecordsFr.follow);assert.equal(follow.props.to,'/tetikasa/participations?section=declarations&dossier=NEW-LOCAL');assert.equal(h.writeCalls.length,1);assert.equal(h.writeCalls[0][1].id_projet,project.id);assert.equal(h.writeCalls[0][1].montant_declare,'200000.00');button(tree,display.participationRecordsFr.newDeclaration).props.onClick();tree=render();assert.equal(nodes(tree,'form').length,1);assert.equal(h.writeCalls.length,1);assert(!nodes(formOf(tree),'input').some(i=>i.props.value==='200000.00'))
})
test('017 : échec réseau conserve les champs et la clé ; aucun rejeu automatique ni nouvelle déclaration',async()=>{
 const {render}=await readyDeclaration();h.write=async()=>{throw Error('Network fixture')};let tree=render();await formOf(tree).props.onSubmit({preventDefault(){}});tree=render();await formOf(tree).props.onSubmit({preventDefault(){}});tree=render();assert.equal(h.writeCalls.length,1);assert(nodes(tree,'input').some(i=>i.props.value==='200000.00'));assert(!button(tree,display.participationRecordsFr.newDeclaration));h.write=async()=>({id:'NEW-LOCAL',reference:'PAR-NEW-LOCAL'});await formOf(tree).props.onSubmit({preventDefault(){}});assert.equal(h.writeCalls.length,2);assert.equal(h.writeCalls[0][2],h.writeCalls[1][2]);assert.deepEqual(h.writeCalls[0][1],h.writeCalls[1][1])
})
test('012 : périmètre absent reste explicite et ne devient jamais EGLISE automatiquement',async()=>{
 const {render}=await readyDeclaration({scope:false});const tree=render();assert(text(tree).includes('Money'));assert(button(tree,finance.financeFr.review).props.disabled);assert.equal(h.writeCalls.length,0);assert(!source.includes("perimetre_financier:'EGLISE'"))
})
test('033–037 : administration sans raccourcis personnels, intitulé correct et informations de liste limitées au contrat',async()=>{
 const {render}=await setup();const tree=render();assert.equal(nodes(tree,'heading')[0].props.title,display.participationRecordsFr.management);assert(tree.props.className.includes('tet-participation-records'));assert(!nodes(tree,'a').some(n=>['/tetikasa/tononako','/tetikasa/participations'].includes(n.props.to)));assert(text(tree).includes(display.participationRecordsFr.listLimit));assert(text(tree).includes(display.participationRecordsFr.reference));assert(!text(tree).includes(finance.financeFr.reference));assert.equal(h.readCalls.filter(c=>c[0]==='detail').length,0)
})
test('dates civiles/instants, décimales exactes, sept libellés et parité FR/MG',()=>{
 assert.deepEqual(Object.keys(display.participationRecordsFr),Object.keys(display.participationRecordsMg));for(const language of ['fr','mg']){const c=language==='mg'?display.participationRecordsMg:display.participationRecordsFr;for(const mode of receptionModes){const label=display.referenceLabel(mode,c);assert(label);assert(!/MVola/.test(label))}assert(display.localParticipationDate('2026-12-15',language).includes('15'));assert(display.localParticipationDate('2026-12-15T23:59:59Z',language,true).includes('02:59:59'))}assert.equal(budget.formatBudgetAmount('9999999999999999.99','MGA'),'9 999 999 999 999 999,99 Ar');assert.equal(budget.formatBudgetQuantity('4.000'),'4')
})
test('026 : historique lisible, valeurs avant/après exactes, dates locales, sans JSON ni clés privées',async()=>{
 const baseHistory=await mod(compile(await read('../../components/tetikasa/tetikasaHistoryPresentation.ts')));Object.assign(h,baseHistory)
 const code=compile(await read('../../components/tetikasa/ParticipationHistory.tsx')).split('\n').map(line=>{
  if(!line.startsWith('import '))return line
  if(line.includes('jsx-runtime'))return 'const _jsx=globalThis.__partFix.runtime.jsx,_jsxs=globalThis.__partFix.runtime.jsxs,_Fragment=globalThis.__partFix.runtime.Fragment;'
  const names=line.match(/\{([^}]+)\}/)?.[1]
  if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__partFix.language,t:globalThis.__partFix.t});'
  if(line.includes('TetikasaReceptionFields'))return 'const useReceptionText=()=>globalThis.__partFix.receptionFr;'
  return 'const {'+names+'}=globalThis.__partFix;'
 }).join('\n'),{ParticipationHistory}=await mod(code)
 h.language='fr';const events=[{action:'CORRECTION_PROPOSEE',date_action:'2026-12-15T10:12:34Z',donnees_avant:{montant:'200000.00',reference_externe:'PAPIER-LOCAL',mode:'ESPECES',id_compte_auteur:'PRIVATE-ACCOUNT',pin:'PRIVATE-PIN'},donnees_apres:{montant:'0.00',reference_externe:'PAPIER-LOCAL',mode:'ESPECES',id_compte_auteur:'PRIVATE-OTHER',pin:'SECRET'}}],original=JSON.stringify(events),html=renderToStaticMarkup(React.createElement(ParticipationHistory,{events,currency:'MGA'}));assert(html.includes('200 000 Ar'));assert(html.includes('0 Ar'));assert(html.includes('13:12:34'));assert(html.includes('Avant'));assert(html.includes('Après'));assert(html.includes('<details>'));assert(!html.includes('<pre'));assert(!html.includes('PRIVATE'));assert(!html.includes('SECRET'));assert(!html.includes('id_compte'));assert.equal(JSON.stringify(events),original)
})

test('confirmation simulée : même endpoint, montant constaté, PIN et justificatif signé ; aucune validation implicite',async()=>{
 const selected=detail('A',{pieces:[{id:'piece-local',nom:'preuve-locale.pdf',id_auteur:'account-local',mime:'application/pdf',taille:20}]});const {render}=await setup({reader:()=>Promise.resolve(selected)});h.write=async()=>({id:'RECEPTION-LOCAL',reference:'REC-LOCAL'});consult(render(),'A').props.onClick();await tick();let tree=render();button(tree,finance.financeFr.confirm).props.onClick();tree=render();nodes(tree,'input').find(i=>i.props.type==='password').props.onChange({target:{value:'123456'}});tree=render();const proofSelect=nodes(tree,'label').find(l=>text(l).startsWith(finance.financeFr.proofSelect));nodes(proofSelect,'select')[0].props.onChange({target:{value:'piece-local'}});tree=render();nodes(tree,'input').find(i=>i.props.type==='checkbox'&&i.props.required).props.onChange({target:{checked:true}});tree=render();formOf(tree).props.onSubmit({preventDefault(){}});await tick();assert.equal(h.writeCalls.length,1);const[path,body,key]=h.writeCalls[0];assert.equal(path,'/A/receptions');assert.equal(body.montant,'200000.00');assert.equal(body.pin,'123456');assert.equal(body.id_piece,'piece-local');assert.equal(body.recu_signe_verifie,true);assert.equal(body.credit_reel_verifie,false);assert.match(key,/^[a-f0-9-]{36}$/)
})
test('MG et responsive : textes réels, statuts, boutons accessibles, tableaux défilants sans masquer de colonnes',async()=>{
 const {render}=await setup({language:'mg'});let tree=render();assert.equal(nodes(tree,'heading')[0].props.title,display.participationRecordsMg.management);consult(tree,'A').props.onClick();await tick();tree=render();assert(text(panel(tree)).includes(display.participationRecordsMg.declaredDate));assert(text(panel(tree)).includes(finance.financeMg.states.DECLAREE));const css=await read('./TetikasaParticipations.css');assert(css.includes('.tet-ui.tet-finance.tet-participation-records{background:#fff'));assert(css.includes('white-space:nowrap;min-width:86px'));assert(css.includes('@media(max-width:1000px)'));assert(css.includes('@media(max-width:600px)'));assert(css.includes('overflow-x:auto'));assert(!css.includes('sidebar'));assert(!css.includes('display:none'))
})

test('032 : reprise explicite après erreur sur le même identifiant, sans requête répétée automatique',async()=>{
 let fail=true;const {render}=await setup({reader:()=>fail?Promise.reject(Error('Local network')):Promise.resolve(detail('A'))});consult(render(),'A').props.onClick();await tick();let tree=render();assert.equal(h.readCalls.filter(c=>c[0]==='detail').length,1);fail=false;button(panel(tree),display.participationRecordsFr.retry).props.onClick();await tick();tree=render();assert(text(panel(tree)).includes('PAR-LOCAL-A'));assert.deepEqual(h.readCalls.filter(c=>c[0]==='detail'),[['detail','A'],['detail','A']]);assert.equal(h.writeCalls.length,0)
})
test('031 : pièce autorisée consultable uniquement par le téléchargement authentifié existant',async()=>{
 const piece={id:'private-local',nom:'preuve-locale.pdf',id_auteur:'account-local',mime:'application/pdf',taille:20};const {render}=await setup({gestion:false,manager:false,query:'dossier=A',reader:()=>Promise.resolve(detail('A',{pieces:[piece]}))});const tree=render(),proof=nodes(panel(tree),'details').find(d=>d.props.className==='tet-private-proof');assert(!text(proof).includes(display.participationRecordsFr.proofEmpty));button(proof,finance.financeFr.file).props.onClick();await tick();assert.deepEqual(h.fileCalls,[['/pieces/private-local','preuve-locale.pdf']]);assert(!nodes(proof,'a').length)
})

test('séparation : la fiche déclarée appartient au suivi ; l’onglet officiel ne l’affiche pas comme réception validée',async()=>{
 const {render}=await setup({gestion:false,manager:false,query:'dossier=A'});let tree=render();assert(panel(tree));button(tree,'Réceptions officielles').props.onClick();tree=render();assert(!panel(tree));assert(button(tree,'Réceptions officielles').props['aria-pressed']);button(tree,'Déclarations et suivi').props.onClick();tree=render();assert(text(panel(tree)).includes('PAR-LOCAL-A'));assert.equal(h.readCalls.filter(c=>c[0]==='detail').length,1);assert.equal(h.writeCalls.length,0)
})

test('032 : réponse incomplète rendue comme erreur locale, sans fiche ni action financière',async()=>{
 const {render}=await setup({reader:()=>Promise.resolve({id:'A',reference:'PAR-LOCAL-A'})});consult(render(),'A').props.onClick();await tick();const tree=render();assert(text(panel(tree)).includes(display.participationRecordsFr.invalid));assert(!button(panel(tree),finance.financeFr.confirm));assert.equal(h.writeCalls.length,0)
})

test('009 : catégories et filtres transmis au serveur ; retour à la liste conserve filtre et page',async()=>{
 const {state,render}=await setup();h.api.getParticipations=async(...args)=>{h.readCalls.push(['list',...args]);return{items:[{...row('A'),contributeur:'Nom autorisé'}],total:41,page:args[2]}};
 button(render(),workspaceFr.categories.tous).props.onClick();render();await state.flush();let tree=render();let filters=nodes(tree,'filters')[0];filters.props.onChange({contributeur:'Nom hors page',mode:'CHEQUE'});tree=render();nodes(tree,'filters')[0].props.onApply();render();await state.flush();tree=render();button(tree,finance.financeFr.next).props.onClick();render();await state.flush();tree=render();assert.deepEqual(h.readCalls.filter(c=>c[0]==='list').at(-1).slice(1),[true,undefined,2,{contributeur:'Nom hors page',mode:'CHEQUE',categorie:'tous'}]);consult(tree,'A').props.onClick();await tick();tree=render();button(panel(tree),workspaceFr.list).props.onClick();tree=render();assert.equal(panel(tree).props.hidden,true);assert.equal(nodes(tree,'filters')[0].props.value.contributeur,'Nom hors page');assert(text(tree).includes('41 '+workspaceFr.total));assert.equal(h.readCalls.filter(c=>c[0]==='detail').length,1);assert.equal(h.writeCalls.length,0)
});

test('009 : les onglets et le retour liste conservent la saisie ; changer de dossier demande confirmation',async()=>{
 const {render}=await setup();consult(render(),'A').props.onClick();await tick();let tree=render();button(tree,finance.financeFr.confirm).props.onClick();tree=render();nodes(formOf(tree),'input').find(i=>i.props.value==='200000.00').props.onChange({target:{value:'222222.22'}});tree=render();button(panel(tree),workspaceFr.history).props.onClick();tree=render();assert(nodes(formOf(tree),'input').some(i=>i.props.value==='222222.22'));button(panel(tree),workspaceFr.list).props.onClick();tree=render();consult(tree,'A').props.onClick();tree=render();assert(nodes(formOf(tree),'input').some(i=>i.props.value==='222222.22'));const previous=globalThis.window;let asked=0;globalThis.window={confirm:()=>{asked++;return false}};try{consult(tree,'B').props.onClick();await tick();assert.equal(asked,1);assert.equal(h.readCalls.filter(c=>c[0]==='detail').length,1);assert(text(panel(render())).includes('PAR-LOCAL-A'))}finally{globalThis.window=previous}assert.equal(h.writeCalls.length,0)
});

test('009 : bouton définitif bloqué avant pièce, attestation et PIN ; ouverture distincte',async()=>{
 const {render}=await setup();consult(render(),'A').props.onClick();await tick();let tree=render();assert(button(tree,workspaceFr.openConfirm));button(tree,workspaceFr.openConfirm).props.onClick();tree=render();const final=nodes(tree,'button').find(b=>b.props['data-action']==='confirm-reception');assert.equal(text(final),workspaceFr.finalConfirm);assert.equal(final.props.disabled,true);assert(text(tree).includes(workspaceFr.piece));assert(text(tree).includes(workspaceFr.attestation));assert(text(tree).includes(workspaceFr.pin));await formOf(tree).props.onSubmit({preventDefault(){}});assert.equal(h.writeCalls.length,0)
});

test('009 : sept moyens, quatre apports et inconnue/zéro respectent les exigences existantes',()=>{
 const selected=detail('A',{pieces:[{id:'p',id_auteur:'account-local'}]}),base={selected,values:{montant:'200000.00',date_reception:'2026-12-15',reference_externe:'EXT',mode:'ESPECES'},piece:'p',pin:'123456',checked:true,applicable:false,reason:'',correction:false,zero:false,status:'ready',means:receptionModes.map(mode=>({mode,actif:true})),historical:[],account:'account-local'};
 for(const mode of receptionModes){const candidate={...base,values:{...base.values,mode,id_compte_reception:mode==='ESPECES'?'':'destination',precision_moyen:mode==='AUTRE'?'Précision nécessaire':''}};assert.deepEqual(h.missingConfirmation(candidate),[],mode);if(mode!=='ESPECES')assert(h.missingConfirmation({...candidate,values:{...candidate.values,id_compte_reception:''}}).includes('means'));assert(h.missingConfirmation({...candidate,status:'error'}).includes('means'))}
 for(const nature of ['FITAOVANA_ZAVATRA','ASA_FAHAIZA_MANAO','FITATERANA','HAFA']){const candidate={...base,selected:{...selected,nature},values:{date_reception:'2026-12-15',quantite:'',unite:'',source_valeur:'INCONNUE'},pin:''};assert.deepEqual(h.missingConfirmation(candidate),[],nature);assert(h.missingConfirmation({...candidate,values:{...candidate.values,quantite:'2'}}).includes('quantity'))}
 assert(h.missingConfirmation({...base,values:{...base.values,montant:'0'}}).includes('amount'));assert.deepEqual(h.missingConfirmation({...base,values:{...base.values,montant:'0'},correction:true,zero:true,reason:'Absence constatée'}),[]);assert.deepEqual(Object.keys(workspaceFr),Object.keys(workspaceMg));assert.deepEqual(Object.keys(workspaceFr.categories),Object.keys(workspaceMg.categories))
});

test('009 : décision indépendante, libellés réels et motif obligatoire seulement pour refus/correction',async()=>{
 const r={id:'r',reference:'REC-DECISION',statut:'A_VALIDER',montant:'200000.00',id_confirmateur:'other-person',confirmateur_nom:'Confirmateur historique',date_confirmation:'2026-12-15T06:00:00Z',date_reception:'2026-12-15',source_valeur:'INCONNUE'};const {render}=await setup({reader:()=>Promise.resolve(detail('A',{receptions:[r]}))});consult(render(),'A').props.onClick();await tick();let tree=render();button(tree,finance.financeFr.validate).props.onClick();tree=render();let form=nodes(tree,'form').find(f=>f.props['data-operation']==='decision');assert(text(form).includes('REC-DECISION'));assert(text(form).includes('Confirmateur historique'));assert(text(form).includes(workspaceFr.validate));assert(!nodes(form,'textarea').some(i=>i.props.required));assert(nodes(form,'button').at(-1).props.disabled);nodes(form,'input').find(i=>i.props.type==='password').props.onChange({target:{value:'123456'}});tree=render();form=nodes(tree,'form').find(f=>f.props['data-operation']==='decision');assert.equal(nodes(form,'button').at(-1).props.disabled,false);button(tree,finance.financeFr.refuse).props.onClick();tree=render();form=nodes(tree,'form').find(f=>f.props['data-operation']==='decision');assert(text(form).includes(workspaceFr.refuse));assert(nodes(form,'textarea').some(i=>i.props.required));assert.equal(h.writeCalls.length,0)
});
