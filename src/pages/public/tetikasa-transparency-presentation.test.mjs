import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {renderToStaticMarkup} from 'react-dom/server'
import {formatBudgetAmount,formatBudgetQuantity} from '../../utils/tetikasaBudget.ts'
import {deliveryFr,deliveryMg} from '../../i18n/tetikasaDelivery.ts'
import {receptionFr,receptionMg} from '../../i18n/tetikasaReception.ts'
const h={React,runtime,icons,formatBudgetAmount,formatBudgetQuantity,deliveryFr,deliveryMg,receptionFr,receptionMg,language:'fr',kind:'projets',params:new URLSearchParams(),data:null,error:'',loading:false,commands:[],downloads:[]};globalThis.__transUI=h
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
async function load(p){const code=ts.transpileModule(await read(p),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText.split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('.css'))return ''
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__transUI.runtime.jsx,_jsxs=globalThis.__transUI.runtime.jsxs,_Fragment=globalThis.__transUI.runtime.Fragment;'
 const names=line.match(/\{([^}]+)\}/)?.[1]
 if(line.includes("from 'react'"))return 'const useState=(...a)=>globalThis.__transUI.state(...a),useEffect=(...a)=>globalThis.__transUI.React.useEffect(...a);'
 if(line.includes('useLanguage'))return 'const useLanguage=()=>({language:globalThis.__transUI.language,t:k=>k});'
 if(line.includes('lucide-react'))return 'const {'+names+'}=globalThis.__transUI.icons;'
 if(line.includes('react-router-dom'))return 'const Link=({to,children,...p})=>globalThis.__transUI.runtime.jsx("a",{...p,href:to,children}),useParams=()=>({vue:globalThis.__transUI.kind}),useSearchParams=()=>[globalThis.__transUI.params,(p,o)=>{globalThis.__transUI.params=p;globalThis.__transUI.commands.push({params:p.toString(),options:o})}];'
 if(line.includes('tetikasaBudget'))return 'const {'+names+'}=globalThis.__transUI;'
 if(line.includes('i18n/tetikasaReception'))return 'const {receptionFr,receptionMg}=globalThis.__transUI;'
 if(line.includes('TetikasaTransparencyPresentation'))return 'const {'+names+'}=globalThis.__transUI.presentation;'
 if(line.includes('TetikasaDelivery'))return 'const useDeliveryText=()=>globalThis.__transUI.language==="mg"?globalThis.__transUI.deliveryMg:globalThis.__transUI.deliveryFr,DeliveryNumbers=()=>null;'
 if(line.includes('TetikasaUI'))return 'const ModuleHeading=({title,subtitle})=>globalThis.__transUI.runtime.jsxs("header",{children:[globalThis.__transUI.runtime.jsx("h1",{children:title}),subtitle]}),ModuleNote=({children})=>globalThis.__transUI.runtime.jsx("aside",{children}),ProjectPhoto=()=>null,Progress=({label,value})=>globalThis.__transUI.runtime.jsx("span",{"data-meter-label":label,"data-meter-value":value}),useTetikasaUI=()=>({materialHelp:"NON MONETARY IS NOT CASH"});'
 if(line.includes('api/tetikasaDelivery'))return 'const getTransparency=()=>{throw Error("No network")};'
 if(line.includes('api/tetikasaParticipation'))return 'const downloadFinance=(...a)=>{globalThis.__transUI.downloads.push(a);return Promise.resolve()};'
 throw Error('Unmapped import '+line)
 }).join('\n');return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))}
