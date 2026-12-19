import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')
const compile = (source, jsx = false) => ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023,
  jsx: jsx ? ts.JsxEmit.ReactJSX : undefined,
} }).outputText
const scopeUrl = `data:text/javascript;base64,${Buffer.from(compile(await read('../../components/vaovao/vaovaoScope.ts'))).toString('base64')}`
const navigationUrl = `data:text/javascript;base64,${Buffer.from(compile(await read('../../utils/moduleNavigation.ts'))).toString('base64')}`
const load = (source) => {
  const resolved = source.replace(/import \{ VaovaoAuthor \} from ['"][^'"]*VaovaoAuthor['"];?/, 'const { VaovaoAuthor } = globalThis.__vaovaoAuthor;').replace(/from ['"](react(?:\/jsx-runtime)?|react-router-dom|lucide-react)['"]/g,
    (_, name) => `from ${JSON.stringify(import.meta.resolve(name))}`)
    .replace(/from ['"][^'"]*vaovaoScope['"]/g, `from ${JSON.stringify(scopeUrl)}`)
    .replace(/from ['"][^'"]*moduleNavigation['"]/g, `from ${JSON.stringify(navigationUrl)}`)
  return import(`data:text/javascript;base64,${Buffer.from(resolved).toString('base64')}`)
}
const client = await load(compile(await read('../../api/apiClient.ts')).replaceAll('import.meta.env.VITE_API_URL', "''"))
globalThis.__vaovaoClient = client
const helpers = await load(compile(await read('../../components/vaovao/vaovaoHelpers.ts'))
  .replace(/import \{ ApiError \} from '[^']+';/, 'const {ApiError} = globalThis.__vaovaoClient;'))
const messages = await load(compile(await read('../../i18n/vaovao.ts')))
const translator = (key) => key.split('.').slice(1).reduce((value, field) => value[field], messages.vaovaoFr)
globalThis.__vaovaoAuthor = await load(compile(await read('../../components/vaovao/VaovaoAuthor.tsx'), true).replace(/import[^;]*useLanguage[^;]*;/, 'const useLanguage = () => globalThis.__vaovaoHooks.useLanguage();'))

test('editor fields start clean and become clean again after reverting in FR and MG', async () => {
  const { hasVaovaoFieldChanges, simpleFields } = await load(compile(await read('../../components/vaovao/vaovaoSimpleEditor.ts')))
  for (const language of ['fr', 'mg']) {
    const defaults = { ...helpers.workingFields(), id_langue: language }
    assert.equal(hasVaovaoFieldChanges(defaults, defaults, true), false)
    assert.equal(hasVaovaoFieldChanges({ ...defaults, titre: 'Vaovao' }, defaults, true), true)
    assert.equal(hasVaovaoFieldChanges({ ...defaults, ...simpleFields('') }, defaults, true), false)
    const article = { ...defaults, titre: 'Vaovao', ...simpleFields('Fiaraha-miasa'), resume: 'Extrait indépendant' }
    assert.equal(hasVaovaoFieldChanges(article, { ...article }, true), false)
    assert.equal(hasVaovaoFieldChanges({ ...article, ...simpleFields('Fanovana') }, article, true), true)
    assert.equal(hasVaovaoFieldChanges({ ...article, ...simpleFields('Fiaraha-miasa') }, article, true), false)
  }
  assert.equal(messages.vaovaoFr.unsaved, 'Modifications non enregistrées')
  assert.equal(messages.vaovaoMg.unsaved, 'Misy fanovana tsy voatahiry')
})

test('saving editor fields adopts canonical data and preserves changes made before the response', async () => {
  const { hasVaovaoFieldChanges, mergeSavedVaovaoFields, simpleFields } = await load(compile(await read('../../components/vaovao/vaovaoSimpleEditor.ts')))
  const submitted = { ...helpers.workingFields(), titre: '  Vaovao  ', ...simpleFields('Fiaraha-miasa') }
  const saved = { ...submitted, titre: 'Vaovao' }
  assert.deepEqual(mergeSavedVaovaoFields(submitted, submitted, saved, true), saved)
  const late = { ...submitted, id_categorie: 'new-category', ...simpleFields('Fanovana') }
  const merged = mergeSavedVaovaoFields(late, submitted, saved, true)
  assert.deepEqual(merged, { ...late, titre: 'Vaovao' })
  assert.equal(hasVaovaoFieldChanges(merged, saved, true), true)
  assert.equal(hasVaovaoFieldChanges(merged, submitted, true), true)
})

test('structured editor detects media changes and recognizes reverted formatting', async () => {
  const { hasVaovaoFieldChanges } = await load(compile(await read('../../components/vaovao/vaovaoSimpleEditor.ts')))
  const original = { ...helpers.workingFields(), contenu: { version: 1, blocs: [
    { type: 'image', idMedia: 'photo' },
    { type: 'piece_jointe', idMedia: 'pdf' },
    { type: 'paragraphe', fragments: [{ texte: 'Vaovao' }] },
  ] } }
  const [image, pdf] = original.contenu.blocs
  const fields = (blocs) => ({ ...original, contenu: { version: 1, blocs } })
  assert.equal(hasVaovaoFieldChanges(fields([image]), original, false), true)
  assert.equal(hasVaovaoFieldChanges(fields([image, { ...pdf, idMedia: 'new-pdf' }]), original, false), true)
  assert.equal(hasVaovaoFieldChanges(fields([
    { idMedia: 'photo', type: 'image', legende: '' }, pdf,
    { type: 'paragraphe', fragments: [{ marques: [], lien: '', texte: 'Vaovao' }] },
  ]), original, false), false)
})

test('incomplete drafts save, while submission identifies every required field', () => {
  const fields = helpers.workingFields()
  assert.deepEqual(helpers.validateVaovaoForm(fields, false), [])
  assert.deepEqual(helpers.validateVaovaoForm(fields, true).sort(), ['titre', 'resume', 'contenu', 'id_langue', 'id_categorie'].sort())
  fields.titre = 'x'.repeat(201)
  assert.deepEqual(helpers.validateVaovaoForm(fields, false), ['titre'])
})

test('structured content detects text and nested lists without demanding an image', () => {
  assert.equal(helpers.hasVaovaoContent([{ type: 'paragraphe', fragments: [{ texte: '  ' }] }]), false)
  assert.equal(helpers.hasVaovaoContent([{ type: 'liste', ordonnee: true, elements: [{ blocs: [{ type: 'citation', fragments: [{ texte: 'Texte' }] }] }] }]), true)
  assert.equal(helpers.hasVaovaoContent([{ type: 'image', idMedia: 'media' }]), true)
})

test('file limits match the server in decimal bytes', () => {
  assert.equal(helpers.validateVaovaoFile({ type: 'image/png', size: 5000000 }), null)
  assert.equal(helpers.validateVaovaoFile({ type: 'image/png', size: 5000001 }), 'size')
  assert.equal(helpers.validateVaovaoFile({ type: 'application/pdf', size: 10000000 }), null)
  assert.equal(helpers.validateVaovaoFile({ type: 'application/pdf', size: 10000001 }), 'size')
  assert.equal(helpers.validateVaovaoFile({ type: 'image/svg+xml', size: 200 }), 'type')
})

test('conflicts, unavailable PIN, invalid PIN and field errors remain explicit', () => {
  const error = (status, code, fields) => new client.ApiError(status, { success: false, code, fields })
  assert.equal(helpers.vaovaoErrorText(error(409, 'VAOVAO_REVISION_CONFLICT'), translator), messages.vaovaoFr.conflict)
  assert.equal(helpers.vaovaoErrorText(error(503, 'VAOVAO_PIN_UNAVAILABLE'), translator), messages.vaovaoFr.pinUnavailable)
  assert.equal(helpers.vaovaoErrorText(error(403, 'VAOVAO_PIN_INVALID'), translator), messages.vaovaoFr.pinInvalid)
  assert.deepEqual(helpers.vaovaoErrorFields(error(400, 'VAOVAO_INCOMPLETE', ['titre', 'id_categorie'])), ['titre', 'id_categorie'])
  assert.equal(helpers.requiresVaovaoReload(error(409, 'VAOVAO_STATE_INVALID')), true)
})

test('FR and MG have identical keys, including all statuses and journal actions', () => {
  function keys(value, prefix = '') {
    return Object.entries(value).flatMap(([key, child]) => typeof child === 'string' ? [`${prefix}${key}`] : keys(child, `${prefix}${key}.`)).sort()
  }
  assert.deepEqual(keys(messages.vaovaoFr), keys(messages.vaovaoMg))
  assert.equal(Object.keys(messages.vaovaoFr.statuses).length, 6)
  assert.equal(Object.keys(messages.vaovaoMg.events).length, 6)
})

let calls = []
globalThis.__vaovaoApi = async (...args) => { calls.push(args); return { success: true, data: {} } }
const api = await load(compile(await read('../../api/vaovao.ts'))
  .replace(/import \{ apiClient \} from '[^']+';/, 'const apiClient = (...args) => globalThis.__vaovaoApi(...args);'))

test('deletion forwards a PIN only when supplied and never refreshes/replays the request', async () => {
  calls = []
  await api.deleteVaovao('article', 3)
  await api.deleteVaovao('article', 3, '123456')
  assert.deepEqual(calls[0][1].body, { revision: 3 })
  assert.deepEqual(calls[1][1].body, { revision: 3, pin: '123456' })
  for (const [, options] of calls) { assert.equal(options.method, 'DELETE'); assert.equal(options.retryAfterRefresh, false) }
})

test('creation, progressive saves and submission use the actual contracts', async () => {
  calls = []
  const fields = helpers.workingFields()
  await api.createVaovao(fields)
  await api.updateVaovao('article', 7, fields)
  await api.submitVaovao('article', 8)
  assert.deepEqual(calls.map(([path]) => path), ['/api/vaovao/articles', '/api/vaovao/articles/article', '/api/vaovao/articles/article/soumissions'])
  assert.deepEqual(calls[1][1].body, { ...fields, revision: 7 })
  assert.deepEqual(calls[2][1].body, { revision: 8 })
})

test('administrative requests bind the exact submission and never automatically replay the PIN', async () => {
  calls = []
  await api.getVaovaoSubmission('article', '3')
  await api.decideVaovao('article', 3, 'refus', 9, '012345', 'Motif')
  assert.equal(calls[0][0], '/api/vaovao/admin/articles/article/soumissions/3')
  assert.equal(calls[1][0], '/api/vaovao/admin/articles/article/soumissions/3/refus')
  assert.deepEqual(calls[1][1].body, { revision: 9, pin: '012345', motif: 'Motif' })
  assert.equal(calls[1][1].retryAfterRefresh, false)
})

test('media mutations carry the revision and protected downloads use the shared blob transport', async () => {
  calls = []
  await api.uploadVaovaoMedia('article', 4, new File(['pdf'], 'file.pdf', { type: 'application/pdf' }), 'old')
  await api.retireVaovaoMedia('article', 'media', 5)
  await api.downloadVaovaoMedia('article', 'media', 2)
  assert.equal(calls[0][1].method, 'PUT')
  assert.equal(calls[0][1].body.get('revision'), '4')
  assert.equal(calls[0][1].body.get('fichier').name, 'file.pdf')
  assert.deepEqual(calls[1][1].body, { revision: 5 })
  assert.equal(calls[2][0], '/api/vaovao/articles/article/medias/media?numero_soumission=2')
  assert.equal(calls[2][1].responseType, 'blob')
})

test('shared API client preserves existing JSON calls and cookie authentication', async () => {
  const previous = globalThis.fetch
  const recorded = []
  globalThis.fetch = async (...args) => { recorded.push(args); return Response.json({ success: true, data: { ok: true } }) }
  try {
    const result = await client.apiClient('/api/existing', { method: 'POST', body: { name: 'test' } })
    assert.deepEqual(result.data, { ok: true })
    assert.equal(recorded[0][1].credentials, 'include')
    assert.equal(recorded[0][1].headers.get('Content-Type'), 'application/json')
    assert.equal(recorded[0][1].body, '{"name":"test"}')
  } finally { globalThis.fetch = previous }
})

test('blob downloads refresh once after a 401 and preserve binary bytes', async () => {
  const previous = globalThis.fetch
  const recorded = []
  globalThis.fetch = async (path, options) => {
    recorded.push([path, options])
    if (recorded.length === 1) return Response.json({ success: false }, { status: 401 })
    if (path === '/api/auth/refresh') return Response.json({ success: true })
    return new Response(new Uint8Array([0, 128, 255, 10]), { headers: { 'Content-Type': 'application/pdf' } })
  }
  try {
    const blob = await client.apiClient('/api/vaovao/articles/id/medias/media', { responseType: 'blob' })
    assert.ok(blob instanceof Blob)
    assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [0, 128, 255, 10])
    assert.equal(recorded.length, 3)
    assert.equal(recorded[1][0], '/api/auth/refresh')
    assert.equal(recorded[2][1].credentials, 'include')
    assert.equal(Object.hasOwn(recorded[2][1], 'responseType'), false)
  } finally { globalThis.fetch = previous }
})

test('decision requests with expired authentication are not retried', async () => {
  const previous = globalThis.fetch
  let count = 0
  globalThis.fetch = async () => { count += 1; return Response.json({ success: false }, { status: 401 }) }
  try {
    await assert.rejects(client.apiClient('/api/vaovao/admin/articles/id/soumissions/1/approbation', { method: 'POST', body: { pin: '012345' }, retryAfterRefresh: false }), (error) => error.status === 401)
    assert.equal(count, 1)
  } finally { globalThis.fetch = previous }
})

globalThis.__vaovaoHooks = {
  useLanguage: () => ({ t: translator, language: 'fr' }),
  useAuth: () => ({ user: { compte: { id: 'account', role: globalThis.__vaovaoRole } } }),
}
globalThis.__vaovaoHelpers = helpers
const shared = await load((compile(await read('../../components/vaovao/VaovaoShared.tsx'), true) + '\nexport { createThumbnailStore };')
  .replace(/import \{ useAuth \} from '[^']+';/, 'const {useAuth} = globalThis.__vaovaoHooks;')
  .replace(/import \{ useLanguage \} from '[^']+';/, 'const {useLanguage} = globalThis.__vaovaoHooks;')
  .replace(/import \{ downloadVaovaoMedia, getVaovaoPublication, getVaovaoArticle, getVaovaoSubmission \} from '[^']+';/, 'const downloadVaovaoMedia = (...args) => globalThis.__thumbnailFixture.download(...args); const getVaovaoPublication = (...args) => globalThis.__thumbnailFixture.detail(...args); const getVaovaoArticle = (...args) => (globalThis.__thumbnailFixture.article ?? globalThis.__thumbnailFixture.detail)(...args); const getVaovaoSubmission = (...args) => (globalThis.__thumbnailFixture.submission ?? globalThis.__thumbnailFixture.detail)(...args);')
  .replace(/import \{ isVaovaoManager, safeVaovaoLink, vaovaoErrorText \} from '[^']+';/, 'const {isVaovaoManager,safeVaovaoLink,vaovaoErrorText} = globalThis.__vaovaoHelpers;')
  .replace(/import ['"]\.\/Vaovao.css['"];?/, ''))

test('rendered content escapes markup and refuses executable links', () => {
  const article = { id: 'article', titre: '<script>title</script>', resume: 'Résumé', medias: [], numero_soumission: null,
    contenu: { version: 1, blocs: [{ type: 'paragraphe', fragments: [{ texte: '<img src=x onerror=alert(1)>', lien: 'javascript:alert(1)' }] }] } }
  const html = renderToStaticMarkup(React.createElement(shared.VaovaoArticleContent, { article }))
  assert.equal(html.includes('<script>'), false)
  assert.equal(html.includes('<img src=x'), false)
  assert.equal(html.includes('href="javascript:'), false)
  assert.ok(html.includes('&lt;script&gt;'))
})

test('administrative navigation appears only for ADMIN and PASTEUR', () => {
  for (const role of ['MEMBRE', 'BUREAU_ZANAKA_AMPIELEZANA', 'ADMIN', 'PASTEUR']) {
    globalThis.__vaovaoRole = role
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null,
      React.createElement(shared.VaovaoShell, { title: 'Vaovao' }, 'Content')))
    assert.equal(html.includes('href="/vaovao/admin"'), ['ADMIN', 'PASTEUR'].includes(role))
  }
})

test('the existing confirmation dialog exposes PIN slots only when the server requires them', () => {
  for (const pinRequired of [false, true]) {
    const markup = renderToStaticMarkup(React.createElement(shared.VaovaoConfirmButton, {
      message: messages.vaovaoFr.deleteConfirm, pinRequired, onConfirm: () => {},
    }, messages.vaovaoFr.delete))
    assert.equal(markup.includes('type="password"'), pinRequired)
    assert.ok(markup.includes('vaovao-confirm-dialog'))
    assert.equal(markup.includes('autoComplete="off"'), pinRequired)
  }
})

test('route guards, deleted journal and PIN form preserve visibility boundaries', async () => {
  const router = await read('../../routes/AppRouter.tsx')
  assert.match(router, /RoleRoute role=\{\["ADMIN", "PASTEUR"\]\}[\s\S]*path="vaovao\/admin"/)
  for (const route of ['vaovao/mes', 'vaovao/nouveau', 'vaovao/:id/modifier', 'vaovao/:id', 'vaovao/admin/:id/soumissions/:numero', 'vaovao/admin/:id/historique']) assert.ok(router.includes(`path="${route}"`))
  const history = await read('./VaovaoHistoryPage.tsx')
  assert.match(history, /history.date_suppression \?[^]*vaovao.journalOnly[^]*: <p><Link/)
  const detail = await read('./VaovaoDetailPage.tsx')
  assert.match(detail, /finally \{ setPin\(''\)/)
  assert.equal(detail.includes('localStorage'), false)
  assert.equal(detail.includes('sessionStorage'), false)
  assert.match(detail, /article.numero_soumission === article.numero_derniere_soumission/)
  const editor = await read('./VaovaoEditorPage.tsx')
  assert.match(editor, /await operationToRun\(saved.id, saved.revision\)[\s\S]*await getVaovaoArticle/)
  assert.match(editor, /key=\{`\$\{id\}\/\$\{user\?\.compte.id\}\/\$\{user\?\.compte.role\}`\}/)
})

test('publication, archive and author-reason clients use the new authenticated contracts', async () => {
  calls.length = 0
  const filters = { q: 'fête & partage', categorie: 'category-id', langue: 'mg', du: '2026-01-01', au: '2026-02-28' }
  await api.getVaovaoPublications(2, filters, 'fr')
  await api.getVaovaoPublications(1, { q: '', categorie: '', langue: '', du: '', au: '' }, 'mg', true)
  await api.getVaovaoPublication('article-id', 'mg')
  await api.getVaovaoReasons('article-id', 3)
  const first = new URL(calls[0][0], 'https://local.test')
  assert.equal(first.pathname, '/api/vaovao/publications')
  assert.equal(first.searchParams.get('q'), filters.q)
  for (const [key, value] of Object.entries(filters)) assert.equal(first.searchParams.get(key), value)
  assert.equal(first.searchParams.get('page'), '2')
  assert.equal(calls[1][0], '/api/vaovao/archives?page=1&lang=mg')
  assert.equal(calls[2][0], '/api/vaovao/publications/article-id?lang=mg')
  assert.equal(calls[3][0], '/api/vaovao/articles/article-id/motifs?page=3')
})

globalThis.__vaovaoShared = shared
globalThis.__vaovaoPageApi = api
globalThis.__vaovaoResources = { calls: 0, archived: false }
const publicationsPage = await load(compile(await read('./VaovaoPublicationsPage.tsx'), true)
  .replace(/import \{ VaovaoFeatured \} from '[^']+';/, 'const VaovaoFeatured = () => null;')
  .replace(/import \{ isVaovaoManager \} from '[^']+';/, 'const {isVaovaoManager} = globalThis.__vaovaoHelpers;')
  .replace(/import \{ getVaovaoCategories, getVaovaoPublications, getVaovaoStatistics \} from '[^']+';/, 'const { getVaovaoCategories, getVaovaoPublications, getVaovaoStatistics } = globalThis.__vaovaoPageApi;')
  .replace(/import \{ useAuth \} from '[^']+';/, 'const {useAuth} = globalThis.__vaovaoHooks;')
  .replace(/import \{ useLanguage \} from '[^']+';/, 'const {useLanguage} = globalThis.__vaovaoHooks;')
  .replace(/import \{ useVaovaoResource \} from '[^']+';/, `const useVaovaoResource = () => {
    const state = globalThis.__vaovaoResources;
    state.calls++;
    if (state.calls === 3) return { loading:false, error:null, reload:()=>{}, data: state.archived
      ? {totaux:{articles:1,consultations:0,commentaires:0},categories:[]}
      : [{status:'fulfilled',value:{pagination:{total:128}}},{status:'fulfilled',value:null},{status:'fulfilled',value:{pagination:{total:2}}},{status:'fulfilled',value:{pagination:{total:76}}}] };
    return { loading:false, error:null, reload:()=>{}, data: state.calls === 1 ? [{id:'category',libelle:'Vie courante'}]
      : {articles:[{id:'published-id',titre:'Publication approuvée',resume:'Résumé public',statut:state.archived?'ARCHIVE':'PUBLIE',categorie_libelle:'Vie courante',date_publication:'2026-08-31T07:00:00Z'}],pagination:{page:1,limit:20,total:1,total_pages:1}} };
  };`)
  .replace(/import \{ ([^}]+) \} from '[^']+VaovaoShared';/, 'const { $1 } = globalThis.__vaovaoShared;'))

test('publication and archive pages render filters, current category, protected detail links and pagination (simulated resources)', () => {
  for (const archived of [false, true]) {
    globalThis.__vaovaoResources = { calls: 0, archived }
    globalThis.__vaovaoRole = 'MEMBRE'
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null,
      React.createElement(publicationsPage.VaovaoPublicationsPage, { archives: archived })))
    assert.ok(html.includes('Publication approuvée'))
    assert.ok(html.includes('Vie courante'))
    assert.ok(html.includes('href="/vaovao/publications/published-id"'))
    assert.ok(html.includes('type="date"'))
    assert.ok(html.includes('Toutes les langues'))
    assert.ok(html.includes(archived ? 'vaovao-timeline' : 'vaovao-magazine-grid'))
    assert.ok(html.includes('href="/vaovao/archives"'))
    assert.equal(html.includes('/vaovao/admin'), false)
  }
})

test('new publication routes stay authenticated and author reasons replace the unavailable notice', async () => {
  const router = await read('../../routes/AppRouter.tsx')
  assert.match(router, /ProtectedRoute[^]*path="vaovao" element=\{<VaovaoPublicationsPage/)
  assert.match(router, /path="vaovao\/archives" element=\{<VaovaoPublicationsPage archives/)
  assert.match(router, /path="vaovao\/publications\/:id" element=\{<VaovaoDetailPage published/)
  const detail = await read('./VaovaoDetailPage.tsx')
  assert.match(detail, /published \? getVaovaoPublication\(id, language\)/)
  assert.match(detail, /article.id_compte_auteur === user\?\.compte.id[^]*<VaovaoReasons/)
  const own = await read('./VaovaoListPage.tsx')
  assert.match(own, /article.numero_derniere_soumission != null && <VaovaoReasons/)
  assert.equal(detail.includes('authorReasonsUnavailable'), false)
  assert.equal(JSON.stringify(messages).includes('authorReasonsUnavailable'), false)
})

const commentsPolicy = await load(compile(await read('../../components/vaovao/vaovaoCommentsHelpers.ts')))
globalThis.__vaovaoCommentsPolicy = commentsPolicy
globalThis.__vaovaoCommentsResource = { loading: false, error: null, data: { commentaires: [], pagination: { page: 1, limit: 20, total: 0, total_pages: 0 } }, reload: async () => {} }
const commentsUI = await load(compile(await read('../../components/vaovao/VaovaoComments.tsx'), true)
  .replace(/import \{ ApiError \} from '[^']+';/, 'const {ApiError} = globalThis.__vaovaoClient;')
  .replace(/import \{ getVaovaoComments, createVaovaoComment, moderateVaovaoComment \} from '[^']+';/, 'const getVaovaoComments = async () => ({}), createVaovaoComment = async () => ({}), moderateVaovaoComment = async () => ({});')
  .replace(/import \{ useAuth \} from '[^']+';/, 'const {useAuth} = globalThis.__vaovaoHooks;')
  .replace(/import \{ useLanguage \} from '[^']+';/, 'const {useLanguage} = globalThis.__vaovaoHooks;')
  .replace(/import \{ useVaovaoResource \} from '[^']+';/, 'const useVaovaoResource = () => globalThis.__vaovaoCommentsResource;')
  .replace(/import \{ isVaovaoManager, requiresVaovaoReload \} from '[^']+';/, 'const {isVaovaoManager,requiresVaovaoReload} = globalThis.__vaovaoHelpers;')
  .replace(/import \{ normalizeCommentText, validCommentText, VAOVAO_COMMENT_LIMIT \} from '[^']+';/, 'const {normalizeCommentText,validCommentText,VAOVAO_COMMENT_LIMIT} = globalThis.__vaovaoCommentsPolicy;')
  .replace(/import \{ ([^}]+) \} from '[^']+VaovaoShared';/, 'const { $1 } = globalThis.__vaovaoShared;')
  + '\nexport {CommentCard};')

const testComment = { id: 'comment', contenu: '<script>texte non exécuté</script>', etat: 'A_MODERER', revision: 1, auteur_est_moi: true,
  date_publication: '2026-11-07T08:00:00Z', actions: { valider: true, masquer: true } }
function commentResource(commentaires = [], error = null) {
  return { loading: false, error, data: error ? null : { commentaires, pagination: { page: 1, limit: 20, total: commentaires.length, total_pages: 1 } }, reload: async () => {} }
}
function renderComments(role, archived = false) {
  globalThis.__vaovaoRole = role
  return renderToStaticMarkup(React.createElement(commentsUI.VaovaoComments, { id: 'article', archived }))
}
test('comment form validates Unicode limits, blank input and control characters consistently with backend', () => {
  assert.equal(commentsPolicy.validCommentText('😀'.repeat(2000)), true)
  assert.equal(commentsPolicy.validCommentText('😀'.repeat(2001)), false)
  assert.equal(commentsPolicy.validCommentText('  '), false)
  assert.equal(commentsPolicy.validCommentText('bad\u0001text'), false)
  assert.equal(commentsPolicy.validCommentText('\ud800'), false)
  assert.equal(commentsPolicy.normalizeCommentText(' A\r\nB '), 'A\nB')
})

test('comment API contracts separate reader/moderation views and never automatically replay mutations', async () => {
  calls = []
  await api.getVaovaoComments('article', 2)
  await api.getVaovaoComments('article', 3, true, 'MASQUE')
  await api.createVaovaoComment('article', 'Merci', 'request-key')
  await api.moderateVaovaoComment('article', 'comment', 7, 'MASQUER', ' Motif ')
  assert.equal(calls[0][0], '/api/vaovao/articles/article/commentaires?page=2')
  assert.equal(calls[1][0], '/api/vaovao/admin/articles/article/commentaires?page=3&etat=MASQUE')
  assert.deepEqual(calls[2][1].body, { contenu: 'Merci', cle_requete: 'request-key' })
  assert.deepEqual(calls[3][1].body, { revision: 7, action: 'MASQUER', motif: 'Motif' })
  assert.equal(calls[2][1].retryAfterRefresh, false)
  assert.equal(calls[3][1].retryAfterRefresh, false)
})

test('comments render as escaped text and hidden content/actions never reach ordinary readers (simulated data)', () => {
  globalThis.__vaovaoCommentsResource = commentResource([testComment, { ...testComment, id: 'hidden', etat: 'MASQUE', contenu: 'SECRET HIDDEN' }])
  for (const role of ['MEMBRE', 'BUREAU_ZANAKA_AMPIELEZANA']) {
    const html = renderComments(role)
    assert.ok(html.includes('&lt;script&gt;'))
    assert.equal(html.includes('<script>'), false)
    assert.equal(html.includes('SECRET HIDDEN'), false)
    assert.equal(html.includes('Modérer les commentaires'), false)
    assert.equal(html.includes('Marquer comme modéré'), false)
    assert.equal(html.includes('>Masquer<'), false)
  }
  for (const role of ['ADMIN', 'PASTEUR']) assert.ok(renderComments(role).includes('Modérer les commentaires'))
})

test('moderation cards offer only allowed actions and preserve hidden text for managers (simulated data)', () => {
  const html = renderToStaticMarkup(React.createElement(commentsUI.CommentCard, { comment: testComment, manager: true, disabled: false, onModerate: async () => true }))
  assert.ok(html.includes('Marquer comme modéré')); assert.ok(html.includes('>Masquer<'))
  const hidden = renderToStaticMarkup(React.createElement(commentsUI.CommentCard, { comment: { ...testComment, etat: 'MASQUE', actions: { valider: false, masquer: false } }, manager: true, disabled: false, onModerate: async () => true }))
  assert.ok(hidden.includes('Masqué aux lecteurs')); assert.ok(hidden.includes('&lt;script&gt;'))
  assert.equal(hidden.includes('>Masquer<'), false)
})

test('archive renders existing comments without a publication form; schema absence shows 503 instead of false emptiness', () => {
  globalThis.__vaovaoCommentsResource = commentResource([testComment])
  const archive = renderComments('MEMBRE', true)
  assert.ok(archive.includes('&lt;script&gt;')); assert.ok(archive.includes('aucun nouvel envoi'))
  assert.equal(archive.includes('Publier le commentaire'), false)
  globalThis.__vaovaoCommentsResource = commentResource([], new client.ApiError(503, { code: 'VAOVAO_COMMENTS_UNAVAILABLE', success: false }))
  const unavailable = renderComments('MEMBRE')
  assert.ok(unavailable.includes('Les commentaires sont temporairement indisponibles'))
  assert.equal(unavailable.includes('Aucun commentaire à afficher'), false)
  assert.match(unavailable, /<button[^>]*type="submit"[^>]*disabled/)
})

test('comment error messages, revision handling and publication-only mounting preserve safety', async () => {
  const error = (status, code) => new client.ApiError(status, { code, success: false })
  assert.equal(helpers.vaovaoErrorText(error(409, 'VAOVAO_COMMENT_REVISION_CONFLICT'), translator), messages.vaovaoFr.comments.conflict)
  assert.equal(helpers.vaovaoErrorText(error(503, 'VAOVAO_COMMENTS_UNAVAILABLE'), translator), messages.vaovaoFr.comments.unavailable)
  const source = await read('../../components/vaovao/VaovaoComments.tsx')
  assert.match(source, /requestKey.current \?\?= crypto.randomUUID/)
  assert.match(source, /if \(requiresVaovaoReload\(failure\)\) setUncertain\(true\)/)
  assert.match(source, /disabled=\{busy \|\| uncertain\}/)
  assert.match(source, /if \(!manager\) return false/)
  const detail = await read('./VaovaoDetailPage.tsx')
  assert.match(detail, /article.source === 'SOUMISSION' && \['PUBLIE', 'ARCHIVE'\].includes\(article.statut\) && <VaovaoComments/)
})

const engagementHelpers = await load(compile(await read('../../components/vaovao/vaovaoEngagementHelpers.ts')))
globalThis.__vaovaoEngagementHelpers = engagementHelpers
globalThis.__vaovaoEngagementResource = { loading: false, error: null, data: null, reload: async () => {} }
function engagementImports(source) {
  return source
    .replace(/import \{ useAuth \} from '[^']+';/, 'const {useAuth} = globalThis.__vaovaoHooks;')
    .replace(/import \{ useLanguage \} from '[^']+';/, 'const {useLanguage} = globalThis.__vaovaoHooks;')
    .replace(/import \{ useVaovaoResource \} from '[^']+';/, 'const useVaovaoResource = () => globalThis.__vaovaoEngagementResource;')
    .replace(/import \{ isVaovaoManager, requiresVaovaoReload \} from '[^']+';/, 'const {isVaovaoManager,requiresVaovaoReload} = globalThis.__vaovaoHelpers;')
}
const featureUI = await load(engagementImports(compile(await read('../../components/vaovao/VaovaoFeature.tsx'), true))
  .replace(/import \{ getVaovaoFeature, changeVaovaoFeature, getVaovaoFeatured \} from '[^']+';/, 'const getVaovaoFeature = async () => ({}), changeVaovaoFeature = async () => ({}), getVaovaoFeatured = async () => ({});')
  .replace(/import \{ toVaovaoMadagascarInstant, validVaovaoFeatureRange, vaovaoFeatureDateInput \} from '[^']+';/, 'const {toVaovaoMadagascarInstant,validVaovaoFeatureRange,vaovaoFeatureDateInput} = globalThis.__vaovaoEngagementHelpers;')
  .replace(/import \{ ([^}]+) \} from '[^']+VaovaoShared';/, 'const { $1 } = globalThis.__vaovaoShared;'))
const notificationsUI = await load(engagementImports(compile(await read('./VaovaoNotificationsPage.tsx'), true))
  .replace(/import \{ getVaovaoNotifications, readVaovaoNotification \} from '[^']+';/, 'const getVaovaoNotifications = async () => ({}), readVaovaoNotification = async () => ({});')
  .replace(/import \{ vaovaoNotificationLink \} from '[^']+';/, 'const {vaovaoNotificationLink} = globalThis.__vaovaoEngagementHelpers;')
  .replace(/import \{ VaovaoDate, VaovaoFeedback, VaovaoLoadState, VaovaoPager, VaovaoShell \} from '[^']+';/, 'const {VaovaoDate,VaovaoFeedback,VaovaoLoadState,VaovaoPager,VaovaoShell} = globalThis.__vaovaoShared;'))

test('feature scheduling always interprets the form in Madagascar time, with strict calendar/range validation', () => {
  assert.equal(engagementHelpers.toVaovaoMadagascarInstant('2028-02-29T10:30'), '2028-02-29T07:30:00.000Z')
  assert.equal(engagementHelpers.vaovaoFeatureDateInput('2028-02-29T07:30:00Z'), '2028-02-29T10:30')
  for (const value of ['2027-02-29T10:30', '2028-02-29T24:30', '2028-13-01T10:30', '2028-02-29']) assert.equal(engagementHelpers.toVaovaoMadagascarInstant(value), null)
  assert.equal(engagementHelpers.validVaovaoFeatureRange('2090-01-01T10:00', '2090-01-02T10:00', Date.parse('2089-01-01')), true)
  assert.equal(engagementHelpers.validVaovaoFeatureRange('2090-01-01T10:00', '2090-01-01T10:00', Date.parse('2089-01-01')), false)
  assert.equal(engagementHelpers.validVaovaoFeatureRange('2090-01-01T10:00', '2090-01-02T10:00', Date.parse('2091-01-01')), false)
})

test('feature and notification clients use the prepared routes; PIN requests never replay or store proof', async () => {
  calls = []
  await api.getVaovaoFeatured('mg', 2)
  await api.getVaovaoFeature('article')
  await api.changeVaovaoFeature('article', 3, 0, '012345', { date_debut: '2090-01-01T00:00:00Z', date_fin: '2090-01-02T00:00:00Z' })
  await api.changeVaovaoFeature('article', 3, 2, '012345')
  await api.getVaovaoNotifications(2, true)
  await api.readVaovaoNotification('notification', 5)
  assert.equal(calls[0][0], '/api/vaovao/mise-en-avant?lang=mg&page=2')
  assert.equal(calls[1][0], '/api/vaovao/admin/articles/article/mise-en-avant')
  assert.equal(calls[2][1].method, 'PUT'); assert.equal(calls[2][1].body.revision_mise_en_avant, 0)
  assert.equal(calls[3][0], '/api/vaovao/admin/articles/article/mise-en-avant/arret')
  assert.equal(calls[2][1].retryAfterRefresh, false); assert.equal(calls[3][1].retryAfterRefresh, false)
  assert.equal(calls[4][0], '/api/vaovao/notifications?page=2&non_lues=1')
  assert.deepEqual(calls[5][1].body, { revision: 5 })
})

test('only ADMIN and PASTEUR render period/PIN controls (simulated available metadata)', () => {
  globalThis.__vaovaoEngagementResource = { loading: false, error: null, reload: async () => {}, data: { id_article: 'article', revision_article: 3, periode: null } }
  for (const role of ['MEMBRE', 'BUREAU_ZANAKA_AMPIELEZANA', 'ADMIN', 'PASTEUR']) {
    globalThis.__vaovaoRole = role
    const html = renderToStaticMarkup(React.createElement(featureUI.VaovaoFeatureManager, { id: 'article' }))
    assert.equal(html.includes('type="password"'), ['ADMIN', 'PASTEUR'].includes(role))
    if (['ADMIN', 'PASTEUR'].includes(role)) { assert.ok(html.includes('type="datetime-local"')); assert.ok(html.includes('UTC+03:00')) }
  }
})

test('schema-unavailable feature/notification screens show honest errors instead of empty success or PIN form', () => {
  globalThis.__vaovaoRole = 'ADMIN'
  globalThis.__vaovaoEngagementResource = { loading: false, data: null, reload: async () => {}, error: new client.ApiError(503, { success: false, code: 'VAOVAO_FEATURE_UNAVAILABLE' }) }
  const manager = renderToStaticMarkup(React.createElement(featureUI.VaovaoFeatureManager, { id: 'article' }))
  assert.ok(manager.includes('La mise en avant est temporairement indisponible'))
  assert.equal(manager.includes('type="password"'), false)
  const featured = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(featureUI.VaovaoFeatured)))
  assert.equal(featured.includes('Aucune actualité à la une actuellement'), false)
  globalThis.__vaovaoEngagementResource.error = new client.ApiError(503, { success: false, code: 'VAOVAO_NOTIFICATIONS_UNAVAILABLE' })
  const notifications = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(notificationsUI.VaovaoNotificationsPage)))
  assert.ok(notifications.includes('Les notifications internes sont temporairement indisponibles'))
  assert.equal(notifications.includes('Aucune notification à afficher'), false)
})

const notificationItem = { id: 'notification', id_article: '20000000-0000-4000-8000-000000000001', type: 'REFUS', numero_soumission: 1, date_creation: '2026-11-07T08:00:00Z', date_lecture: null, revision: 1 }
test('notification links are derived locally from permitted type/role/UUID, never from arbitrary URLs', () => {
  assert.equal(engagementHelpers.vaovaoNotificationLink(notificationItem, false), `/vaovao/${notificationItem.id_article}`)
  assert.equal(engagementHelpers.vaovaoNotificationLink({ ...notificationItem, type: 'SOUMISSION' }, false), null)
  assert.ok(engagementHelpers.vaovaoNotificationLink({ ...notificationItem, type: 'SOUMISSION' }, true).startsWith('/vaovao/admin/'))
  assert.equal(engagementHelpers.vaovaoNotificationLink({ ...notificationItem, id_article: 'https://evil.invalid' }, true), null)
  assert.equal(engagementHelpers.vaovaoNotificationLink({ ...notificationItem, type: 'UNKNOWN' }, true), null)
})
test('notification screen renders generic internal events and hides private payload fields (simulated data)', () => {
  globalThis.__vaovaoRole = 'MEMBRE'
  globalThis.__vaovaoEngagementResource = { loading: false, error: null, reload: async () => {}, data: {
    notifications: [{ ...notificationItem, motif: 'PRIVATE_REASON', titre: 'PRIVATE_TITLE', lien: 'https://evil.invalid' }, { ...notificationItem, id: 'admin-only', type: 'SOUMISSION' }],
    pagination: { page: 1, limit: 20, total: 1, total_pages: 1 },
  } }
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(notificationsUI.VaovaoNotificationsPage)))
  assert.ok(html.includes('Votre article a été refusé')); assert.ok(html.includes('Marquer comme lue'))
  assert.equal(html.includes('PRIVATE_'), false); assert.equal(html.includes('evil.invalid'), false)
  assert.equal(html.includes('Une soumission attend votre traitement'), false)
})

test('new screens preserve PIN cleanup, concurrency safeguards, publication-only mounting and authenticated routing', async () => {
  const feature = await read('../../components/vaovao/VaovaoFeature.tsx')
  assert.match(feature, /finally \{ setPin\(''\)/)
  assert.match(feature, /value.periode\?\.revision \?\? 0/)
  assert.equal(/localStorage|sessionStorage/.test(feature), false)
  const router = await read('../../routes/AppRouter.tsx')
  assert.match(router, /ProtectedRoute[^]*path="vaovao\/notifications" element=\{<VaovaoNotificationsPage/)
  const detail = await read('./VaovaoDetailPage.tsx')
  assert.match(detail, /manager && article.source === 'SOUMISSION' && article.statut === 'PUBLIE' && <VaovaoFeatureManager/)
  const publications = await read('./VaovaoPublicationsPage.tsx')
  assert.match(publications, /!archives && <><VaovaoFeatured/)
  const failure = new client.ApiError(409, { code: 'VAOVAO_FEATURE_CONFLICT', success: false })
  assert.equal(helpers.vaovaoErrorText(failure, translator), messages.vaovaoFr.engagementConflict)
})

const statistics = await load(compile(await read('../../components/vaovao/vaovaoStatisticsExport.ts')))
const statsFilter = { du: '2026-11-01', au: '2026-11-30', categorie: 'category' }
const statsArticle = { id: 'article', titre: '=1+1, "Fête" <script>alert(1)</script>', statut: 'ARCHIVE',
  date_publication: '2026-11-11', id_categorie: 'category', categorie_libelle: 'Fiombonana', consultations: null, commentaires: 2 }
const statsData = {
  totaux: { articles: 1, consultations: null, commentaires: 2 },
  categories: [{ id_categorie: 'category', libelle: 'Fiombonana', articles: 1, consultations: null, commentaires: 2 }],
  periodes: [{ mois: '2026-11', articles: 1, consultations: null, commentaires: 2 }],
  articles: [statsArticle], disponibilite: { consultations: false, commentaires: true },
}
const statsReport = statistics.statisticsReport(statsData, statsFilter, 'Fiombonana', translator)

test('CSV carries applied filters, aggregate sections and every row while guarding formula cells', () => {
  const csv = statistics.statisticsCsv(statsReport)
  assert.equal(csv.charCodeAt(0), 0xFEFF)
  assert.ok(csv.includes('"01/11/2026 – 30/11/2026"'))
  assert.ok(csv.includes('"Par catégorie","Fiombonana"'))
  assert.ok(csv.includes('"Par mois de publication","2026-11"'))
  assert.ok(csv.includes(`"'=1+1, ""Fête""`))
  assert.ok(csv.includes('"Indisponible","2"'))
})

test('PDF paginates full results with valid byte offsets and Unicode extraction text', () => {
  const bytes = statistics.statisticsPdf({ ...statsReport, rows: Array(130).fill(statsReport.rows.at(-1)) })
  const document = Buffer.from(bytes).toString('ascii')
  assert.match(document, /^%PDF-1.4/)
  assert.ok(Number(document.match(/\/Count (\d+)/)[1]) > 1)
  const offset = Number(document.match(/startxref\n(\d+)/)[1])
  assert.equal(document.slice(offset, offset + 4), 'xref')
  const refs = [...document.matchAll(/^(\d{10}) 00000 n /gm)]
  refs.forEach((ref, index) => assert.ok(document.slice(Number(ref[1])).startsWith((index + 1) + ' 0 obj')))
  assert.match(document, /\/ActualText <FEFF/)
  assert.doesNotMatch(document, /alert\(1\)/)
})

test('print isolates and escapes the entire report and invokes the print window', async () => {
  const markup = statistics.statisticsPrintDocument(statsReport, 'fr')
  assert.ok(markup.includes('01/11/2026 – 30/11/2026'))
  assert.ok(markup.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.doesNotMatch(markup, /<script>/)
  const previous = globalThis.document
  const events = []
  let loadFrame, afterPrint
  const frame = {
    style: {},
    addEventListener(name, callback) { assert.equal(name, 'load'); loadFrame = callback },
    remove() { events.push('remove') },
    contentWindow: {
      addEventListener(name, callback) { assert.equal(name, 'afterprint'); afterPrint = callback },
      focus() { events.push('focus') },
      print() { events.push('print'); afterPrint() },
    },
  }
  globalThis.document = {
    getElementById: () => null, createElement: name => { assert.equal(name, 'iframe'); return frame },
    body: { append(node) { assert.equal(node.srcdoc, markup); loadFrame() } },
  }
  try {
    await statistics.printStatistics(statsReport, 'fr')
    assert.deepEqual(events, ['focus', 'print', 'remove'])
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})

test('statistics API sends applied filters and tracking is confined to the ordinary public reader', async () => {
  calls = []
  await api.getVaovaoStatistics(statsFilter, 'mg')
  await api.recordVaovaoConsultation('article')
  assert.equal(calls[0][0], '/api/vaovao/statistiques?lang=mg&du=2026-11-01&au=2026-11-30&categorie=category')
  assert.deepEqual(calls[1], ['/api/vaovao/publications/article/consultations', { method: 'POST', expectedStatus: 204 }])
  const detail = await read('./VaovaoDetailPage.tsx')
  assert.match(detail, /const viewedId = !administrative/)
  assert.match(detail, /article.numero_soumission === article.numero_derniere_soumission/)
})

test('statistics screen distinguishes unavailable counters and renders the filtered report controls', async () => {
  globalThis.__vaovaoStatsExport = statistics
  globalThis.__vaovaoStatsData = statsData
  const page = await load(compile(await read('./VaovaoStatisticsPage.tsx'), true)
    .replace(/import \{ getVaovaoCategories, getVaovaoStatistics \} from '[^']+';/,
      'const getVaovaoCategories = () => [], getVaovaoStatistics = () => globalThis.__vaovaoStatsData;')
    .replace(/import \{ ([^}]+) \} from '[^']+VaovaoShared';/, 'const { $1 } = globalThis.__vaovaoShared;')
    .replace(/import \{ ([^}]+) \} from '[^']+vaovaoStatisticsExport';/, 'const { $1 } = globalThis.__vaovaoStatsExport;')
    .replace(/import \{ useAuth \} from '[^']+';/, 'const {useAuth} = globalThis.__vaovaoHooks;')
    .replace(/import \{ useLanguage \} from '[^']+';/, 'const {useLanguage} = globalThis.__vaovaoHooks;')
    .replace(/import \{ useVaovaoResource \} from '[^']+';/, 'const useVaovaoResource = loader => ({data:loader(),loading:false,error:null,reload:()=>{}});'))
  const markup = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(page.VaovaoStatisticsPage)))
  assert.ok(markup.includes('Le compteur de consultations est indisponible.'))
  assert.ok(markup.includes('Exporter CSV'))
  assert.ok(markup.includes('Exporter PDF'))
  assert.ok(markup.includes('Imprimer'))
  assert.ok(markup.includes('Fiombonana'))
  assert.ok(markup.includes('vaovao-stat-track'))
})


