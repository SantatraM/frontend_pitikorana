import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const moduleOf=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const translations=await moduleOf(compile(await read('../../i18n/tetikasaDelivery.ts')));
const keys=o=>Object.entries(o).flatMap(([k,v])=>typeof v==='string'?[k]:keys(v).map(x=>k+'.'+x)).sort();
test('bloc D FR/MG : parité et message officiel Malagasy exact',()=>{
 assert.deepEqual(keys(translations.deliveryFr),keys(translations.deliveryMg));
 assert.equal(translations.deliveryMg.message,'MANGARAHARA SY AZO ANTOKA : Ny tantaran’ny fandraisan’anjara sy ny fampiasana ny vola rehetra dia azo arahana amin’ny fomba tsotra sy mangarahara.');
 for(const d of [translations.deliveryFr,translations.deliveryMg])assert(d.physical!==d.coverage&&d.blockers.TONONA_RELIQUAT&&d.materialTreatment);
});
test('contrats simulés : écritures sans rejeu automatique, clés stables, lecture non mise en cache',async()=>{
 const calls=[];globalThis.__deliveryApi=async(...args)=>{calls.push(args);return{success:true,data:{}}};
 try{const api=await moduleOf(compile(await read('../../api/tetikasaDelivery.ts')).replace(/import \{\s*apiClient\s*\} from ['"]\.\/apiClient['"];?/,'const apiClient=globalThis.__deliveryApi;'));
  const body={action:'VALIDER',revision:2,pin:'fictif'};await api.deliveryWrite('/projets/id/clotures/c/decision',body,'stable');await api.deliveryWrite('/projets/id/clotures/c/decision',body,'stable');assert.deepEqual(calls[0],calls[1]);assert.equal(calls[0][1].retryAfterRefresh,false);assert.equal(calls[0][1].headers['Idempotency-Key'],'stable');
  await api.getDelivery('uuid');assert.equal(calls[2][1].cache,'no-store');await api.getTransparency('entrees',new URLSearchParams({page:'2',projet:'uuid'}));assert(calls[3][0].includes('page=2'));
  const file={type:'image/png',name:'photo test.png'};await api.deliveryUpload('uuid',file,{categorie:'AVANT',date:'2026-12-10'},'upload-stable');assert.equal(calls[4][1].body,file);assert.equal(calls[4][1].retryAfterRefresh,false);assert.equal(JSON.parse(decodeURIComponent(calls[4][1].headers['X-Suivi-Meta'])).categorie,'AVANT');
 }finally{delete globalThis.__deliveryApi}
});
test('interfaces : révisions, incertitude, conservation du bilan et trois routes ciblées',async()=>{
 const panel=await read('../../components/tetikasa/TetikasaDelivery.tsx'),page=await read('./TetikasaTransparencyPage.tsx'),router=await read('../../routes/AppRouter.tsx'),funding=await read('../../components/tetikasa/TetikasaFunding.tsx');
 assert.match(panel,/pending\.current=unknown\?work:null/);assert.match(panel,/running\.current/);assert.match(panel,/revision:project\.revision/);assert.match(panel,/revision:c\.revision/);assert.match(panel,/c\.bilan\.finances/);assert.match(panel,/CONSERVATION_PROJET/);
 assert.match(router,/tetikasa\/mangarahara\/:vue/);assert.match(page,/getTransparency\(kind/);assert.match(page,/id_recu&&/);assert.match(funding,/getDeliveryIndicators\(id\)/);assert(!/decimalToScaled|parseFloat/.test(funding));
 assert(!/supabase|fandraisan_anjara/i.test(panel+page));
});
