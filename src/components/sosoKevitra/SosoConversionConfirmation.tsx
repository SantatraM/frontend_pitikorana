import {useEffect,useRef} from 'react'
import {useLanguage} from '../../hooks/useLanguage'
export function SosoConversionConfirmation({open,busy,onCancel,onConfirm}:{open:boolean;busy:boolean;onCancel:()=>void;onConfirm:()=>void}){
 const {t}=useLanguage(),dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=dialog.current;if(open&&!node?.open)node?.showModal();if(!open&&node?.open)node.close()},[open])
 return <dialog ref={dialog} className="soso-conversion-dialog" aria-labelledby="soso-conversion-title" onCancel={e=>{e.preventDefault();if(!busy)onCancel()}}>
 <h2 id="soso-conversion-title">{t('soso.createTetikasa')}</h2><p>{t('soso.createTetikasaConfirm')}</p>
 <div><button type="button" disabled={busy} onClick={onCancel}>{t('soso.cancel')}</button><button type="button" className="primary" disabled={busy} onClick={onConfirm}>{t('soso.confirm')}</button></div></dialog>
}