h.presentation=await load('../../components/tetikasa/TetikasaTransparencyPresentation.tsx');const {TetikasaTransparencyPage}=await load('./TetikasaTransparencyPage.tsx')
const page=(items,extra={})=>({items,pagination:{page:1,limit:20,total:items.length},...extra})
h.state=initial=>{const i=h.index++;const value=i===0?h.data:i===1?h.error:i===2?h.loading:typeof initial==='function'?initial():initial;return React.useState(value)}
const render=()=>{h.index=0;return renderToStaticMarkup(runtime.jsx(TetikasaTransparencyPage,{}))}
const base={id:'r',id_projet:'p',titre:'PROJECT',date:'2026-12-14',reference:'REFERENCE',statut:'VALIDEE',nature:'LELA_VOLA',flux:'DON',officielle:true,montant:'1234567890123456.78',devise:'MGA'}
const nodes=(n,a=[])=>{if(Array.isArray(n))n.forEach(v=>nodes(v,a));else if(n&&typeof n==='object'){a.push(n);nodes(n.props?.children,a)}return a}
test.afterEach(()=>{h.kind='projets';h.language='fr';h.params=new URLSearchParams();h.data=null;h.error='';h.loading=false;h.commands=[];h.downloads=[];h.state=initial=>{const i=h.index++;return React.useState(i===0?h.data:i===1?h.error:i===2?h.loading:typeof initial==='function'?initial():initial)}})

