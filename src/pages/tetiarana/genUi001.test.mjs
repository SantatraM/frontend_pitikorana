import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'
const source=await readFile(new URL('../../components/tetiarana/treePresentation.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText
const {directRelationLabel:label}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const edge=(source,cible,type,more={})=>({source,cible,type,...more})
test('les libellés distinguent un parent réel, son enfant et les liens latéraux',()=>{
  const links=[edge('p','r','ENFANT'),edge('r','c','ENFANT'),edge('s','r','CONJOINT'),edge('r','f','FRATRIE')]
  assert.equal(label(links,'r','p'),'directParent')
  assert.equal(label(links,'r','c'),'directChild')
  assert.equal(label(links,'r','s'),'directSpouse')
  assert.equal(label(links,'r','f'),'sibling')
  assert.equal(label(links,'r','r'),null)
})
test('aucun libellé de parenté inventé depuis un chemin ou un classement familial',()=>{
  const links=[edge('a','p','ENFANT'),edge('p','r','ENFANT'),edge('z','r','RAZAMBE')]
  assert.equal(label(links,'r','a'),null)
  assert.equal(label(links,'r','z'),null)
  assert.equal(label(links,'r','inconnu'),null)
})
test('un lien historique à examiner ou contradictoire ne reçoit pas de parenté certaine',()=>{
  assert.equal(label([edge('p','r','ENFANT',{a_examiner:true})],'r','p'),null)
  assert.equal(label([edge('p','r','ENFANT'),edge('r','p','ENFANT')],'r','p'),null)
})
