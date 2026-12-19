import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { Bold, CaseSensitive, FileText, Heading2, Heading3, Heading4, ImagePlus, Italic, Link2, List, ListOrdered, Pilcrow, Quote, Redo2, Undo2 } from 'lucide-react'
import { EditorContent, Extension, Node, NodeViewWrapper, ReactNodeViewRenderer, useEditor } from '@tiptap/react'
import type { NodeViewProps } from '@tiptap/react'
import { Fragment, Slice } from '@tiptap/pm/model'
import { NodeSelection, Plugin } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import { useLanguage } from '../../hooks/useLanguage'
import type { VaovaoContent, VaovaoMedia } from '../../types/vaovao'
import { VaovaoProtectedImage } from './VaovaoShared'
import { editorLink, fitsVaovaoEditor, fromVaovaoEditor, toVaovaoEditor } from './vaovaoEditorAdapter'

const adapterAttributes = Extension.create({
  name: 'vaovaoAdapterAttributes',
  addGlobalAttributes() {
    return [
      { types: ['paragraph', 'heading', 'vaovaoQuote'], attributes: {
        sourceFragments: { default: null, rendered: false },
        adapterFiller: { default: false, rendered: false },
      } },
      { types: ['bulletList', 'orderedList'], attributes: {
        adapterEmptyList: { default: false, rendered: false },
      } },
    ]
  },
})

const quote = Node.create({
  name: 'vaovaoQuote',
  group: 'block',
  content: 'inline*',
  defining: true,
  parseHTML: () => [{ tag: 'blockquote' }],
  renderHTML: () => ['blockquote', 0],
})

function mediaExtension(articleId: string, files: VaovaoMedia[]) {
  function Media({ node }: NodeViewProps) {
    const { t } = useLanguage()
    const file = files.find(item => item.id.toLowerCase() === node.attrs.idMedia?.toLowerCase())
    return <NodeViewWrapper as="figure" className="vaovao-wysiwyg-media" contentEditable={false}>
      {file?.type_media === 'IMAGE' && node.attrs.kind === 'image'
        ? <VaovaoProtectedImage articleId={articleId} media={file}/>
        : <span>{file?.nom_fichier ?? t('vaovao.mediaError')}</span>}
      {node.attrs.legende && <figcaption>{node.attrs.legende}</figcaption>}
    </NodeViewWrapper>
  }
  return Node.create({
    name: 'vaovaoMedia',
    group: 'block',
    atom: true,
    addAttributes: () => ({
      kind: { default: 'image', rendered: false },
      idMedia: { default: null, rendered: false },
      legende: { default: null, rendered: false },
    }),
    renderHTML: () => ['figure'],
    addNodeView: () => ReactNodeViewRenderer(Media),
  })
}

const starter = StarterKit.configure({
  heading: { levels: [2, 3, 4] },
  blockquote: false,
  code: false,
  codeBlock: false,
  strike: false,
  underline: false,
  horizontalRule: false,
  link: {
    openOnClick: false, autolink: false, linkOnPaste: false,
    isAllowedUri: value => Boolean(editorLink(value)),
  },
})

export function vaoEditorExtensions(articleId: string, files: VaovaoMedia[]) {
  return [starter, adapterAttributes, quote, mediaExtension(articleId, files)]
}

type Panel = { kind: 'link'; value: string } | { kind: 'IMAGE' | 'PDF'; id: string; caption: string; editing: boolean }
type Props = {
  value: VaovaoContent | null
  onChange: (content: VaovaoContent | null) => void
  articleId: string
  media: VaovaoMedia[]
  disabled?: boolean
}

