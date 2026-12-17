import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import { resolveObjectURL } from 'node:buffer'
const source = await readFile(new URL('../../components/vaovao/vaovaoPublicationMedia.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2023}}).outputText
const {createPublicationMediaPool,hasGeneratedSummary}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))

test('ten snapshot media share downloads, with four slots and priority for the current image', async()=>{
 const ids=Array.from({length:10},(_,i)=>String(i)), started=[], finish=new Map()
 const pool=createPublicationMediaPool(ids,id=>{started.push(id);return new Promise(resolve=>finish.set(id,resolve))})
 const promises=ids.map(id=>pool.request(id));pool.request('9',true)
 await tick();assert.equal(started.length,4);assert.strictEqual(pool.request('0'),promises[0])
 finish.get('0')(new Blob(['image']));await tick();assert.equal(started[4],'9')
 for(let i=0;i<10;i++){for(const resolve of finish.values())resolve(new Blob(['image']));await tick()}
 const urls=await Promise.all(promises)
 assert.equal(started.length,10);assert.equal(new Set(urls).size,10)
 assert.equal(await pool.request('0'),urls[0]);await assert.rejects(pool.request('not-in-snapshot'))
 pool.dispose();assert.equal(pool.snapshot('0').state,'error')
})
test('obsolete binary responses cannot produce an URL after leaving the publication',async()=>{
 let finish;const pool=createPublicationMediaPool(['image'],()=>new Promise(resolve=>{finish=resolve}))
 const release=pool.retain(), promise=pool.request('image').then(()=>false,()=>true)
 await tick();release();finish(new Blob(['obsolete']));assert.equal(await promise,true);assert.equal(pool.isActive(),false)
 await tick();assert.equal(pool.snapshot('image').state,'error')
})
test('StrictMode retain-release-retain keeps the committed pool usable',async()=>{
 const pool=createPublicationMediaPool(['image'],async()=>new Blob(['image']))
 pool.retain()();const release=pool.retain();await tick();assert.match(await pool.request('image'),/^blob:/)
 release();await tick();await assert.rejects(pool.request('image'))
})
test('two accounts or snapshots never share binary URLs; disposal revokes only its own URLs',async()=>{
 const a=createPublicationMediaPool(['same-id'],async()=>new Blob(['a'])),b=createPublicationMediaPool(['same-id'],async()=>new Blob(['b']))
 const first=await a.request('same-id'),second=await b.request('same-id');assert.notEqual(first,second)
 a.dispose();assert.equal(b.snapshot('same-id').url,second);assert.equal(await resolveObjectURL(second).text(),'b')
 assert.equal(resolveObjectURL(first),undefined);b.dispose()
})
test('a decoding error does not prevent access to the next image or a PDF',async()=>{
 const pool=createPublicationMediaPool(['bad','good','pdf'],async id=>new Blob([id]))
 await pool.request('bad');pool.fail('bad');assert.equal(pool.snapshot('bad').state,'error');await assert.rejects(pool.request('bad'))
 assert.match(await pool.request('good'),/^blob:/);assert.equal(await pool.request('pdf'),await pool.request('pdf'));pool.dispose()
})
test('only the exact automatically generated summary of plain paragraphs is hidden',()=>{
 const content={version:1,blocs:[{type:'paragraphe',fragments:[{texte:'Premier paragraphe.\nDeuxième ligne.'}]},{type:'paragraphe',fragments:[{texte:'Suite du texte.'}]}]}
 assert.equal(hasGeneratedSummary({resume:'Premier paragraphe. Deuxième ligne. Suite du texte.',contenu:content}),true)
 assert.equal(hasGeneratedSummary({resume:'Résumé historique distinct',contenu:content}),false)
 assert.equal(hasGeneratedSummary({resume:'Texte',contenu:{version:1,blocs:[{type:'paragraphe',fragments:[{texte:'Texte',marques:['gras']}]}]}}),false)
 assert.equal(hasGeneratedSummary({resume:'Texte',contenu:{version:1,blocs:[{type:'image',idMedia:'old-media'}]}}),false)
})
