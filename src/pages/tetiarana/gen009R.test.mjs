import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2023}}).outputText;
const load=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const model=await load(compile(await read('../../components/tetiarana/model.ts')));
const person=id=>({id,nom:'Fictif '+id,prenom:null});
function graph(links){return model.mergeFrontier(model.emptyGraph(),{personnes:['r','p','c','s','x'].map(person),liens:links,developpables:[],continuation:null},'r')}
test('mode ascendants : liens réels inversés visuellement, parent au-dessus, jamais classé par génération',()=>{
 const g=graph([{source:'r',cible:'p',type:'PARENT'}]);g.people.p.type_familial='SAMPANA';
 const layout=model.treeLayout(g,'r',new Set(['r']),500,3,'ASCENDANTS');
 const root=layout.occurrences.find(o=>o.person.id==='r'),parent=layout.occurrences.find(o=>o.person.id==='p');
 assert(parent);assert(parent.y<root.y);assert.equal(parent.person.type_familial,'SAMPANA');assert.equal(layout.lines[0].from,parent.key);assert.equal(layout.lines[0].to,root.key);
});
test('famille proche : parents, conjoints, fratrie et enfants réels sans parent inventé',()=>{
 const g=graph([{source:'r',cible:'p',type:'PARENT'},{source:'r',cible:'c',type:'ENFANT'},{source:'r',cible:'s',type:'FRATRIE'},{source:'r',cible:'x',type:'CONJOINT'}]);
 const layout=model.closeFamilyLayout(g,'r');assert.equal(layout.occurrences.length,4);assert.equal(layout.lines.length,3);assert.equal(layout.occurrences.find(o=>o.person.id==='r').spouses[0].id,'x');assert.equal(layout.lines.filter(l=>l.type==='FRATRIE').length,1);
 const lone=model.closeFamilyLayout(graph([]),'r');assert.equal(lone.occurrences.length,1);assert.equal(lone.lines.length,0);
});
test('conservation du chargement et des chemins ascendants bornés',()=>{
 const g=graph([{source:'r',cible:'p',type:'PARENT'},{source:'p',cible:'r',type:'PARENT'}]);
 assert.deepEqual([...model.loadedPaths(g,'r',12,500,'ASCENDANTS')],['r','r/p']);
 assert.equal(model.loadedPaths(g,'r',1,500,'ASCENDANTS').size,1);
});
test('FR/MG : toutes les nouvelles formulations disponibles, modes distincts des types communautaires',async()=>{
 const source=(await read('../../components/tetiarana/gen009R.ts')).replace(/^import .*\n/,'').replace(/export const useGen009[\s\S]*/,'');
 const {gen009Fr:fr,gen009Mg:mg}=await load(compile(source));assert.deepEqual(Object.keys(fr).sort(),Object.keys(mg).sort());for(const k of Object.keys(fr)){assert(fr[k].trim());assert(mg[k].trim())}assert.notEqual(mg.ancestors,'Razambe');assert.notEqual(mg.descendants,'Taranaka');
});
test('points d’entrée conservés : fiche individuelle non modifiée, arbre commun routé extérieurement',async()=>{
 const routes=await read('../../routes/AppRouter.tsx'),tree=await read('./TetiaranaTree.tsx'),admin=await read('./TetiaranaAdministration.tsx'),shared=await read('../../components/tetiarana/Shared.tsx');
 assert.match(routes,/path="personnes\/:id\/arbre"[\s\S]{0,200}TetiaranaTree personEntry/);assert.match(tree,/personEntry\?'FAMILLE':'DESCENDANTS'/);assert(tree.includes('personFrontier'));assert(tree.includes('AbortController'));assert(tree.includes('requestFullscreen'));
 assert.match(admin,/hidden=.*elements/);assert.match(admin,/hidden=.*corrections/);assert(!shared.includes('/tetiarana/initialisation'));assert(shared.includes('/tetiarana/administration'));
});
test('inscription publique : autodéclaration, référentiels indépendants, aucun annuaire nominatif',async()=>{
 const page=await read('../public/InscriptionPage.tsx'),api=await read('../../api/registrationPrivacy.ts'),matching=await read('../../components/registration/RegistrationMatching.tsx');
 assert(page.includes('Promise.allSettled'));assert(page.includes('getPublicFamilyReferences as getElements'));assert(!page.includes('rechercherPersonnesInscription'));assert(page.includes('<NouvelleFicheForm'));
 assert(api.includes('/referentiels-familiaux'));assert(matching.includes('AbortController'));assert(matching.includes('compte_existant'));assert(matching.includes('identite_confirmee'));assert(matching.includes('creation_distincte_confirmee'));
});