export function VaovaoContentEditor({ value, onChange, articleId, media, disabled = false }: Props) {
  const { t, language } = useLanguage()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [error, setError] = useState<'format' | 'link' | null>(null)
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: !disabled,
    extensions: [
      ...vaoEditorExtensions(articleId, media),
      Extension.create({
        name: 'vaovaoContentGuard',
        addProseMirrorPlugins: () => [new Plugin({
          filterTransaction(transaction) {
            if (!transaction.docChanged) return true
            const valid = fitsVaovaoEditor(fromVaovaoEditor(transaction.doc.toJSON()))
            if (!valid) queueMicrotask(() => setError('format'))
            return valid
          },
        })],
      }),
    ],
    content: toVaovaoEditor(value),
    editorProps: {
      attributes: { class: 'vaovao-wysiwyg-surface', role: 'textbox', 'aria-multiline': 'true' },
      handlePaste(view, event) {
        const text = event.clipboardData?.getData('text/plain')
        if (!text || !view.editable) return true
        if (text.length > 262144) { setError('format'); return true }
        const { schema } = view.state
        const paragraphs = text.replace(/\r\n?/g, '\n').replaceAll('\0', '').split('\n')
          .map(line => schema.nodes.paragraph.create(null, line ? schema.text(line) : undefined))
        view.dispatch(view.state.tr.replaceSelection(Slice.maxOpen(Fragment.fromArray(paragraphs))).scrollIntoView())
        return true
      },
      handleDrop: (_view, _event, _slice, moved) => !moved,
    },
    onUpdate({ editor: current }) {
      setError(null)
      setPanel(null)
      onChange(fromVaovaoEditor(current.getJSON()))
    },
  })
  useEffect(() => { editor?.setEditable(!disabled, false) }, [editor, disabled])
  useEffect(() => { editor?.setOptions({ editorProps: {
    ...editor.options.editorProps,
    attributes: { class: 'vaovao-wysiwyg-surface', role: 'textbox', 'aria-multiline': 'true', 'aria-label': t('vaovao.fields.contenu') },
  } }) }, [editor, t])

  const canEdit = !!editor && !disabled
  const active = (name: string, attrs?: Record<string, unknown>) => editor?.isActive(name, attrs) ?? false
  const inList = active('bulletList') || active('orderedList')
  const selected = editor?.state.selection
  const selectedMedia = selected instanceof NodeSelection && selected.node.type.name === 'vaovaoMedia' ? selected.node : null
  function action(Icon: ComponentType<{ size: number; 'aria-hidden': boolean }>, label: string, run: () => void, allowed = true, pressed?: boolean) {
    return <button type="button" disabled={!canEdit || !allowed} title={label} aria-label={label} aria-pressed={pressed}
      onMouseDown={event => event.preventDefault()} onClick={run}><Icon size={17} aria-hidden={true}/></button>
  }
  function openMedia(kind: 'IMAGE' | 'PDF') {
    const existing = selectedMedia && (selectedMedia.attrs.kind === 'image' ? 'IMAGE' : 'PDF') === kind ? selectedMedia : null
    setError(null)
    setPanel({ kind, id: existing?.attrs.idMedia ?? media.find(file => file.type_media === kind)?.id ?? '',
      caption: existing?.attrs.legende ?? '', editing: !!existing })
  }
  function applyPanel() {
    if (!editor || !panel || disabled) return
    if (panel.kind === 'link') {
      const href = editorLink(panel.value.trim())
      if (!href) { setError('link'); return }
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    } else {
      if (!media.some(file => file.id === panel.id && file.type_media === panel.kind)) return
      const attrs = { kind: panel.kind === 'IMAGE' ? 'image' : 'piece_jointe', idMedia: panel.id, legende: panel.caption || null }
      if (panel.editing && selectedMedia) editor.chain().focus().updateAttributes('vaovaoMedia', attrs).run()
      else editor.chain().focus().insertContent({ type: 'vaovaoMedia', attrs }).run()
    }
    setPanel(null)
  }
  function changeCase() {
    if (!editor || !selected || selected.empty) return
    const { from, to } = selected
    const edits: { from: number; to: number; text: string; marks: typeof editor.state.doc.marks }[] = []
    editor.state.doc.nodesBetween(from, to, (node, pos) => {
      if (!node.isText || !node.text) return
      const start = Math.max(from, pos), end = Math.min(to, pos + node.nodeSize)
      edits.push({ from: start, to: end, text: node.text.slice(start - pos, end - pos), marks: node.marks })
    })
    const hasLower = edits.some(edit => edit.text !== edit.text.toLocaleUpperCase(language))
    const transaction = editor.state.tr
    for (const edit of edits.reverse()) {
      const text = hasLower ? edit.text.toLocaleUpperCase(language) : edit.text.toLocaleLowerCase(language)
      transaction.replaceWith(edit.from, edit.to, editor.schema.text(text, edit.marks))
    }
    editor.view.dispatch(transaction)
    editor.commands.focus()
  }

  return <div className="vaovao-rich-writing">
    <div className="vaovao-format-toolbar" role="group" aria-label={t('vaovao.fields.contenu')}>
      <div>
        {action(Pilcrow, t('vaovao.paragraph'), () => editor?.chain().focus().setParagraph().run(), true, active('paragraph'))}
        {action(Heading2, t('vaovao.heading') + ' 2', () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), true, active('heading', { level: 2 }))}
        {action(Heading3, t('vaovao.heading') + ' 3', () => editor?.chain().focus().toggleHeading({ level: 3 }).run(), true, active('heading', { level: 3 }))}
        {action(Heading4, t('vaovao.heading') + ' 4', () => editor?.chain().focus().toggleHeading({ level: 4 }).run(), true, active('heading', { level: 4 }))}
        {action(Bold, t('vaovao.bold'), () => editor?.chain().focus().toggleBold().run(), !inList, active('bold'))}
        {action(Italic, t('vaovao.italic'), () => editor?.chain().focus().toggleItalic().run(), !inList, active('italic'))}
        {action(CaseSensitive, t('vaovao.changeTextCase'), changeCase, !!selected && !selected.empty)}
      </div>
      <div>
        {action(List, t('vaovao.list'), () => editor?.chain().focus().toggleBulletList().run(), true, active('bulletList'))}
        {action(ListOrdered, t('vaovao.ordered'), () => editor?.chain().focus().toggleOrderedList().run(), true, active('orderedList'))}
        {action(Quote, t('vaovao.quote'), () => editor?.chain().focus().toggleNode('vaovaoQuote', 'paragraph').run(), true, active('vaovaoQuote'))}
        {action(ImagePlus, t('vaovao.image'), () => openMedia('IMAGE'), media.some(file => file.type_media === 'IMAGE'))}
        {action(FileText, t('vaovao.attachment'), () => openMedia('PDF'), media.some(file => file.type_media === 'PDF'))}
        {action(Link2, t('vaovao.link'), () => { setError(null); setPanel({ kind: 'link', value: editor?.getAttributes('link').href ?? '' }) },
          active('link') || (!!selected && !selected.empty), active('link'))}
        {action(Undo2, t('vaovao.undoContent'), () => editor?.chain().focus().undo().run(), editor?.can().undo() ?? false)}
        {action(Redo2, t('vaovao.redoContent'), () => editor?.chain().focus().redo().run(), editor?.can().redo() ?? false)}
      </div>
    </div>
    {panel && <div className="vaovao-wysiwyg-panel" onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); setPanel(null); setError(null); editor?.commands.focus() }
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); applyPanel() }
    }}>
      {panel.kind === 'link' ? <>
        <label>{t('vaovao.link')}<input type="url" value={panel.value} onChange={event => setPanel({ ...panel, value: event.target.value })}/></label>
        {active('link') && <button type="button" onClick={() => { editor?.chain().focus().extendMarkRange('link').unsetLink().run(); setPanel(null) }}>{t('vaovao.removeEditorLink')}</button>}
      </> : <>
        <label>{t('vaovao.chooseMedia')}<select value={panel.id} onChange={event => setPanel({ ...panel, id: event.target.value })}>
          {media.filter(file => file.type_media === panel.kind).map(file => <option key={file.id} value={file.id}>{file.nom_fichier}</option>)}
        </select></label>
        <label>{t('vaovao.caption')}<input value={panel.caption} maxLength={1000} onChange={event => setPanel({ ...panel, caption: event.target.value })}/></label>
      </>}
      <button type="button" onClick={applyPanel}>{t('vaovao.applyEditorChange')}</button>
      <button type="button" onClick={() => { setError(null); setPanel(null); editor?.commands.focus() }}>{t('vaovao.reference.cancel')}</button>
    </div>}
    {error && <p role="alert">{t(error === 'link' ? 'vaovao.invalidEditorLink' : 'vaovao.editorFormatLimit')}</p>}
    <EditorContent editor={editor}/>
    {!media.some(file => file.type_media === 'IMAGE') && <p className="vaovao-hint">{t('vaovao.saveImageBeforeInsert')}</p>}
  </div>
}
