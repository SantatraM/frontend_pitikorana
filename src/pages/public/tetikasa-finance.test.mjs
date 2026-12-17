import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const moduleOf=source=>import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const compile=source=>ts.transpileModule(source,{fileName:'fixture.ts',compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const cashTranslations=await moduleOf(compile(await read('../../i18n/tetikasaCash.ts')))
const translations=await moduleOf(compile(await read('../../i18n/tetikasaFinance.ts')).replace(/import \{\s*cashEventsFr,\s*cashEventsMg\s*\} from ['"]\.\/tetikasaCash['"];?/,`const cashEventsFr=${JSON.stringify(cashTranslations.cashEventsFr)},cashEventsMg=${JSON.stringify(cashTranslations.cashEventsMg)};`))
const keys=o=>Object.entries(o).flatMap(([k,v])=>typeof v==='string'?[k]:keys(v).map(x=>k+'.'+x)).sort()
test('participations FR/MG : clés équivalentes, rectification à zéro et notifications TONONA traduites',()=>{
 assert.deepEqual(keys(translations.financeFr),keys(translations.financeMg))
 for(const d of [translations.financeFr,translations.financeMg])for(const k of ['TONONA_REALISE','TONONA_PARTIELLEMENT_REALISE','TONONA_REGULARISEE'])assert(d.events[k])
 assert.match(translations.financeFr.annulationTotal,/aucun apport/i)
})
test('contrats API simulés : clé idempotente stable, aucun rejeu automatique des écritures, fichiers privés',async()=>{
 const calls=[];globalThis.__financeApi=async(...args)=>{calls.push(args);return{success:true,data:{items:[]}}}
 const source=compile(await read('../../api/tetikasaParticipation.ts')).replace(/import \{ apiClient \} from ['"]\.\/apiClient['"];?/,'const apiClient=globalThis.__financeApi;')
 try{const api=await moduleOf(source);await api.financeWrite('/receptions/id/decision',{revision:3,action:'VALIDER',pin:'fixture'},'stable');await api.financeWrite('/receptions/id/decision',{revision:3,action:'VALIDER',pin:'fixture'},'stable');assert.deepEqual(calls[0],calls[1]);assert.equal(calls[0][1].headers['Idempotency-Key'],'stable');assert.equal(calls[0][1].retryAfterRefresh,false)
  const file={type:'application/pdf',name:'preuve privée.pdf'};await api.sendPiece('dossier',file,'piece-key');assert.equal(calls[2][1].body,file);assert.equal(calls[2][1].retryAfterRefresh,false);assert.equal(calls[2][1].headers['X-Nom-Fichier'],encodeURIComponent(file.name));await api.getPersonalReceipts(2);assert(calls[3][0].endsWith('/personnel?page=2'))
 }finally{delete globalThis.__financeApi}
})
test('interfaces : validations et protections reliées aux droits réels, aucune fausse catégorie ni paiement',async()=>{
 const page=await read('./TetikasaParticipationsPage.tsx'),router=await read('../../routes/AppRouter.tsx'),funding=await read('../../components/tetikasa/TetikasaFunding.tsx')
 assert.match(page,/selected\.permissions\.confirmer/);assert.match(page,/selected\.permissions\.valider&&r\.statut==='A_VALIDER'&&r\.id_confirmateur!==user\?\.personne\.id/)
 const grants=await read('./TetikasaHabilitationsPage.tsx');assert.match(grants,/context\?\.gestionnaire&&<>/);assert(grants.includes("['ADMIN','PASTEUR'].includes(user.compte.role)"));assert.match(page,/correction=\{isCorrectionOperation\}/);const fields=await read('../../components/tetikasa/TetikasaReceptionFields.tsx');assert.match(fields,/disabled=\{disabled\|\|correction/);assert.match(fields,/readOnly=\{correction\}/);assert.match(page,/annulation_totale:annulation/);assert.match(page,/absence_reception_verifiee:checked/)
 assert.match(page,/isDecimalWithin\(form\.montant_declare/);assert.match(page,/file\.size>10485760/);assert.match(page,/if\(lock\.current\)return/);assert.match(page,/setUncertain\(true\)/)
 assert.match(router,/tetikasa\/:idProjet\/participer/);assert.match(page,/<ReceptionFields/);assert(!/value="VIREMENT"/.test(page));assert(!/supabase|fandraisan/i.test(page))
 assert.match(funding,/getDeliveryIndicators\(id\)/);assert.match(funding,/totals\.besoin/);assert(!/target-known|money\+other/.test(funding));assert.match(funding,/valeurs_inconnues>0/)
})

test('PDF : vérification MIME et signature avant téléchargement, refus du HTML renommé',async()=>{
 let payload,clicks=0,request;globalThis.__financeApi=async(...args)=>{request=args;return payload};const source=compile(await read('../../api/tetikasaParticipation.ts')).replace(/import \{ apiClient \} from ['"]\.\/apiClient['"];?/,'const apiClient=globalThis.__financeApi;');const api=await moduleOf(source+'\n// PDF download isolated mock'),saved={document:globalThis.document,setTimeout:globalThis.setTimeout};globalThis.document={createElement:()=>({click(){clicks++}})};globalThis.setTimeout=fn=>{fn();return 0};try{for(const blob of [new Blob(['<html>'],{type:'text/html'}),new Blob(['<html>'],{type:'application/pdf'})]){payload=blob;await assert.rejects(api.downloadFinance('/receptions/local/recu.pdf','ROS-LOCAL.pdf'));assert.equal(clicks,0)}payload=new Blob(['%PDF-1.7\nlocal'],{type:'application/pdf'});await api.downloadFinance('/receptions/local/recu.pdf','ROS-LOCAL.pdf');assert.equal(clicks,1);assert.equal(request[1].responseType,'blob');assert.equal(request[1].method,undefined)}finally{globalThis.document=saved.document;globalThis.setTimeout=saved.setTimeout;delete globalThis.__financeApi}
});
