import type {TreeLink} from '../../types/tetiarana'

/** Labels describe direct, returned edges only. No inferred pedigree or gender. */
export function directRelationLabel(links:TreeLink[],root:string,person:string) {
  if(root===person)return null
  const labels=new Set<'directParent'|'directChild'|'directSpouse'|'sibling'>()
  for(const edge of links) {
    if(edge.a_examiner||!((edge.source===root&&edge.cible===person)||(edge.source===person&&edge.cible===root)))continue
    if(edge.type==='ENFANT')labels.add(edge.source===root?'directChild':'directParent')
    if(edge.type==='CONJOINT')labels.add('directSpouse')
    if(edge.type==='FRATRIE')labels.add('sibling')
  }
  return labels.size===1?[...labels][0]:null
}
