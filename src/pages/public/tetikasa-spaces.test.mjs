import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import * as router from 'react-router-dom'
import {renderToStaticMarkup} from 'react-dom/server'
import * as model from '../../components/tetikasa/tetikasaNavigationData.ts'
import {isListedProjectOpen} from '../../components/tetikasa/tetikasaListData.ts'
import {formatBudgetAmount} from '../../utils/tetikasaBudget.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const realReact={...React,useState:v=>React.useState(v===null&&globalThis.__spaces.initialNull!==undefined?globalThis.__spaces.initialNull:v)}
class ApiError extends Error{constructor(status){super('fixture');this.status=status}}
const h={React:realReact,runtime,icons,router,model,isListedProjectOpen,formatBudgetAmount,ApiError,language:'fr',user:{compte:{id:'actor',role:'MEMBRE',statut:'ACTIF'}},financeWrite:()=>{throw Error('No network')},financeGet:()=>{throw Error('No network')},cashGet:()=>{throw Error('No network')},getFinanceContext:()=>{throw Error('No network')},getTetikasa:()=>{throw Error('No network')}}
globalThis.__spaces=h
async function load(path){const source=ts.transpileModule(await read(path),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('.css'))return ''
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__spaces.runtime.jsx,_jsxs=globalThis.__spaces.runtime.jsxs,_Fragment=globalThis.__spaces.runtime.Fragment;'
 if(line.includes("from 'react'")){const names=line.match(/\{([^}]+)\}/)[1].split(',').map(x=>x.trim());return names.map(name=>'const '+name+'=(...a)=>globalThis.__spaces.React.'+name+'(...a);').join('')}
 if(line.includes('react-router-dom'))return 'const '+line.match(/import (\{.*\})/)[1]+'=globalThis.__spaces.router;'
 if(line.includes('lucide-react'))return 'const '+line.match(/import (\{.*\})/)[1]+'=globalThis.__spaces.icons;'
 if(line.includes('hooks/useAuth'))return 'const useAuth=()=>({user:globalThis.__spaces.user});'
 if(line.includes('hooks/useLanguage'))return 'const useLanguage=()=>({language:globalThis.__spaces.language,t:key=>key});'
 if(line.includes('tetikasaNavigationData'))return 'const {navigationFr,navigationMg,projectAccess,participationPath}=globalThis.__spaces.model;'
 if(line.includes('tetikasaListData'))return 'const {isListedProjectOpen}=globalThis.__spaces;'
 if(line.includes('tetikasaBudget'))return 'const {formatBudgetAmount}=globalThis.__spaces;'
 if(line.includes('api/apiClient'))return 'const {ApiError}=globalThis.__spaces;'
 if(line.includes('api/tetikasaParticipation'))return 'const financeWrite=(...a)=>globalThis.__spaces.financeWrite(...a),financeGet=(...a)=>globalThis.__spaces.financeGet(...a),getFinanceContext=(...a)=>globalThis.__spaces.getFinanceContext(...a);'
 if(line.includes('api/tetikasaCash'))return 'const cashGet=(...a)=>globalThis.__spaces.cashGet(...a);'
 if(line.includes('api/tetikasa'))return 'const getTetikasa=(...a)=>globalThis.__spaces.getTetikasa(...a);'
 if(line.includes('TetikasaNavigation'))return 'const {useTetikasaNavigationText}=globalThis.__spaces.nav;'
 if(line.includes('TetikasaFinancialSettings'))return 'const {FinancialPinInput,FinancialPinLink,useFinancialSettingsWrite}=globalThis.__spaces.settings;'
 if(line.includes('TetikasaUI'))return 'const ModuleHeading=({title})=>globalThis.__spaces.runtime.jsx("h1",{children:title});'
 if(line.includes('.css'))return ''
 throw Error('Unexpected import '+line)
}).join('\n');return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))}
h.nav=await load('../../components/tetikasa/TetikasaNavigation.tsx')
h.settings=await load('../../components/tetikasa/TetikasaFinancialSettings.tsx')
const picker=await load('../../components/tetikasa/TetikasaProjectPicker.tsx'),grants=await load('./TetikasaHabilitationsPage.tsx')
const render=(Component,props={},path='/tetikasa')=>renderToStaticMarkup(runtime.jsx(router.MemoryRouter,{initialEntries:[path],children:runtime.jsx(Component,props)}))
const ctx=(hab=[],projets=[])=>({gestionnaire:false,habilitations:hab,projets})