// Exercise the real thumbnail store without mounting or contacting any service.
function thumbnailFixture(media = [{ id: 'image-1', type_media: 'IMAGE', texte_alternatif: 'Fixture' }]) {
  const calls = [], created = [], revoked = []
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL
  URL.createObjectURL = () => { const url = 'blob:thumbnail-' + created.length; created.push(url); return url }
  URL.revokeObjectURL = url => revoked.push(url)
  const fixture = {
    async detail(id) { calls.push(['detail', id]); return { id, source: 'SOUMISSION', statut: 'PUBLIE', numero_soumission: 1, medias: media } },
    async download(...args) { calls.push(['media', ...args]); return new Blob(['synthetic']) },
  }
  globalThis.__thumbnailFixture = fixture
  return { fixture, calls, created, revoked, restore() { URL.createObjectURL = create; URL.revokeObjectURL = revoke } }
}
const thumbnailTick = () => new Promise(resolve => setImmediate(resolve))
test('publication thumbnails share one private request and select the first snapshot image after PDFs', async () => {
  const f = thumbnailFixture([{ id: 'pdf', type_media: 'PDF' }, { id: 'first', type_media: 'IMAGE' }, { id: 'second', type_media: 'IMAGE' }])
  const session = {}
  const one = shared.createThumbnailStore(session, 'account/MEMBRE', 'article', 1, 'fr', true)
  const two = shared.createThumbnailStore(session, 'account/MEMBRE', 'article', 1, 'fr', true)
  const off = [one.subscribe(() => {}), two.subscribe(() => {})]
  try {
    await thumbnailTick()
    assert.deepEqual(f.calls, [['detail', 'article'], ['media', 'article', 'first', 1]])
    assert.equal(one.getSnapshot().state, 'image')
    assert.equal(two.getSnapshot().url, one.getSnapshot().url)
    off[0](); await thumbnailTick(); assert.equal(f.revoked.length, 0)
    off[1](); await thumbnailTick(); assert.deepEqual(f.revoked, f.created)
  } finally { f.restore() }
})
test('no image, PDF-only and stale submission never download a media', async () => {
  for (const [media, number, expected] of [[[], 1, 'none'], [[{ id: 'pdf', type_media: 'PDF' }], 1, 'pdf'], [[{ id: 'image', type_media: 'IMAGE' }], 2, 'error']]) {
    const f = thumbnailFixture(media)
    const store = shared.createThumbnailStore({}, 'account', 'article', number, 'fr', true)
    const off = store.subscribe(() => {})
    try { await thumbnailTick(); assert.equal(store.getSnapshot().state, expected); assert.equal(f.calls.length, 1) }
    finally { off(); await thumbnailTick(); f.restore() }
  }
})
test('fetch and image decoding failures are explicit and release their object URL', async () => {
  for (const mode of ['detail', 'media', 'decode']) {
    const f = thumbnailFixture()
    if (mode === 'detail') f.fixture.detail = async () => { throw Error('simulated') }
    if (mode === 'media') f.fixture.download = async () => { throw Error('simulated') }
    const store = shared.createThumbnailStore({}, 'account', 'article', 1, 'fr', true), off = store.subscribe(() => {})
    try {
      await thumbnailTick()
      if (mode === 'decode') store.failDecode()
      assert.equal(store.getSnapshot().state, 'error')
    } finally { off(); await thumbnailTick(); assert.deepEqual(f.revoked, f.created); f.restore() }
  }
})
test('session replacement ignores obsolete results and never reuses another account image', async () => {
  const f = thumbnailFixture()
  let finish
  f.fixture.detail = id => id === 'old' ? new Promise(resolve => { finish = resolve }) : Promise.resolve({ id, source: 'SOUMISSION', statut: 'PUBLIE', numero_soumission: 1, medias: [{ id: 'new-media', type_media: 'IMAGE' }] })
  const old = shared.createThumbnailStore({}, 'old/ADMIN', 'old', 1, 'fr', true), offOld = old.subscribe(() => {})
  await thumbnailTick()
  const fresh = shared.createThumbnailStore({}, 'new/MEMBRE', 'new', 1, 'fr', true), offFresh = fresh.subscribe(() => {})
  try {
    finish({ id: 'old', source: 'SOUMISSION', statut: 'PUBLIE', numero_soumission: 1, medias: [{ id: 'old-media', type_media: 'IMAGE' }] })
    await thumbnailTick()
    assert.equal(old.getSnapshot().state, 'loading')
    assert.equal(fresh.getSnapshot().state, 'image')
    assert.deepEqual(f.calls, [['media', 'new', 'new-media', 1]])
  } finally { offOld(); offFresh(); await thumbnailTick(); f.restore() }
})
test('offscreen or signed-out stores do not fetch; the queue and retained entries are bounded', async () => {
  const f = thumbnailFixture(), session = {}
  const disabled = shared.createThumbnailStore(session, 'account', 'offscreen', 1, 'fr', false)
  const anonymous = shared.createThumbnailStore(null, '', 'anonymous', 1, 'fr', true)
  const cleanups = [disabled.subscribe(() => {}), anonymous.subscribe(() => {})]
  const stores = Array.from({ length: 65 }, (_, i) => shared.createThumbnailStore(session, 'account', 'article-' + i, 1, 'fr', true))
  stores.forEach(store => cleanups.push(store.subscribe(() => {})))
  try { assert.equal(stores[64].getSnapshot().state, 'error') }
  finally { cleanups.forEach(off => off()); await thumbnailTick(); assert.equal(f.calls.length, 0); f.restore() }
})
for (const size of [20, 50]) test('request budget for ' + size + ' visible unique image articles, including duplicate feature', async () => {
  const f = thumbnailFixture(), session = {}
  let active = 0, peak = 0
  const delay = async work => {
    active++; peak = Math.max(peak, active)
    await new Promise(resolve => setTimeout(resolve, 1))
    try { return work() } finally { active-- }
  }
  f.fixture.detail = async id => delay(() => { f.calls.push(['detail', id]); return { id, source: 'SOUMISSION', statut: 'PUBLIE', numero_soumission: 1, medias: [{ id: 'media-' + id, type_media: 'IMAGE' }] } })
  f.fixture.download = async (...args) => delay(() => { f.calls.push(['media', ...args]); return new Blob(['synthetic']) })
  const stores = Array.from({ length: size }, (_, i) => shared.createThumbnailStore(session, 'account', 'article-' + i, 1, 'fr', true))
  stores.push(shared.createThumbnailStore(session, 'account', 'article-0', 1, 'fr', true))
  const off = stores.map(store => store.subscribe(() => {}))
  try {
    for (let i = 0; i < 1000 && stores.some(store => store.getSnapshot().state === 'loading'); i++) await new Promise(resolve => setTimeout(resolve, 2))
    assert(stores.every(store => store.getSnapshot().state === 'image'))
    assert.equal(f.calls.filter(call => call[0] === 'detail').length, size)
    assert.equal(f.calls.filter(call => call[0] === 'media').length, size)
    assert(peak <= 4)
    console.log('THUMBNAIL_BUDGET ' + JSON.stringify({ articles: size, detail: size, binary: size, total: f.calls.length, peak }))
  } finally { off.forEach(unsubscribe => unsubscribe()); await thumbnailTick(); assert.deepEqual(f.revoked, f.created); f.restore() }
})

