import {workspaceFr,workspaceMg} from '../../components/tetikasa/receptionWorkspaceText.ts'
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
import {trustFr,trustMg} from '../../components/tetikasa/tetikasaTrustText.ts'
import {formatBudgetAmount,formatBudgetQuantity,isDecimalWithin} from '../../utils/tetikasaBudget.ts'
const h={workspaceFr,workspaceMg,recordDisplay,React,runtime,icons,router,trustFr,trustMg,formatBudgetAmount,formatBudgetQuantity,isDecimalWithin,language:'fr',scope:'',stateIndex:0};globalThis.__trustView=h
const source=await readFile(new URL('./TetikasaParticipationsPage.tsx',import.meta.url),'utf8')
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('.css'))return ''
 if(line.includes('TetikasaReceptionWorkspace'))return 'const ReceptionFilters=()=>null,useWorkspaceText=()=>globalThis.__trustView.language==="mg"?globalThis.__trustView.workspaceMg:globalThis.__trustView.workspaceFr;'
 if(line.includes('receptionWorkspaceModel'))return 'const missingConfirmation=()=>[],ordinaryReceptionOpen=()=>false;'
 if(line.includes('participationDisplay'))return 'const {'+line.match(/\{([^}]+)\}/)[1]+'}=globalThis.__trustView.recordDisplay;'
 if(line.includes('ParticipationHistory'))return 'const ParticipationHistory=()=>null;'
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__trustView.runtime.jsx,_jsxs=globalThis.__trustView.runtime.jsxs,_Fragment=globalThis.__trustView.runtime.Fragment;'
 const names=line.match(/\{([^}]+)\}/)?.[1]
 if(line.includes("from 'react'"))return 'const useCallback=globalThis.__trustView.React.useCallback,useRef=globalThis.__trustView.React.useRef,useEffect=globalThis.__trustView.React.useEffect,useState=globalThis.__trustView.state;'
 if(line.includes('react-router-dom'))return 'const {Link,useSearchParams}=globalThis.__trustView.router,useParams=()=>({});'
 if(line.includes('lucide-react'))return 'const {'+names+'}=globalThis.__trustView.icons;'
 if(line.includes('tetikasaTrustText'))return 'const {trustFr,trustMg}=globalThis.__trustView;'
 if(line.includes('useAuth'))return 'const useAuth=()=>({user:{compte:{id:"member",statut:"ACTIF",role:"MEMBRE"},personne:{id:"person",nom:"Local"}}});'
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__trustView.language,t:k=>k});'
 if(line.includes('utils/tetikasaBudget'))return 'const {'+names+'}=globalThis.__trustView;'
 if(line.includes('TetikasaParticipationPresentation'))return 'const ParticipationNatureCards=()=>{throw Error("No nonmonetary choice")},ParticipationProjectSummary=()=>{throw Error("No project summary")},ParticipationRecap=({values})=>globalThis.__trustView.runtime.jsx("span",{"data-recap-nature":values.nature}),useParticipationText=()=>({formMoney:"Money"});'
 if(line.includes('TetikasaReceptionFields'))return 'const useReceptionText=()=>({error:"Error"}),useReceptionOptions=scope=>({status:scope?"ready":"idle",means:[],destinations:[]}),ReceptionFields=p=>globalThis.__trustView.runtime.jsx("div",{"data-reception-layout":p.presentation,"data-scope-ready":p.options.status});'
 if(line.includes('receptionFormModel'))return 'const monetaryFormReady=status=>status==="ready",creditMode=()=>false,isReceptionMode=()=>true;'
 if(line.includes('TetikasaUI'))return 'const ModuleHeading=({title})=>globalThis.__trustView.runtime.jsx("h1",{children:title}),ParticipationGuide=({children})=>globalThis.__trustView.runtime.jsx("aside",{children}),ProjectPhoto=()=>{throw Error("No project")},useTetikasaUI=()=>({participate:"Handray anjara"});'
 if(line.includes('TetikasaFunding'))return 'const TetikasaFunding=()=>{throw Error("No project funding")};'
 if(line.includes('TetikasaFinancialSettings'))return 'const FinancialPinLink=()=>{throw Error("No global PIN")};'
 if(line.includes('api/apiClient'))return 'const ApiError=Error;'
 if(line.includes('/api/'))return names.split(',').map(n=>n.trim()).map(n=>'const '+n+'=()=>{throw Error("No network allowed")};').join('')
 throw Error('Unmapped import '+line)
}).join('\n')
h.state=initial=>{const index=h.stateIndex++;let v=typeof initial==='function'?initial():initial;if(index===0)v={gestionnaire:false,habilitations:[]};if(v&&typeof v==='object'&&v.nature)v={...v,perimetre_financier:h.scope};return React.useState(v)}
const {TetikasaParticipationsPage}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const render=()=>{h.stateIndex=0;return renderToStaticMarkup(runtime.jsx(router.MemoryRouter,{initialEntries:['/tetikasa/participations?tahirim=1'],children:runtime.jsx(TetikasaParticipationsPage,{})}))}
test('don en confiance FR/MG : titre et texte exacts, conteneur blanc et champs monétaires sans projet ni administration',()=>{
 assert.deepEqual(Object.keys(trustFr),Object.keys(trustMg));for(const language of ['fr','mg']){h.language=language;h.scope='';const c=language==='fr'?trustFr:trustMg,html=render();assert(html.includes('tet-trust-participation'));assert(html.includes(c.title));assert(html.includes(c.explanation));assert(html.includes('data-reception-layout="cards"'));assert(html.includes('data-recap-nature="LELA_VOLA"'));assert(html.includes('data-scope-ready="idle"'));assert(html.includes('href="/tetikasa/participations"'));assert(html.includes('href="/tetikasa/tononako"'));assert(!html.includes('type="password"'));assert.match(html,/<select required=""[^>]*><option value="" selected="">/);assert.match(html,/<select disabled=""/)}
})
test('périmètre explicite : rendu disponible après choix, aucune affectation ou écriture automatique',()=>{
 h.scope='ZA';const html=render();assert(html.includes('data-scope-ready="ready"'));assert.match(html,/<option value="ZA" selected="">/);assert(html.includes('finance.review'));assert(!html.includes('data-funding'));assert(source.includes("id_projet:origin?.id_projet??project?.id??null"));assert(source.includes("if(!review){setReview(true);return}"));assert(source.includes('trust?form.perimetre_financier'));assert(!source.includes("perimetre_financier:'EGLISE'"))
})
