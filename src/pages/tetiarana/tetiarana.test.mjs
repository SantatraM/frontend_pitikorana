import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
const source = p => readFile(new URL(p, import.meta.url), 'utf8')
const compile = s => ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 } }).outputText
const load = s => import(`data:text/javascript;base64,${Buffer.from(s).toString('base64')}`)
const model = await load(compile(await source('../../components/tetiarana/model.ts')))
const messages = await load(compile(await source('../../i18n/tetiarana.ts')))
const person = id => ({ id, nom: `Rabe ${id}`, prenom: 'Élie' })
const frontier = (people, links, expandable = [], continuation = null) => ({ personnes: people, liens: links, developpables: expandable, continuation })
test('graphe canonique minimal, UUID dédupliqués et données personnelles supplémentaires éliminées', () => {
  const g = model.mergeFrontier(model.emptyGraph(), frontier([{ ...person('r'), sexe: 'secret', photo: 'secret' }, person('a')], [{ source: 'r', cible: 'a', type: 'ENFANT' }], ['a']), 'r')
  const merged = model.mergeFrontier(g, frontier([person('a')], [{ source: 'r', cible: 'a', type: 'ENFANT' }]), 'r')
  assert.equal(merged.links.length, 1); assert.equal(Object.keys(merged.people).length, 2)
  assert.deepEqual(Object.keys(merged.people.r).sort(), ['id', 'nom', 'prenom'])
})
test('continuation par personne conservée et remplacée sans perdre les branches déjà chargées', () => {
  const first = model.mergeFrontier(model.emptyGraph(), frontier([person('r'), person('a')], [{ source: 'r', cible: 'a', type: 'ENFANT' }], ['a'], { parent_id: 'r', apres: 'a' }), 'r')
  const more = model.mergeFrontier(first, frontier([person('b')], [{ source: 'r', cible: 'b', type: 'ENFANT' }]), 'r')
  assert.equal(first.continuations.r, 'a'); assert.equal(more.continuations.r, null); assert.equal(more.links.length, 2)
})
test('deux lignées : deux occurrences, une identité ; cycle borné par chemin', () => {
  const links = [['r','a'],['r','b'],['a','c'],['b','c'],['c','r']].map(([source,cible]) => ({ source,cible,type:'ENFANT' }))
  const graph = model.mergeFrontier(model.emptyGraph(), frontier(['r','a','b','c'].map(person), links), 'r')
  const result = model.treeLayout(graph, 'r', new Set(['r','r/a','r/b','r/a/c','r/b/c']))
  assert.equal(result.occurrences.filter(o => o.person.id === 'c').length, 2)
  assert.equal(result.occurrences.filter(o => o.cycle).length, 2)
  assert.equal(result.lines.length, 6)
})
test('conjoint placé à côté sans développer sa famille ni lui attribuer les enfants', () => {
  const g = model.mergeFrontier(model.emptyGraph(), frontier(['r','s','c','x'].map(person), [{ source:'r',cible:'s',type:'CONJOINT' },{ source:'r',cible:'c',type:'ENFANT' },{ source:'s',cible:'x',type:'ENFANT' }]), 'r')
  const result = model.treeLayout(g,'r',new Set(['r','r/s']))
  assert.deepEqual(result.occurrences.map(n => n.person.id), ['r','c'])
  assert.equal(result.occurrences[0].spouses[0].id,'s')
})
test('réduction ne détruit pas le cache chargé ; douze générations restent possibles', () => {
  const people = Array.from({length:13},(_,i)=>person(String(i))), links=people.slice(1).map((p,i)=>({source:String(i),cible:p.id,type:'ENFANT'}))
  const graph = model.mergeFrontier(model.emptyGraph(),frontier(people,links),'0')
  const paths = new Set(people.map((_,i)=>people.slice(0,i+1).map(p=>p.id).join('/')))
  assert.equal(model.treeLayout(graph,'0',paths).occurrences.length,13)
  assert.equal(model.treeLayout(graph,'0',new Set()).occurrences.length,1)
  assert.equal(graph.people['12'].nom,'Rabe 12')
})
test('budget d’affichage extensible, pas une limite de générations', () => {
  const graph=model.mergeFrontier(model.emptyGraph(),frontier(['r','a','b'].map(person),[{source:'r',cible:'a',type:'ENFANT'},{source:'r',cible:'b',type:'ENFANT'}]),'r')
  assert.equal(model.treeLayout(graph,'r',new Set(['r']),2).overflow,true)
  assert.equal(model.treeLayout(graph,'r',new Set(['r']),10).occurrences.length,3)
})
test('operation_id réutilisé après réponse perdue, PIN jamais gardé dans la demande mémorisée', () => {
  const input={nom:'Ancêtre',nested:{prenom:'Élie'}}; const op=new model.PendingTreeOperation(input,'operation-fictive')
  input.nested.prenom='Modifié'
  assert.equal(op.body('123456').operation_id,op.body('654321').operation_id)
  assert.equal(op.body().nested.prenom,'Élie'); assert.equal('pin' in op.payload,false)
  assert.throws(()=>new model.PendingTreeOperation({pin:'123456'}),/PIN_NOT_ALLOWED/)
})
test('ADMIN et PASTEUR seuls gestionnaires ; MEMBRE/BUREAU et anonyme exclus', () => {
  for(const role of ['ADMIN','PASTEUR'])assert.equal(model.canManageTree(role),true)
  for(const role of ['MEMBRE','BUREAU_ZANAKA_AMPIELEZANA',undefined])assert.equal(model.canManageTree(role),false)
})
test('FR/MG : mêmes clés, aucun libellé nouveau vide', () => {
  const keys=o=>Object.entries(o).flatMap(([k,v])=>typeof v==='string'?[k]:keys(v).map(s=>`${k}.${s}`)).sort()
  assert.deepEqual(keys(messages.tetiaranaFr),keys(messages.tetiaranaMg))
  assert.equal(messages.tetiaranaMg.title,'Tetiarana')
  const check=o=>Object.values(o).forEach(v=>typeof v==='string'?assert.ok(v.trim()):check(v));check(messages.tetiaranaMg)
})
test('confirmation humaine : plafond atomique de 50, sans doublon, retrait possible', () => {
  let ids=[]
  for(let n=0;n<60;n++)ids=model.confirmAbsence(ids,String(n),true)
  assert.equal(ids.length,50)
  assert.equal(model.confirmAbsence(ids,'0',true).length,50)
  ids=model.confirmAbsence(ids,'0',false)
  assert.equal(model.confirmAbsence(ids,'60',true).length,50)
})
test('bilan fondé uniquement sur les opérations retournées ; absence de résultat distincte de zéro', () => {
  assert.deepEqual(model.initializationSummary({operations:[{action:'CREER'},{action:'CONSERVER'},{action:'CREER'}],exclus:[{}]}),{created:2,associations:2,processed:3,excluded:1,filiations:null,reused:null,failures:null})
  assert.deepEqual(model.initializationSummary({}),{created:null,associations:null,processed:null,excluded:null,filiations:null,reused:null,failures:null})
})
const client=await load(compile(await source('../../api/apiClient.ts')).replaceAll('import.meta.env.VITE_API_URL',"''"))
globalThis.__tetClient=client
const api=await load(compile(await source('../../api/tetiarana.ts')).replace(/import \{[^}]+\} from ['"]\.\/apiClient['"];?/, 'const {apiClient,ApiError,AUTH_SESSION_EXPIRED_EVENT}=globalThis.__tetClient;'))
test('erreurs métier connues traduites sans analyser un message libre ni inventer une cause', async () => {
  globalThis.__tetModel=model;globalThis.__tetApi=api
  const code=compile(await source('../../components/tetiarana/hooks.ts'))
    .replace(/from ['"]react['"]/g,`from ${JSON.stringify(import.meta.resolve('react'))}`)
    .replace(/import \{ ApiError \} from ['"][^'"]*apiClient['"];?/, 'const {ApiError}=globalThis.__tetClient;')
    .replace(/import \{ mutateTree \} from ['"][^'"]*tetiarana['"];?/, 'const {mutateTree}=globalThis.__tetApi;')
    .replace(/import \{ PendingTreeOperation \} from ['"][^'"]*model['"];?/, 'const {PendingTreeOperation}=globalThis.__tetModel;')
    .replace(/import \{ useLanguage \} from ['"][^'"]*useLanguage['"];?/, 'const useLanguage=()=>({t:k=>k});')
  const hooks=await load(code),t=k=>k
  assert.equal(hooks.errorText(new client.ApiError(409,{code:'TETIARANA_ASSOCIATION'}),t),'tetiarana.duplicate')
  assert.equal(hooks.errorText(new client.ApiError(409,{code:'TETIARANA_RECIPROCITE'}),t),'tetiarana.reasons.TETIARANA_FILIATION')
  assert.equal(hooks.errorText(new client.ApiError(503,{code:'TETIARANA_UNAVAILABLE'}),t),'tetiarana.error')
})
test('client API : recherche serveur, pagination et abort transmis', async () => {
  const calls=[];const controller=new AbortController()
  const m=mock.method(globalThis,'fetch',async(url,options)=>{calls.push([url,options]);return new Response(JSON.stringify({success:true,data:{items:[],total:0,page:2,limit:20}}),{status:200})})
  try {await api.listRazambe('Rabe & Élie',2,controller.signal);const u=new URL(calls[0][0],'http://local');assert.equal(u.searchParams.get('q'),'Rabe & Élie');assert.equal(u.searchParams.get('page'),'2');assert.equal(calls[0][1].signal,controller.signal);assert.equal(calls[0][1].credentials,'include')} finally {m.mock.restore()}
})
test('client : API réelle sans faux repli pour une indisponibilité avant migration', async () => {
  const m=mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({success:false,code:'TETIARANA_UNAVAILABLE'}),{status:503}))
  try {await assert.rejects(api.listRazambe('',1),e=>e.status===503)} finally {m.mock.restore()}
})
test('mutation : expiration de session signalée, sans renvoi automatique du PIN ni refresh', async () => {
  const previous=globalThis.window
  globalThis.window=new EventTarget()
  let expired=0,calls=0
  globalThis.window.addEventListener(client.AUTH_SESSION_EXPIRED_EVENT,()=>expired++)
  const m=mock.method(globalThis,'fetch',async()=>{calls++;return new Response(JSON.stringify({success:false}),{status:401})})
  try {await assert.rejects(api.mutateTree('elements','POST',{operation_id:'fictif'}),e=>e.status===401);assert.equal(expired,1);assert.equal(calls,1)} finally {m.mock.restore();if(previous===undefined)delete globalThis.window;else globalThis.window=previous}
})
test('client : récupération minimale des identités, pas de chargement de tout l’annuaire', async () => {
  const calls=[];const m=mock.method(globalThis,'fetch',async url=>{calls.push(url);return new Response(JSON.stringify({success:true,data:[{id:'p',nom:'Rabe',prenom:'Élie',annee_naissance:1940}]}),{status:200})})
  try {const data=await api.searchTreePeople('Rabe');assert.deepEqual(data,[{id:'p',nom:'Rabe',prenom:'Élie'}]);assert.match(calls[0],/recherche-personne\?q=Rabe/)} finally {m.mock.restore()}
})
test('routes protégées et anciennes routes/fonctions présentes', async () => {
  const routes=await source('../../routes/AppRouter.tsx')
  for(const p of ['branches','branches/:id_element','personnes/:id/arbre','tetiarana','tetiarana/:id','tetiarana/gestion','tetiarana/initialisation','admin/profil/pin','soso-kevitra','tetikasa','vaovao'])assert.ok(routes.includes(`path="${p}"`),p)
  assert.match(routes,/RoleRoute role=\{\["ADMIN", "PASTEUR"\]\}[\s\S]*path="tetiarana\/gestion"/)
  const modal=await source('../../components/branches/BranchCreateModal.tsx');assert.doesNotMatch(modal,/createElement\(/);assert.match(modal,/'MEMBRE','ADMIN','PASTEUR'/);assert.match(modal,/\/api\/elements\/avec-representant/)
})
test('aucune persistance de généalogie/PIN dans le nouveau socle ; incertitude conservée', async () => {
  for(const p of ['../../api/tetiarana.ts','../../components/tetiarana/model.ts','../../components/tetiarana/hooks.ts'])assert.doesNotMatch(await source(p),/localStorage|sessionStorage|console\.log/)
  const hooks=await source('../../components/tetiarana/hooks.ts');assert.match(hooks,/if \(!uncertain\) pending\.current = null/)
  const admin=await source('./TetiaranaAdmin.tsx');assert.match(admin,/finally \{ setPin\(''\) \}/)
})

test('types confirmés conservés ; type arbitraire éliminé sans déduction de profondeur',()=>{
 const g=model.mergeFrontier(model.emptyGraph(),frontier([{...person('r'),type_familial:'RAZAMBE'},{...person('a'),type_familial:'SAMPANA'},{...person('b'),type_familial:'INVENTE'}],[]),'r');
 assert.equal(g.people.a.type_familial,'SAMPANA');assert.equal(g.people.b.type_familial,undefined)
})
test('compteurs serveur prioritaires, anciens résultats restent explicitement incomplets',()=>{
 const r=model.initializationSummary({operations:[{action:'CREER'}],compteurs:{elements_traites:4,personnes_creees:1,associations_creees:1,filiations_creees:2,filiations_reutilisees:1,elements_exclus:3,echecs:0}})
 assert.deepEqual(r,{created:1,associations:1,processed:4,excluded:3,filiations:2,reused:1,failures:0})
})
test('récupération serveur lecture seule, session authentifiée, aucune relance automatique',async()=>{
 const calls=[];const m=mock.method(globalThis,'fetch',async(url,options)=>{calls.push([url,options]);return new Response(JSON.stringify({success:true,data:{etat:'NON_CONFIRME',resultat:null}}),{status:200})})
 try {await api.initializationOperations();const r=await api.initializationOperation('operation-fictive');assert.equal(r.etat,'NON_CONFIRME');assert.equal(r.resultat,null);assert.equal(calls.length,2);for(const [,o] of calls){assert.ok(!o.method||o.method==='GET');assert.equal(o.credentials,'include');assert.equal(o.body,undefined)}}finally{m.mock.restore()}
 const sourceCode=await source('../../components/tetiarana/OperationRecovery.tsx');assert.doesNotMatch(sourceCode,/localStorage|sessionStorage|mutateTree|simulateTree/);assert.match(sourceCode,/operation.etat === 'TERMINEE' && operation.resultat/)
})

test('reprise et clôture : même référence, confirmations explicites, pas de nouvel identifiant ni refresh PIN',async()=>{
 const calls=[];const m=mock.method(globalThis,'fetch',async(url,options)=>{calls.push([url,options]);return new Response(JSON.stringify({success:true,data:{operation_id:'reference-fictive',etat:'INTERROMPUE',actions:{reprendre:true,cloturer:true,reconcilier:true}}}),{status:200})})
 try {
  await api.reconcileInitialization('reference-fictive');await api.recoverInitializationAction('reference-fictive','reprise','654321');await api.recoverInitializationAction('reference-fictive','cloture','654321');
  assert.equal(calls.length,3);assert.ok(calls.every(([u])=>u.includes('/operations/reference-fictive/')))
  assert.deepEqual(JSON.parse(calls[1][1].body),{pin:'654321',confirmation:'REPRENDRE_TETIARANA',sauvegarde_verifiee:true});assert.equal(JSON.parse(calls[2][1].body).abandon_confirme,true)
  const sourceCode=await source('../../components/tetiarana/OperationRecovery.tsx');assert.doesNotMatch(sourceCode,/randomUUID|localStorage|sessionStorage/);assert.match(sourceCode,/selected.actions/);assert.match(sourceCode,/setPin\(''\)/)
 }finally{m.mock.restore()}
})

test('GEN005F proposition de création rendue avec zéro, un ou plusieurs résultats, sans appel API', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createElement } = await import('react');
  const moduleUrl = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
  const reactFixture = moduleUrl(`export const useEffect=()=>{}; export const useState=()=>[globalThis.__tetiaranaUiStates.shift(),()=>{}];`);
  const languageFixture = moduleUrl(`export const useLanguage=()=>({t:key=>globalThis.__tetiaranaUiText[key.split('.').at(-1)]??key});`);
  const modelFixture = moduleUrl(`export const personName=p=>p?[p.nom,p.prenom].filter(Boolean).join(' '):''; export const canManageTree=role=>['ADMIN','PASTEUR'].includes(role);`);
  const apiFixture = moduleUrl(`export const searchTreePeople=()=>{throw Error('API_FORBIDDEN')};`);
  const routerFixture = moduleUrl(`import {createElement} from ${JSON.stringify(import.meta.resolve('react'))}; export const Link=({to,children,...rest})=>createElement('a',{href:to,...rest},children); export const NavLink=Link; export const Outlet=()=>null;`);
  const replacements = {
    react: reactFixture, 'react/jsx-runtime': import.meta.resolve('react/jsx-runtime'),
    'react-router-dom': routerFixture, 'lucide-react': import.meta.resolve('lucide-react'),
    '../../hooks/useAuth': moduleUrl(`export const useAuth=()=>({user:{compte:{role:'ADMIN'}}});`),
    '../../hooks/useLanguage': languageFixture, '../../api/tetiarana': apiFixture,
    '../vaovao/VaovaoShared': moduleUrl(`export const VaovaoPinInput=()=>null;`),
    './model': modelFixture, './hooks': moduleUrl(`export const errorText=()=>'';`),
    './gen009R': moduleUrl(`export const useGen009=()=>({administration:'Administration'});`),
  };
  let compiled = ts.transpileModule(await source('../../components/tetiarana/Shared.tsx'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  compiled = compiled.replace(/import ['"]\.\/Tetiarana\.css['"];?/g, '');
  compiled = compiled.replace(/from (["'])([^"']+)\1/g, (_match, _quote, name) => {
    assert.ok(replacements[name], `Unexpected dependency: ${name}`);
    return `from ${JSON.stringify(replacements[name])}`;
  });
  const { PersonSearch } = await import(moduleUrl(compiled));
  globalThis.__tetiaranaUiText = messages.tetiaranaFr;
  try {
    for (const rows of [[], [person('a')], [person('a'), person('b')]]) {
      globalThis.__tetiaranaUiStates = ['Recherche', rows, undefined, false];
      const html = renderToStaticMarkup(createElement(PersonSearch, { selected: null, onSelect() {}, onCreate() {} }));
      assert.ok(html.includes(messages.tetiaranaFr.personNotListed));
      assert.ok(html.includes('tet-create-person-button'));
      for (const p of rows) assert.ok(html.includes(p.nom));
    }
    globalThis.__tetiaranaUiStates = ['Recherche', [], undefined, false];
    assert.equal(renderToStaticMarkup(createElement(PersonSearch, { selected: null, onSelect() {} })).includes('tet-create-person-button'), false);
  } finally { delete globalThis.__tetiaranaUiStates; delete globalThis.__tetiaranaUiText; }
});