test('same account role replacement revokes the previous URL and logout releases the new one', async () => {
  const f = thumbnailFixture(), session = {}
  const member = shared.createThumbnailStore(session, 'account/MEMBRE', 'article', 1, 'fr', true)
  const offMember = member.subscribe(() => {})
  await thumbnailTick()
  const first = member.getSnapshot().url
  const admin = shared.createThumbnailStore(session, 'account/ADMIN', 'article', 1, 'fr', true)
  const offAdmin = admin.subscribe(() => {})
  try {
    await thumbnailTick()
    assert.equal(member.getSnapshot().state, 'loading')
    assert.equal(admin.getSnapshot().state, 'image')
    assert.notEqual(admin.getSnapshot().url, first)
    assert(f.revoked.includes(first))
  } finally { offMember(); offAdmin(); await thumbnailTick(); assert.deepEqual(f.revoked, f.created); f.restore() }
})
test('page or filter disposal ignores an old detail result before any media fetch', async () => {
  const f = thumbnailFixture(), session = {}
  let finish
  f.fixture.detail = id => id === 'old-page' ? new Promise(resolve => { finish = resolve }) : Promise.resolve({ id, source: 'SOUMISSION', statut: 'PUBLIE', numero_soumission: 1, medias: [] })
  const old = shared.createThumbnailStore(session, 'account', 'old-page', 1, 'fr', true), offOld = old.subscribe(() => {})
  await thumbnailTick(); offOld(); await thumbnailTick()
  const next = shared.createThumbnailStore(session, 'account', 'next-page', 1, 'fr', true), offNext = next.subscribe(() => {})
  try {
    finish({ id: 'old-page', source: 'SOUMISSION', statut: 'PUBLIE', numero_soumission: 1, medias: [{ id: 'obsolete-media', type_media: 'IMAGE' }] })
    await thumbnailTick()
    assert.equal(next.getSnapshot().state, 'none')
    assert.equal(old.getSnapshot().state, 'loading')
    assert.equal(f.calls.length, 0)
  } finally { offNext(); await thumbnailTick(); f.restore() }
})

