import {useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {TetiaranaAdmin} from './TetiaranaAdmin'
import {GenealogyCorrectionsPage} from './GenealogyCorrectionsPage'
import {useGen009} from '../../components/tetiarana/gen009R'
import '../../components/tetiarana/Gen009R.css'
export function TetiaranaAdministration(){const c=useGen009(),[query]=useSearchParams(),[tab,setTab]=useState(query.get('onglet')==='corrections'?'corrections':'elements');return <main className="gen-sheet gen009-admin"><Link to="/tetiarana">← Tetiarana</Link><header className="gen-heading"><h1>{c.administration}</h1></header><nav className="gen-category"><button aria-pressed={tab==='elements'} onClick={()=>setTab('elements')}>{c.elements}</button><button aria-pressed={tab==='corrections'} onClick={()=>setTab('corrections')}>{c.corrections}</button></nav><div className="gen-admin-workspace"><div hidden={tab!=='elements'}><TetiaranaAdmin/></div><div hidden={tab!=='corrections'}><GenealogyCorrectionsPage administrative/></div></div></main>}
