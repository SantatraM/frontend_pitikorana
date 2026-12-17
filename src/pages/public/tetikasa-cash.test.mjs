import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const moduleOf=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const translations=await moduleOf(compile(await read('../../i18n/tetikasaCash.ts')));
const keys=o=>Object.entries(o).flatMap(([k,v])=>typeof v==='string'?[k]:keys(v).map(x=>k+'.'+x)).sort();
test('bloc C FR/MG : mêmes clés, avances et états de régularisation traduits',()=>{assert.deepEqual(keys(translations.cashFr),keys(translations.cashMg));assert.deepEqual(keys(translations.cashEventsFr),keys(translations.cashEventsMg));for(const dict of [translations.cashFr,translations.cashMg])assert(dict.noPayment&&dict.pendingReceived&&dict.states.A_REGULARISER);for(const dict of [translations.cashEventsFr,translations.cashEventsMg])assert(dict.AVANCE_A_REGULARISER)});
test('contrat simulé : clés stables, aucune répétition automatique ni confirmation PIN cachée',async()=>{
 const calls=[];globalThis.__cashApi=async(...args)=>{calls.push(args);return{success:true,data:{id:'fictif'}}};
 try{const api=await moduleOf(compile(await read('../../api/tetikasaCash.ts')).replace(/import \{\s*apiClient\s*\} from ['"]\.\/apiClient['"];?/,'const apiClient=globalThis.__cashApi;'));const body={revision:2,action:'AUTORISER',pin:'fictif'};await api.cashWrite('/depenses/fixture/decision',body,'stable');await api.cashWrite('/depenses/fixture/decision',body,'stable');assert.deepEqual(calls[0],calls[1]);assert.equal(calls[0][1].retryAfterRefresh,false);assert.equal(calls[0][1].headers['Idempotency-Key'],'stable');const file={type:'application/pdf',name:'preuve fictive.pdf'};await api.cashUpload('uuid',file,'upload-stable');assert.equal(calls[2][1].body,file);assert.equal(calls[2][1].headers['X-Nom-Fichier'],encodeURIComponent(file.name));assert.equal(calls[2][1].retryAfterRefresh,false);await api.cashGet('/soldes');assert.equal(calls[3][1].cache,'no-store')}
 finally{delete globalThis.__cashApi}
});
test('interfaces : restitution sur projet fermé, révisions et pièces reliées au serveur',async()=>{
 const cash=await read('./TetikasaCashPage.tsx'),participation=await read('./TetikasaParticipationsPage.tsx');assert.match(cash,/selected\.permissions\.payer/);assert.match(cash,/revision:selected\.revision/);assert.match(cash,/attempt\.current\?\?=/);assert.match(cash,/absence_paiement_verifiee:checked/);assert.match(cash,/file\.size>10485760/);assert.match(participation,/if\(returnFlow\).*cashGet/);assert.match(participation,/origin\?\.id_projet\?\?project\?\.id/);assert(!/supabase|fandraisan|parseFloat\(|Number\([^)]*montant/.test(cash));
});