test('a binary response arriving after unsubscribe cannot create a blob URL', async () => {
  const f = thumbnailFixture()
  let finish
  f.fixture.download = () => new Promise(resolve => { finish = resolve })
  const store = shared.createThumbnailStore({}, 'account', 'article', 1, 'fr', true)
  const off = store.subscribe(() => {})
  await thumbnailTick(); off(); await thumbnailTick()
  try {
    finish(new Blob(['obsolete']))
    await thumbnailTick()
    assert.equal(f.created.length, 0)
    assert.equal(store.getSnapshot().state, 'loading')
  } finally { f.restore() }
})

test('simple text conversion preserves paragraphs and refuses rich legacy blocks', async () => {
 const helper = await load(compile(await read('../../components/vaovao/vaovaoSimpleEditor.ts')))
 const text = ['Premier paragraphe','Deuxième paragraphe'].join(String.fromCharCode(10,10))
 const value = helper.simpleFields(text)
 assert.equal(value.contenu.blocs.length,2)
 assert.equal(helper.simpleText(value.contenu),text)
 assert.equal(helper.simpleText(helper.simpleFields(text + String.fromCharCode(10,10)).contenu),text + String.fromCharCode(10,10))
 assert.equal(helper.simpleFields('x'.repeat(2000)).resume.length,1000)
 assert.equal(helper.simpleText({version:1,blocs:[{type:'citation',fragments:[{texte:'Ancien'}]}]}),null)
})

