import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
import * as React from 'react'
import * as runtime from 'react/jsx-runtime'
import * as icons from 'lucide-react'
import {Link,MemoryRouter} from 'react-router-dom'
import {renderToStaticMarkup} from 'react-dom/server'
import * as budget from '../../utils/tetikasaBudget.ts'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const source=await read('../../components/tetikasa/TetikasaDetailPresentation.tsx')
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
const moduleOf=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
const delivery=await moduleOf(compile(await read('../../i18n/tetikasaDelivery.ts')))
const compiled=compile(source).split('\n').map(line=>{
 if(!line.startsWith('import '))return line
 if(line.includes('react/jsx-runtime'))return 'const _jsx=globalThis.__detail.runtime.jsx,_jsxs=globalThis.__detail.runtime.jsxs,_Fragment=globalThis.__detail.runtime.Fragment;'
 if(line.includes("from 'react'"))return 'const useEffect=globalThis.__detail.React.useEffect,useState=v=>v===null&&globalThis.__detail.preview!==undefined?[globalThis.__detail.preview,()=>{}]:globalThis.__detail.React.useState(v);'
 if(line.includes('react-router-dom'))return 'const {Link}=globalThis.__detail;'
 if(line.includes('lucide-react'))return 'const '+line.match(/import (\{.*\})/)[1]+'=globalThis.__detail.icons;'
 if(line.includes('hooks/useLanguage'))return 'const useLanguage=()=>({language:globalThis.__detail.language,t:key=>key});'
 if(line.includes("'./TetikasaDelivery'"))return 'const useDeliveryText=()=>globalThis.__detail.language==="mg"?globalThis.__detail.delivery.deliveryMg:globalThis.__detail.delivery.deliveryFr;'
 if(line.includes("'./TetikasaUI'"))return 'const Progress=({label,value})=>globalThis.__detail.runtime.jsx("div",{"data-progress":label,"data-value":value??"unavailable"});'
 if(line.includes('api/tetikasaDelivery'))return 'const getDeliveryFile=()=>{throw Error("No remote call permitted")},getTransparency=getDeliveryFile,downloadDelivery=getDeliveryFile;'
 if(line.includes('api/tetikasaParticipation'))return 'const downloadFinance=()=>{throw Error("No remote call permitted")};'
 if(line.includes('tetikasaBudget'))return 'const {calculateLineTotal,formatBudgetAmount,formatBudgetQuantity,formatBudgetTotal}=globalThis.__detail.budget;'
 if(line.includes('.css'))return ''
 throw Error('Unexpected import '+line)
}).join('\n')
globalThis.__detail={React,runtime,icons,Link,budget,delivery,language:'fr'}
const ui=await moduleOf(compiled)
const render=(Component,props)=>renderToStaticMarkup(runtime.jsx(MemoryRouter,{children:runtime.jsx(Component,props)}))
const finances={devise:'MGA',monnaie:'9999999999999999.99',valeur_non_monetaire:'0.00001',besoin:'123.45678',budget:'1000.00000',pourcentage:'75.00000',valeurs_inconnues:1,soldes:{decaisse:'222.22'},retours:'12.12',sorties_nettes:'210.10'}