test('M6 : groupes officiels séparés, sans somme des lignes, et soldes indisponibles distincts de zéro',()=>{
 const groups=[{perimetre_financier:'EGLISE',devise:'MGA',projets:1,budget:'1234567890123456.78',monetaire_affecte:'400.01',non_monetaire_affecte:'0.00001',valeurs_inconnues:2},{perimetre_financier:'ZA',devise:'EUR',projets:1,budget:'45.67',monetaire_affecte:'12.34',non_monetaire_affecte:'4.56',valeurs_inconnues:0}]
 h.data=page([],{groupes:groups,tresorerie:[{perimetre:'EGLISE',devise:'MGA',confie:'900.00',confie_affecte:'800.00',non_affecte:'100.00',reaffecte_en_attente:'0.00'}]});const html=render();assert(html.includes('1 234 567 890 123 456,78 Ar'));assert(html.includes('45,67 EUR'));assert(html.includes('0,00001 Ar'));assert(html.includes(h.presentation.transparencyFr.unavailable));assert.equal((html.match(/class="tet-trans-group"/g)||[]).length,2);assert(html.includes(h.presentation.transparencyFr.scopeHelp));assert(!html.includes('1 234 567 890 123 502,45'))
})
test('M6 : budget, besoin et progression officiels distincts ; message MG exact conservé',()=>{
 for(const language of ['fr','mg']){h.language=language;h.data=page([{id:'p',titre:'PROJECT',statut:'MISOKATRA',realisation_etat:'EN_COURS',cloture_etat:'OUVERT',avancement:{pourcentage:'37.5'},finances:{budget:'1000',monnaie:'600',valeur_non_monetaire:'150',valeurs_inconnues:1,besoin:'250',pourcentage:'75',devise:'MGA',soldes:{decaisse:'200',solde:'400'}}}]);const html=render();assert(html.includes('href="/tetikasa/p"'));assert(html.includes('data-meter-value="37.5"'));assert(html.includes('data-meter-value="75"'));assert(html.includes('250 Ar'));assert(html.includes(language==='mg'?deliveryMg.message:deliveryFr.message));assert(html.includes('tet-trans-page'))}
})
test('M7 : montant monétaire, valeur/quantité et valeur inconnue séparés ; identités privées et accès interdits absents',()=>{
 h.kind='entrees';h.data=page([base,{...base,id:'material',reference:'MATERIAL',nature:'FITAOVANA_ZAVATRA',montant:'777',quantite:'1.125',unite:'sac',valeur_non_monetaire:undefined,donateur_nom:'PRIVATE DONOR',reference_externe:'PRIVATE TRANSFER',chemin:'PRIVATE PATH'}]);const html=render();assert(html.includes('1 234 567 890 123 456,78 Ar'));assert(html.includes('1,125'));assert(html.includes('sac'));assert(html.includes(deliveryFr.unknown));assert(!html.includes('777 Ar'));for(const s of ['PRIVATE DONOR','PRIVATE TRANSFER','PRIVATE PATH'])assert(!html.includes(s));assert(!html.includes('href="/tetikasa/finances?'));assert(!html.includes('>Télécharger<'));h.data=page([{...base,devise:undefined}]);const missing=render();assert(missing.includes(h.presentation.transparencyFr.unavailable));assert(!missing.includes('1 234 567 890 123 456,78 Ar'))
})
test('M7 : versions historiques/en attente et types de retour identifiables, sans agrégat inventé',()=>{
 h.kind='entrees';h.data=page([{...base,id:'old',officielle:false,correction_de:'INITIAL'},{...base,id:'pending',officielle:false,statut:'A_VALIDER'},{...base,id:'return',flux:'RESTITUTION'},{...base,id:'refund',flux:'REMBOURSEMENT'}]);const html=render();assert(html.includes(deliveryFr.historical));assert(html.includes(deliveryFr.pendingReceived));assert(html.includes('INITIAL'));assert(html.includes(h.presentation.transparencyFr.restitution));assert(html.includes(h.presentation.transparencyFr.refund));assert(!html.includes('class="tet-trans-metrics"'))
})
test('M8 : paiement effectif sans justification reste affiché, couleur de sortie et accès documentaire selon contrat',()=>{
 h.kind='sorties';h.data=page([{...base,nature:undefined,objet:'PAID PURCHASE',montant:'200.00',justifie:'0.00',statut:'EFFECTUE',flux:'DECAISSEMENT',mode:'MVOLA',id_depense:'expense-authorized'}]);const html=render();assert(html.includes('200 Ar'));assert(html.includes('0 Ar'));assert(html.includes('PAID PURCHASE'));assert(html.includes('tet-trans-outgoing'));assert(html.includes('href="/tetikasa/finances?depense=expense-authorized"'));assert(html.includes(h.presentation.transparencyFr.exitHelp));assert(html.includes('MVola'))
})
test('états vides, erreurs et chargement distincts, FR/MG et pagination serveur',()=>{
 for(const language of ['fr','mg']){h.language=language;h.kind='entrees';h.data=page([]);assert(render().includes(language==='mg'?deliveryMg.empty:deliveryFr.empty));h.data=null;h.error='NETWORK ERROR';let html=render();assert(html.includes('role="alert"'));assert(html.includes('NETWORK ERROR'));assert(!html.includes('<p>'+deliveryFr.empty+'</p>'));h.error='';h.loading=true;assert(render().includes('aria-busy="true"'));h.loading=false}
 assert.deepEqual(Object.keys(h.presentation.transparencyFr),Object.keys(h.presentation.transparencyMg))
})
test('filtres et pagination : réinitialisation de page, conservation du périmètre/devise/tri',()=>{
 h.kind='entrees';h.params=new URLSearchParams('page=2&perimetre=ZA&devise=EUR&tri=ASC');h.data=page([base],{pagination:{page:2,limit:20,total:41}});h.state=initial=>{const i=h.index++;return[i===0?h.data:i===1?'':i===2?false:typeof initial==='function'?initial():initial,()=>{}]};h.React={...React,useEffect:()=>{}};h.index=0;let tree=TetikasaTransparencyPage();nodes(tree).find(n=>n.type==='input'&&n.props.type===undefined).props.onChange({target:{value:'QUERY'}});assert.equal(h.params.get('page'),'1');assert.equal(h.params.get('recherche'),'QUERY');assert.equal(h.params.get('perimetre'),'ZA');assert.equal(h.params.get('devise'),'EUR');assert.equal(h.params.get('tri'),'ASC');h.index=0;tree=TetikasaTransparencyPage();const nav=nodes(tree).find(n=>n.type==='nav'&&n.props.className==='tet-ui-pagination');nodes(nav).filter(n=>n.type==='button')[1].props.onClick();assert.equal(h.params.get('page'),'3');assert.equal(h.params.get('recherche'),'QUERY');h.React=React
})
test('documents : téléchargement seulement si id_recu autorisé ; moyen absent jamais inventé',()=>{
 h.kind='entrees';h.data=page([{...base,id_recu:'authorized'}]);h.state=initial=>{const i=h.index++;return[i===0?h.data:i===1?'':i===2?false:typeof initial==='function'?initial():initial,()=>{}]};h.React={...React,useEffect:()=>{}};h.index=0;const tree=TetikasaTransparencyPage();nodes(tree).find(n=>n.type==='button'&&n.props.children===deliveryFr.download).props.onClick();assert.deepEqual(h.downloads[0],['/receptions/authorized/recu.pdf','REFERENCE.pdf']);h.React=React;assert.equal(renderToStaticMarkup(runtime.jsx(h.presentation.TransparencyMode,{row:base})),'—')
})