test('author draft and administrative snapshot thumbnails use their own authorized APIs', async () => {
 for (const context of ['article','submission']) {
  const f=thumbnailFixture()
  f.fixture.detail=async()=>{throw Error('publication API must not be used')}
  const detail=async id=>({id,source:context==='article'?'COPIE_TRAVAIL':'SOUMISSION',statut:context==='article'?'BROUILLON':'EN_ATTENTE',revision:5,numero_soumission:context==='article'?null:2,medias:[{id:'private-media',type_media:'IMAGE'}]})
  f.fixture.article=detail;f.fixture.submission=detail
  const store=shared.createThumbnailStore({},'account/'+context,'article',context==='article'?0:2,'fr',true,context,5),off=store.subscribe(()=>{})
  try {await thumbnailTick();assert.equal(store.getSnapshot().state,'image');assert.deepEqual(f.calls,[['media','article','private-media',context==='article'?null:2]])}
  finally {off();await thumbnailTick();f.restore()}
 }
})

test('media conditions stay visible before saving, translated, and count only unsaved queue entries', async () => {
 for(const language of ['fr','mg']) {
  globalThis.__mediaConditionsLanguage=()=>({t:key=>key.split('.').slice(1).reduce((v,k)=>v[k],language==='fr'?messages.vaovaoFr:messages.vaovaoMg)})
  globalThis.__mediaCard=await load(compile(await read('../../components/vaovao/VaovaoMediaCard.tsx'),true).replace(/import[^;]*useLanguage[^;]*;/,'const useLanguage=()=>globalThis.__mediaConditionsLanguage();').replace(/import[^;]*mediaSize[^;]*;/,'const mediaSize=value=>String(value);'))
  const panel=await load(compile(await read('../../components/vaovao/VaovaoPendingMedia.tsx'),true).replace(/import[^;]*VaovaoMediaCard[^;]*;/,'const {VaovaoMediaCard}=globalThis.__mediaCard;').replace(/import[^;]*useLanguage[^;]*;/,'const useLanguage=()=>globalThis.__mediaConditionsLanguage();').replace(/import[^;]*mediaSize[^;]*;/,'const mediaSize=value=>String(value);'))
  const render=(files,savedCount)=>renderToStaticMarkup(React.createElement(panel.VaovaoPendingMedia,{files,savedCount,disabled:false,select:()=>{},remove:()=>{}}))
  const html=render([],0)
  assert(html.includes(language==='fr'?'Conditions d’ajout':'Fepetra fampidirana'))
  for(const value of ['JPG','JPEG','PNG','WebP','PDF','5 000 000','10 000 000','0 / 10'])assert(html.includes(value))
  const file={name:'test.pdf',size:12,type:'application/pdf'}
  assert(render([{key:'a',file,state:'done'},{key:'b',file,state:'error'}],2).includes('3 / 10'))
 }
})