test('FR/MG : parité, navigation exacte et bandeau de référence sans double libellé',()=>{
 assert.deepEqual(Object.keys(ui.detailFr).sort(),Object.keys(ui.detailMg).sort())
 for(const d of [ui.detailFr,ui.detailMg])for(const text of Object.values(d))assert.equal(typeof text,'string'),assert(text.trim())
 assert.equal(ui.detailMg.overview,'Fampisehoana');assert.equal(ui.detailMg.delivery,'Fandrosoana, loharano sy tatitra')
 assert.equal(ui.detailMg.transparency,'Ny antsipirihan’ny tantaran’ny fidiram-bola sy ny fandaniana amin’ity tetikasa ity dia azo jerena ao amin’ny pejy Mangarahara (tetikasa).')
 for(const language of ['fr','mg']){globalThis.__detail.language=language;const html=render(ui.DetailTransparency,{id:'project-id'}),c=language==='fr'?ui.detailFr:ui.detailMg;assert(html.includes(c.transparency));assert(html.includes(c.viewTransparency));assert(html.includes('projets?projet=project-id'))}
})
test('photos : whitelist de catégories, exclusion effective des justificatifs et formats non images',()=>{
 const pieces=[{id:'a',categorie:'AVANT',mime:'image/png'},{id:'b',categorie:'PENDANT',mime:'image/jpeg'},{id:'c',categorie:'APRES',mime:'image/webp'},{id:'secret',categorie:'JUSTIFICATIF',mime:'image/png'},{id:'pdf',categorie:'AVANT',mime:'application/pdf'},{id:'unknown',categorie:'AUTRE',mime:'image/png'}]
 assert.deepEqual(ui.projectPhotos(pieces).map(p=>p.id),['a','b','c']);assert.deepEqual(ui.projectPhotos(pieces,'PENDANT').map(p=>p.id),['b'])
})
test('opérations officielles : ni promesse/déclaration, ni version remplacée, ni rectification à zéro',()=>{
 const row={flux:'DON',statut:'VALIDEE',officielle:true,montant:'0.01'}
 assert(ui.officialDonation(row));assert(!ui.officialDonation({...row,statut:'A_VALIDER'}));assert(!ui.officialDonation({...row,officielle:false}));assert(!ui.officialDonation({...row,flux:'RESTITUTION'}));assert(!ui.officialDonation({...row,montant:'0.00000',annulation_rectificative:true}))
 assert(ui.officialDonation({...row,montant:null,quantite:null,valeur_non_monetaire:null,nature:'HAFA'}))
 assert(ui.officialExpense({officielle:true,statut:'EFFECTUE',montant:'200.00',justifie:'0'}));assert(!ui.officialExpense({officielle:true,statut:'AUTORISEE',montant:'200'}));assert(!ui.officialExpense({officielle:false,statut:'VALIDEE',montant:'200'}));assert(!ui.officialExpense({officielle:true,statut:'VALIDEE',montant:'0.00'}))
})
test('en-tête : budget courant exact, ventilation non monétaire et deux progressions indépendantes',()=>{
 globalThis.__detail.language='fr'
 const html=render(ui.DetailIndicators,{item:{devise:'MGA',total_budget_calcule:'1000'},data:{finances,avancement:{pourcentage:'37.50'}}})
 for(const value of ['9999999999999999.99','0.00001','123.45678','1000'])assert(html.includes(budget.formatBudgetAmount(value,'MGA')))
 assert(html.includes('data-value="75.00000"'));assert(html.includes('data-value="37.50"'));assert(html.includes(ui.detailFr.other));assert(!html.includes('tet-detail-reference'))
 const absent=render(ui.DetailIndicators,{item:{devise:'MGA',total_budget_calcule:'1000'},data:null});assert(absent.includes(ui.detailFr.unavailable));assert(!absent.includes('>0 Ar<'))
})
test('budget aperçu : calcul décimal existant, total officiel complet, accès aux lignes non affichées',()=>{
 const item={devise:'MGA',total_budget_calcule:'9999999999999999.99',budget:Array.from({length:9},(_,i)=>({id:String(i),designation:'Ligne '+i,quantite:'0.001',prix_unitaire_estime:'0.01'}))}
 const html=render(ui.DetailBudget,{item,onFull(){}})
 assert(html.includes('8 / 9'));assert(!html.includes('Ligne 8'));assert(html.includes(budget.formatBudgetAmount(item.total_budget_calcule,'MGA')));assert(html.includes(budget.formatBudgetTotal(budget.calculateLineTotal('0.001','0.01'),'MGA')));assert(html.includes(ui.detailFr.fullBudget))
})
test('galerie : chargement, erreur et absence réelle restent distincts ; aucun justificatif téléchargeable',()=>{
 const pending=render(ui.DetailGallery,{data:undefined,onFull(){}});assert(pending.includes(ui.detailFr.loading));assert(!pending.includes(ui.detailFr.photoMissing))
 const failed=render(ui.DetailGallery,{data:null,onFull(){}});assert(failed.includes(ui.detailFr.unavailable));assert(!failed.includes(ui.detailFr.photoMissing))
 const empty=render(ui.DetailGallery,{data:{pieces:[{id:'SECRET',categorie:'JUSTIFICATIF',mime:'image/png',nom:'private.png'}]},onFull(){}});assert.equal((empty.match(/Aucune photographie disponible/g)||[]).length,3);assert(!empty.includes('SECRET'));assert(!empty.includes('private.png'));assert(!empty.includes('aria-label="Télécharger'))
})
test('aperçu contributions : aucun donateur privé ni reçu sans identifiant autorisé ; totaux serveur',()=>{
 const donor={id:'allowed',id_recu:'receipt',date:'2026-12-11',reference:'ROS-OK',nature:'LELA_VOLA',flux:'DON',statut:'VALIDEE',officielle:true,montant:'1.00',devise:'MGA',contributeur:'PRIVATE DONOR'}
 globalThis.__detail.preview={items:[donor,{...donor,id:'no-document',id_recu:null,reference:'ROS-NODOC'},{...donor,id:'replaced',officielle:false,reference:'HIDDEN-OLD'}],pagination:{total:3,page:1,limit:20}}
 const html=render(ui.DetailLedger,{id:'project',kind:'entrees',data:{finances}})
 assert(!html.includes('PRIVATE DONOR'));assert(!html.includes('HIDDEN-OLD'));assert.equal((html.match(/<button/g)||[]).length,1);assert(html.includes('ROS-NODOC'));assert(html.includes(budget.formatBudgetAmount(finances.monnaie,'MGA')));assert(html.includes(ui.detailFr.recent));assert(html.includes('entrees?projet=project'))
 delete globalThis.__detail.preview
})
test('décaissements : paiement non justifié visible ; aucun dossier interdit ; bruts/retours/nets distincts',()=>{
 globalThis.__detail.preview={items:[{id:'paid',reference:'PAY-REAL',statut:'EFFECTUE',officielle:true,montant:'200',justifie:'0',devise:'MGA',objet:'Achat'},{id:'request',reference:'HIDDEN-REQUEST',statut:'AUTORISEE',officielle:true,montant:'200'}],pagination:{total:2,page:1,limit:20}}
 const html=render(ui.DetailLedger,{id:'project',kind:'sorties',data:{finances}})
 assert(html.includes('PAY-REAL'));assert(!html.includes('HIDDEN-REQUEST'));assert(!html.includes('/finances?depense='));for(const value of ['222.22','12.12','210.10'])assert(html.includes(budget.formatBudgetAmount(value,'MGA')))
 delete globalThis.__detail.preview
})
test('fiche : synthèse complète et panneaux montés ; confidentialité, formulaire unique, CSS isolée',async()=>{
 const page=await read('./TetikasaDetailPage.tsx'),css=await read('../../components/tetikasa/TetikasaDetailPresentation.css'),panel=await read('../../components/tetikasa/TetikasaDelivery.tsx')
 assert(page.includes('tet-ui tet-detail-page'));for(const component of ['DetailBudget','DetailLedger','DetailGallery','DetailTransparency'])assert(page.includes('<'+component))
 for(const key of ['overview','planning','participation','delivery'])assert(page.includes(`hidden={view!=='${key}'}`))
 assert(page.includes("user?.compte.statut==='ACTIF'&&item.participations_ouvertes&&overview?.projet.cloture_etat!=='CLOTURE'"));assert(page.includes('isBusinessManagerRole(user?.compte.role) && <section'));assert.equal((page.match(/<TetikasaDelivery /g)||[]).length,1);assert.equal((page.match(/<TetikasaParticipationSection /g)||[]).length,1)
 assert(panel.includes('overviewCallback.current?.(r)'));assert(panel.includes('onOverview?:(data:DeliveryOverview|null)=>void'));assert(source.includes("q.set('flux','DON')"));assert(!/parseFloat|decimalToScaled|\.reduce\(/.test(source))
 assert(css.includes('grid-template-columns:repeat(3,minmax(0,1fr))'));assert(css.includes('overflow-x:auto'));assert(css.includes('@media(max-width:650px)'))
 for(const rule of css.replace(/\/\*[\s\S]*?\*\//g,'').split('}')){const selector=rule.split('{').at(-2);if(selector&&!selector.trim().startsWith('@'))assert(selector.includes('.tet-detail-page'),selector)}
})