test('navigation FR/MG : mêmes clés et trois parcours réels après sélection',()=>{
 assert.deepEqual(Object.keys(model.navigationFr).sort(),Object.keys(model.navigationMg).sort())
 for(const dict of [model.navigationFr,model.navigationMg])for(const text of Object.values(dict))assert.equal(typeof text,'string'),assert(text.trim())
 assert.equal(model.participationPath('project','money'),'/tetikasa/project/participer?nature=LELA_VOLA');assert.equal(model.participationPath('project','other'),'/tetikasa/project/participer?nature=FITAOVANA_ZAVATRA');assert.equal(model.participationPath('project','promise'),'/tetikasa/project?section=participation&tonona=1')
})
test('permissions des menus : natifs ADMIN/PASTEUR, trésorier, responsable, membre et suspension',()=>{
 for(const role of ['ADMIN','PASTEUR'])assert.deepEqual(model.projectAccess(role,'ACTIF',null),{cash:true,receptions:true,grants:true})
 for(const role of ['MEMBRE','BUREAU_ZANAKA_AMPIELEZANA'])assert.deepEqual(model.projectAccess(role,'ACTIF',ctx()),{cash:false,receptions:false,grants:false})
 assert.deepEqual(model.projectAccess('MEMBRE','ACTIF',ctx([{perimetre:'EGLISE'}])),{cash:true,receptions:true,grants:false})
 assert.deepEqual(model.projectAccess('MEMBRE','ACTIF',ctx([],[{principal:true}])),{cash:true,receptions:true,grants:false})
 assert.deepEqual(model.projectAccess('ADMIN','SUSPENDU',ctx()),{cash:false,receptions:false,grants:false})
})
test('sidebar : huit sous-menus pour gestionnaire, quatre pour membre, page active et identifiants distincts',()=>{
 for(const language of ['fr','mg']){h.language=language;h.user.compte.role='ADMIN';h.initialNull=undefined;const html=render(h.nav.TetikasaProjectMenu,{label:'Projets',icon:null},'/tetikasa/mangarahara/entrees');assert.equal((html.match(/<a /g)||[]).length,9);assert(html.includes('aria-current="page" href="/tetikasa/mangarahara/projets"'));assert(html.includes('/tetikasa/habilitations'));assert(html.includes('/tetikasa/moyens-reception'))}
 h.language='fr';h.user.compte.role='MEMBRE';let html=render(h.nav.TetikasaProjectMenu,{label:'Projets',icon:null});assert.equal((html.match(/<a /g)||[]).length,5);assert(!html.includes('/tetikasa/habilitations'));assert(!html.includes('/tetikasa/finances'))
 const twins=renderToStaticMarkup(runtime.jsx(router.MemoryRouter,{children:[runtime.jsx(h.nav.TetikasaProjectMenu,{label:'One',icon:null},'a'),runtime.jsx(h.nav.TetikasaProjectMenu,{label:'Two',icon:null},'b')]}));const controls=[...twins.matchAll(/aria-controls="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(controls).size,2)
})
test('sélecteur : catalogue complet, clôtures exclues et besoin officiel exact sans somme',()=>{
 const projects=Array.from({length:25},(_,i)=>({id:'p'+i,titre:'Projet '+i,statut:'MISOKATRA',cloture_etat:'OUVERT',finances:{besoin:'9999999999999999.99',devise:'MGA'}}));projects.push({...projects[0],id:'closed',titre:'CLOSED SECRET',cloture_etat:'CLOTURE'})
 const html=render(picker.TetikasaProjectPicker,{mode:'promise',projects,ready:true,error:false,onClose(){},onRetry(){}});assert(html.includes('Projet 24'));assert(!html.includes('CLOSED SECRET'));assert(html.includes('section=participation&amp;tonona=1'));assert(html.includes(formatBudgetAmount('9999999999999999.99','MGA')));assert.equal((html.match(/<li(?:\s|>)/g)||[]).length,25)
 h.React={...realReact,useState:v=>React.useState(v===''?'24':v)};const searched=render(picker.TetikasaProjectPicker,{mode:'money',projects,ready:true,error:false,onClose(){},onRetry(){}});assert(searched.includes('Projet 24'));assert(!searched.includes('Projet 23'));assert.equal((searched.match(/<li(?:\s|>)/g)||[]).length,1);h.React=realReact
 const pending=render(picker.TetikasaProjectPicker,{mode:'money',projects:[],ready:false,error:false,onClose(){},onRetry(){}});assert(pending.includes(model.navigationFr.loading));assert(!pending.includes(model.navigationFr.empty))
})
test('habilitations indépendantes : refus des membres/Bureau, formulaires réservés aux deux rôles natifs',()=>{
 h.initialNull={gestionnaire:true,habilitations:[{id:'grant',nom:'AUTHORIZED NAME',prenom:null,perimetre:'ZA',etat:'ACTIF',revision:3}],historique_habilitations:[]}
 for(const role of ['MEMBRE','BUREAU_ZANAKA_AMPIELEZANA']){h.user.compte.role=role;const html=render(grants.TetikasaHabilitationsPage);assert(!html.includes('<form'));assert(!html.includes('AUTHORIZED NAME'));assert(html.includes(model.navigationFr.forbidden))}
 for(const role of ['ADMIN','PASTEUR']){h.user.compte.role=role;const html=render(grants.TetikasaHabilitationsPage);assert(html.includes('AUTHORIZED NAME'));assert(html.includes('<form'));assert(html.includes('type="password"'));assert(html.includes('finance.revoke'));assert(html.includes('/tetikasa/finances?securite=pin'))}
 h.initialNull=undefined;h.user.compte.role='MEMBRE'
})
test('périmètre : choix vide par défaut, aucune attribution automatique EGLISE, validation explicite',()=>{
 const html=render(h.settings.ProjectFinancialScope,{project:{id:'project',revision:'original',perimetre_financier:null},onUpdated(){}});assert(html.includes('<option value="" selected="">'));assert(!html.includes('<option value="EGLISE" selected'));assert(html.includes('required=""'))
})
test('écriture déplacée : double clic bloqué, rejeu manuel stable et aucun secret conservé dans la tentative',async()=>{
 const slots=[];let cursor=0,rejectFirst;const calls=[]
 h.React={useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],next=>{slots[i]=typeof next==='function'?next(slots[i]):next}]},useRef(value){const i=cursor++;return slots[i]??= {current:value}}}
 h.financeWrite=async(...args)=>{calls.push(args);if(calls.length===1)return new Promise((_,reject)=>{rejectFirst=reject});return{id:'known'}}
 const hook=()=>{cursor=0;return h.settings.useFinancialSettingsWrite()};let op=hook();const first=op.write('/habilitations/grant/revoquer',{revision:4,motif:'Motif conservé',pin:'111111'});await op.write('/habilitations',{id_compte:'other',pin:'111111'});assert.equal(calls.length,1)
 const saved=slots.find(v=>v?.current?.key)?.current;assert(saved);assert.equal(saved.body.pin,undefined);assert.equal(saved.body.mot_de_passe,undefined)
 rejectFirst(Error('Network'));await first;op=hook();assert(op.uncertain);await op.retry({pin:'222222'});assert.equal(calls[0][0],calls[1][0]);assert.equal(calls[0][2],calls[1][2]);assert.equal(calls[1][1].revision,4);assert.equal(calls[1][1].motif,'Motif conservé');assert.equal(calls[1][1].pin,'222222');assert(!hook().uncertain)
 h.React=realReact;h.financeWrite=()=>{throw Error('No network')}
})
test('séparation des espaces : formulaires nettoyés, opérations PIN conservées, routes et ouverture TONONA',async()=>{
 const page=await read('./TetikasaParticipationsPage.tsx'),detail=await read('./TetikasaDetailPage.tsx'),section=await read('../../components/tetikasa/TetikasaParticipationSection.tsx'),routes=await read('../../routes/AppRouter.tsx'),cash=await read('./TetikasaCashPage.tsx')
 assert(!page.includes("write('/habilitations"));assert(!page.includes("write('/pin'"));assert(!page.includes("'/perimetre'"));assert(page.includes('personal?getPersonalReceipts(page):Promise.resolve([])'));assert(page.includes('(gestion||personal)?getParticipations'));assert(page.includes('gestion&&selected.permissions.confirmer'));assert(page.includes("gestion&&selected.permissions.valider&&r.statut==='A_VALIDER'&&r.id_confirmateur!==user?.personne.id"));assert(page.includes('pinInput'));assert(page.includes('type="password"'))
 assert(detail.includes('canDecide&&<ProjectFinancialScope'));assert(detail.includes("searchParams.get('section')==='participation'"));assert(section.includes('open={promiseOpen||undefined}'));assert(cash.includes('<FinancialPinSettings'));assert(routes.includes('<Route path="tetikasa/habilitations" element={<TetikasaHabilitationsPage/>}/>'))
 const settings=await read('../../components/tetikasa/TetikasaFinancialSettings.tsx');assert(settings.includes("useState(project.perimetre_financier??'')"));assert(settings.includes("revision:project.revision,perimetre:scope"));assert(settings.includes("'PUT'"))
})