test('media cards keep Unicode names intact, format sizes and expose contextual menus', async () => {
  globalThis.__mediaConditionsLanguage=()=>({t:translator})
  const card=await load(compile(await read('../../components/vaovao/VaovaoMediaCard.tsx'),true).replace(/import[^;]*useLanguage[^;]*;/,'const useLanguage=()=>globalThis.__mediaConditionsLanguage();').replace(/import[^;]*mediaSize[^;]*;/,'const mediaSize=value=>String(value);'))
  const helper=await load(compile(await read('../../components/vaovao/vaovaoMediaPresentation.ts')))
  assert.equal(helper.mediaSize(5000000),'5.0 Mo')
  assert.equal(helper.mediaSize(1234),'2 Ko')
  for (const name of ['récupération.png','fiaraha-miasa–fianakaviana.png','rÃ©cupÃ©ration.png']) {
    const html=renderToStaticMarkup(React.createElement(card.VaovaoMediaCard,{name,size:1234,cover:true,image:React.createElement('img',{alt:''}),actions:React.createElement('button',null,'Action')}))
    assert(html.includes(name))
    assert(html.includes('Couverture'))
    assert(html.includes('<dialog'))
    assert(html.includes('<details'))
  }
})

test('management visibility requires a confirmed account and owner ID or authorized role', () => {
 for (const role of ['MEMBRE','BUREAU','ADMIN','PASTEUR']) {
  for (const owner of [false,true]) {
   assert.equal(helpers.canManageVaovaoArticle({id:'viewer',role},owner?'viewer':'another-author'),owner||['ADMIN','PASTEUR'].includes(role),`${role}/${owner}`)
  }
 }
 for (const account of [null,undefined,{role:'ADMIN'},{id:'',role:'ADMIN'},{id:'   ',role:'PASTEUR'}]) assert.equal(helpers.canManageVaovaoArticle(account,'author'),false)
 assert.equal(helpers.canManageVaovaoArticle({id:'viewer',role:'MEMBRE'},undefined),false)
 assert.equal(helpers.canManageVaovaoArticle({id:'viewer',role:'BUREAU'},null),false)
 assert.equal(helpers.canManageVaovaoArticle({id:'viewer',role:'MEMBRE',nom:'Same name'},'another-author'),false)
 assert.equal(helpers.canManageVaovaoArticle({id:'viewer',role:'ADMIN'},null),true)
})

test('author bylines show only creator names, safely preserve Unicode and fall back in FR/MG', () => {
 const previous=globalThis.__vaovaoHooks.useLanguage
 try {
  for(const lang of ['fr','mg']) {
   globalThis.__vaovaoHooks.useLanguage=()=>({t:key=>key.split('.').slice(1).reduce((v,k)=>v[k],lang==='fr'?messages.vaovaoFr:messages.vaovaoMg)})
   const render=auteur=>renderToStaticMarkup(React.createElement(globalThis.__vaovaoAuthor.VaovaoAuthor,{auteur}))
   for(const nom of ['Rasolo','Récupération', 'Anarana'.repeat(20)]) {
    const html=render({nom,prenom:'Zoé',email:'private@example.test',id:'private-uuid',telephone:'secret-phone'})
    assert(html.includes(nom));assert(html.includes('Zoé'));assert(!html.includes('private@'));assert(!html.includes('private-uuid'));assert(!html.includes('secret-phone'));assert(!html.includes('<a '))
   }
   const fallback=lang==='fr'?messages.vaovaoFr.reading.authorUnavailable:messages.vaovaoMg.reading.authorUnavailable
   for(const absent of [null,undefined,{nom:null,prenom:null}])assert(render(absent).includes(fallback))
   assert(render({nom:'<script>',prenom:'Test'}).includes('&lt;script&gt;'))
  }
 } finally {globalThis.__vaovaoHooks.useLanguage=previous}
})

test('compact gallery caps thumbnails and retains document actions in FR and MG', async () => {
  globalThis.__vaovaoReaderPool = await load(compile(await read('../../components/vaovao/vaovaoPublicationMedia.ts')))
  const reader = await load(compile(await read('../../components/vaovao/VaovaoPublicationReading.tsx'), true)
    .replace(/import \{ downloadVaovaoMedia \} from '[^']+';/, 'const downloadVaovaoMedia = () => { throw Error("Unexpected SSR download"); };')
    .replace(/import \{ useAuth \} from '[^']+';/, 'const {useAuth} = globalThis.__vaovaoHooks;')
    .replace(/import \{ useLanguage \} from '[^']+';/, 'const useLanguage = () => ({t: globalThis.__vaovaoReaderTranslate});')
    .replace(/import \{ VaovaoArticleContent, VaovaoDate \} from '[^']+';/, 'const {VaovaoArticleContent, VaovaoDate} = globalThis.__vaovaoShared;')
    .replace(/import \{ mediaSize \} from '[^']+';/, 'const mediaSize = String;')
    .replace(/import \{ createPublicationMediaPool, hasGeneratedSummary \} from '[^']+';/, 'const {createPublicationMediaPool, hasGeneratedSummary} = globalThis.__vaovaoReaderPool;'))
  for (const dict of [messages.vaovaoFr, messages.vaovaoMg]) {
    globalThis.__vaovaoReaderTranslate = key => key.split('.').slice(1).reduce((value, segment) => value[segment], dict)
    for (const count of [0, 1, 5, 6, 10]) {
      const images = Array.from({ length: count }, (_, index) => ({ id: 'img-' + index, type_media: 'IMAGE' }))
      const article = { id: 'article', titre: 'Vaovao', medias: [...images, { id: 'pdf', type_media: 'PDF', nom_fichier: 'guide.pdf' }] }
      const html = renderToStaticMarkup(React.createElement(reader.VaovaoPublicationReading, {article}))
      assert.equal(html.includes('vaovao-carousel-stage'), count > 0)
      assert.equal(html.includes('vaovao-carousel-thumbnails'), count > 1)
      assert.equal((html.match(/aria-label="[^"]+" aria-current="true"/g) ?? []).length, count > 1 ? 1 : 0)
      assert.equal(html.includes('>+' + (count - 4) + '</button>'), count > 5)
      if (count > 0) assert.ok(html.includes('1 / ' + count))
      assert.ok(html.includes('guide.pdf'))
    }
  }
})

test('WYSIWYG schema round-trips simple and VAO-004 content without losing media or marks', async () => {
  const tiptap = await import('@tiptap/react')
  const { Node } = await import('@tiptap/pm/model')
  const adapter = await load(compile(await read('../../components/vaovao/vaovaoEditorAdapter.ts')))
  globalThis.__vaovaoEditorAdapter = adapter
  const moduleNames = ['@tiptap/react', '@tiptap/pm/model', '@tiptap/pm/state', '@tiptap/starter-kit']
  let source = compile(await read('../../components/vaovao/VaovaoContentEditor.tsx'), true)
  for (const name of moduleNames) source = source.replace('from "' + name + '"', 'from ' + JSON.stringify(import.meta.resolve(name)))
    .replace("from '" + name + "'", 'from ' + JSON.stringify(import.meta.resolve(name)))
  const component = await load(source
    .replace(/import \{ useLanguage \} from '[^']+';/, 'const useLanguage = () => globalThis.__vaovaoEditorLanguage;')
    .replace(/import \{ VaovaoProtectedImage \} from '[^']+';/, 'const VaovaoProtectedImage = () => null;')
    .replace(/import \{ editorLink, fitsVaovaoEditor, fromVaovaoEditor, toVaovaoEditor \} from '[^']+';/,
      'const { editorLink, fitsVaovaoEditor, fromVaovaoEditor, toVaovaoEditor } = globalThis.__vaovaoEditorAdapter;'))
  const schema = tiptap.getSchema(component.vaoEditorExtensions('', []))
  const simple = { version: 1, blocs: [{ type: 'paragraphe', fragments: [{ texte: 'Ancien\nVaovao' }] }] }
  const rich = { version: 1, blocs: [
    { type: 'titre', niveau: 4, fragments: [{ texte: 'Lohateny', marques: ['italique', 'gras'], lien: 'https://example.com' }] },
    { type: 'paragraphe', fragments: [{ texte: 'Texte' }, { texte: ' adjacent' }, { texte: '', marques: ['gras'] }] },
    { type: 'citation', fragments: [{ texte: 'Citation' }] },
    { type: 'liste', ordonnee: true, elements: [{ blocs: [{ type: 'citation', fragments: [{ texte: 'Andalana' }] }] }, { blocs: [] }] },
    { type: 'liste', ordonnee: false, elements: [] },
    { type: 'image', idMedia: 'c60a83ec-5540-4825-83ac-6bb1a2ac719a', legende: 'Sary' },
    { type: 'image', idMedia: '887b3a10-a004-4e1b-a07a-8bdce3a91aa8', legende: '' },
    { type: 'piece_jointe', idMedia: 'cf00a8af-e5ee-4cb1-8a1c-2caa9df77efa' },
  ] }
  for (const value of [simple, rich, { version: 1, blocs: [] }]) {
    const document = Node.fromJSON(schema, adapter.toVaovaoEditor(value))
    document.check()
    assert.deepEqual(adapter.fromVaovaoEditor(document.toJSON()), value)
    assert.equal(adapter.fitsVaovaoEditor(value), true)
  }
  const edited = adapter.toVaovaoEditor(rich)
  edited.content[0].content[0].text += ' nohavaozina'
  const reopened = adapter.fromVaovaoEditor(Node.fromJSON(schema, edited).toJSON())
  assert.equal(reopened.blocs[0].fragments[0].texte, 'Lohateny nohavaozina')
  assert.deepEqual(reopened.blocs.slice(1), rich.blocs.slice(1))
  for (const rejected of ['javascript:alert(1)', '//example.com', 'https://u:p@example.com', 'data:text/html,x']) assert.equal(adapter.editorLink(rejected), null)
  assert.equal(adapter.editorLink('https://example.com'), 'https://example.com')
  const tooDeep = { version: 1, blocs: [{ type: 'liste', ordonnee: false, elements: [{ blocs: [rich.blocs[0]] }] }] }
  assert.equal(adapter.fitsVaovaoEditor(tooDeep), false)
  for (const [language, dict] of [['fr', messages.vaovaoFr], ['mg', messages.vaovaoMg]]) {
    globalThis.__vaovaoEditorLanguage = { language, t: key => key.split('.').slice(1).reduce((value, part) => value[part], dict) }
    const html = renderToStaticMarkup(React.createElement(component.VaovaoContentEditor, {
      value: rich, articleId: 'article', onChange: () => assert.fail('Rendering rewrote saved content'), media: [],
    }))
    assert.ok(html.includes(dict.undoContent))
    assert.ok(html.includes(dict.saveImageBeforeInsert))
  }
})
