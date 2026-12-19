import { useEffect, useMemo, useRef, useState, useContext } from 'react'
import {
  Search,
  Upload,
  Moon,
  Sun,
  Monitor,
  Globe2,
  ChevronDown,
  LayoutGrid,
  Heart,
  History,
  Folder,
  Plus,
  Check,
  Box,
  Feather,
  Wind,
  ScanFace,
  Hexagon,
  Shapes,
  Diamond,
  CircleDashed,
  Grid3X3,
  List,
  ArrowDownWideNarrow,
  SlidersHorizontal,
  X,
  Menu,
  Download,
  Copy,
  Link2,
  Trash2,
  Layers,
  Palette,
  Archive,
  ChevronRight,
  PanelsTopLeft,
  Filter,
} from 'lucide-react'
import { assetPath, baseUrl, routePath, svg, upload, useStudio, type Icon, type Pack } from './studio'
import { Locale, useSaved, useCopy, useText } from './Controls'
import {
  Detail,
  ExportSettings,
  Grid,
  Panel,
  useRaw,
  type Pick,
} from './Workspace'
import { exportIcons, options } from './export'
import './studio.css'
const nf = (n: number) => n.toLocaleString('en-US')
const logos = [
    CircleDashed,
    Box,
    Wind,
    ScanFace,
    Feather,
    Hexagon,
    Diamond,
    Shapes,
    Layers,
    Globe2,
  ],
  colors = [
    '#ff675d',
    '#469bff',
    '#b0ef6a',
    '#a18aff',
    '#d6dee8',
    '#ad70ff',
    '#4f96ff',
    '#f4cd59',
    '#69c9ff',
    '#628cff',
  ]
const short: Record<string, string> = {
  heroicons: 'Heroicons',
  feather: 'Feather',
  bi: 'Bootstrap',
  mdi: 'Material Design',
  ion: 'Ionicons',
}
const categories = [
    'UI',
    'Arrows',
    'Communication',
    'Business',
    'Devices',
    'Weather',
    'Media',
    'People',
    'Social',
    'Food',
    'Transport',
    'Files',
    'Maps',
    'Finance',
    'Education',
    'Security',
    'Nature',
    'Tools',
    'Shapes',
  ],
  faCats = [
    'رابط‌کاربری',
    'پیکان',
    'ارتباطات',
    'کسب‌وکار',
    'دستگاه',
    'آب‌وهوا',
    'رسانه',
    'افراد',
    'اجتماعی',
    'غذا',
    'حمل‌ونقل',
    'فایل',
    'نقشه',
    'مالی',
    'آموزش',
    'امنیت',
    'طبیعت',
    'ابزار',
    'شکل',
  ]
const styles =
    'outline solid duotone thin light regular bold fill sharp rounded brand two-tone'.split(
      ' ',
    ),
  faStyles = 'خطی توپر دورنگ نازک سبک معمولی ضخیم پُر تیز گرد برند دورنگ'.split(
    ' ',
  )
const toggle = <T,>(arr: T[], v: T) =>
  arr.includes(v) ? arr.filter((a) => a !== v) : [...arr, v]
const blank = { list: [] as number[], q: '', hint: '' }
const repositoryBase = import.meta.env.VITE_REPOSITORY_URL || ''
const repository = repositoryBase.endsWith('/')
  ? repositoryBase.slice(0, -1)
  : repositoryBase
const sourceArchive = repository
  ? `${repository}/archive/refs/heads/${import.meta.env.VITE_REPOSITORY_BRANCH || 'main'}.zip`
  : ''
async function loadIndex() {
  if (!('DecompressionStream' in window))
    throw new Error('This browser does not support gzip decompression')
  const res = await fetch(assetPath('icons/index.bin'))
  if (!res.ok || !res.body) throw new Error('Could not load icon index')
  return new Response(
    res.body.pipeThrough(new DecompressionStream('gzip')),
  ).json()
}
export default function App() {
  const [fa, language] = useSaved('fa', false),
    [theme, setTheme] = useSaved('theme', 'dark'),
    [accent, setAccent] = useSaved('accent', '#00E5FF'),
    [toast, notify] = useState(''),
    [items, load] = useState<Icon[]>([]),
    [packs, sets] = useState<Pack[]>([]),
    [catalogReady, setCatalogReady] = useState(false),
    [failed, fail] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => notify(''), 2500)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    document.documentElement.dir = fa ? 'rtl' : 'ltr'
    document.documentElement.lang = fa ? 'fa' : 'en'
    document.documentElement.dataset.theme = theme
    document.documentElement.style.setProperty('--a', accent)
  }, [fa, theme, accent])
  useEffect(() => {
    let active = true
    const initialize = async () => {
      try {
        const response = await fetch(assetPath('icons/starter.json'))
        if (!response.ok) throw new Error('Starter preview unavailable')
        const starter = (await response.json()) as Icon[]
        if (active && starter.length) load(starter)
        // Let React paint the usable starter workspace before parsing the large catalog.
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      } catch {
        // Continue with the full index if the optional starter shard is missing.
      }
      if (!active) return
      try {
        const [index, info] = await Promise.all([
          loadIndex(),
          fetch(assetPath('icons/sets.json')).then((r) => {
            if (!r.ok) throw new Error('Could not load icon sets')
            return r.json()
          }),
        ])
        if (!active) return
        setCatalogReady(true)
        fail(false)
        load(index)
        sets(info)
      } catch {
        if (active) fail(true)
      }
    }
    void initialize()
    return () => {
      active = false
    }
  }, [])
  return (
    <Locale.Provider value={{ fa, notify, toast }}>
      {items.length ? (
        <Studio
          {...{ items, packs, theme, setTheme, language, accent, setAccent, catalogReady }}
          catalogFailed={failed}
        />
      ) : (
        <div className="loading">
          <Brand />
          {failed ? (
            <button className="chip" onClick={() => location.reload()}>
              Retry
            </button>
          ) : (
            <progress />
          )}
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Locale.Provider>
  )
}
function GitHubMark({ size = 17 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="M12 .297a12 12 0 0 0-3.79 23.4c.6.111.82-.261.82-.577v-2.234c-3.338.726-4.043-1.416-4.043-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.605-2.665-.304-5.466-1.333-5.466-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23a11.5 11.5 0 0 1 6.009 0c2.291-1.552 3.297-1.23 3.297-1.23.655 1.653.243 2.874.12 3.176.77.84 1.235 1.91 1.235 3.221 0 4.61-2.806 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.216.694.825.576A12.001 12.001 0 0 0 12 .297Z" />
    </svg>
  )
}
function Brand() {
  return (
    <div className="brand" dir="ltr">
      <svg width="34" height="36" viewBox="0 0 34 36" fill="var(--a)">
        <path d="M15.3 2.5a3.4 3.4 0 0 1 3.4 0l13.1 7.2q2.4 1.4 0 2.8l-13.1 7.3a3.4 3.4 0 0 1-3.4 0L2.2 12.5q-2.4-1.4 0-2.8z" />
        <path
          d="m1.9 17 2.8-1.5 10.6 5.9a3.5 3.5 0 0 0 3.4 0l10.6-5.9 2.8 1.5q2.1 1.2 0 2.4l-13.4 7.4q-1.7 1-3.4 0L1.9 19.4Q-.2 18.2 1.9 17"
          opacity=".76"
        />
        <path
          d="m1.9 24 2.8-1.5 10.6 5.9q1.7 1 3.4 0l10.6-5.9 2.8 1.5q2.1 1.2 0 2.4l-13.4 7.4q-1.7 1-3.4 0L1.9 26.4Q-.2 25.2 1.9 24"
          opacity=".48"
        />
      </svg>
      <span>
        Icon<strong> Studio</strong>
      </span>
    </div>
  )
}
type Props = {
  items: Icon[]
  packs: Pack[]
  theme: string
  setTheme: (s: string) => void
  language: (b: boolean) => void
  accent: string
  setAccent: (v: string) => void
  catalogReady: boolean
  catalogFailed: boolean
}
function Studio({
  items: library,
  packs,
  theme,
  setTheme,
  language,
  accent,
  setAccent,
  catalogReady,
  catalogFailed,
}: Props) {
  const { fa, notify, toast } = useContext(Locale),
    t = useText(),
    copy = useCopy(),
    { cfg, change } = useStudio(),
    [user, store] = useSaved<Icon[]>('uploads', []),
    items = useMemo(
      () => (user.length ? [...user, ...library] : library),
      [library, user],
    ),
    byId = useMemo(() => new Map(items.map((x) => [x.id, x])), [items])
  const [selected, select] = useState<Icon[]>(() => [
      byId.get(routePath().split('/').slice(1).join(':')) ||
        byId.get('lucide:house') ||
        library[0],
    ]),
    icon = selected[0],
    { body: raw, failed: rawFailed } = useRaw(icon),
    src = raw ? svg(raw, cfg) : '',
    pack = packs.find((a) => a.set === icon.set)
  const [favorites, star] = useSaved<string[]>('favorites', []),
    [recent, record] = useSaved<string[]>('recent', []),
    [boards, save] = useSaved<Record<string, string[]>>('boards', {}),
    [page, go] = useState('all'),
    [sets, filter] = useState<string[]>([]),
    [style, look] = useState(''),
    [cat, category] = useState(''),
    [tag, tagged] = useState(''),
    [sort, order] = useState('Popular'),
    [density, resize] = useSaved('density', 0),
    [query, input] = useState(''),
    [results, update] = useState({ ...blank, list: library.map((_, i) => i) }),
    [focus, move] = useState(-1)
  const [expanded, expand] = useState(false),
    [modal, show] = useState(''),
    [popup, pop] = useState(''),
    [side, sidebar] = useState(false),
    [sheet, panel] = useState(
      () =>
        routePath().startsWith('icon/') &&
        matchMedia('(max-width:740px)').matches,
    ),
    [opts, optionsSet] = useState(options),
    [busy, loading] = useState(false),
    [paste, write] = useState(''),
    [board, edit] = useState('')
  useEffect(() => {
    const m = matchMedia('(max-width:740px)')
    const reset = () => {
      panel(false)
      sidebar(false)
    }
    m.addEventListener('change', reset)
    return () => m.removeEventListener('change', reset)
  }, [])
  const search = useRef<HTMLInputElement>(null),
    worker = useRef<Worker | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    [collection, open] = useState(true)
  useEffect(() => {
    document.title = `${icon.name} · ${pack?.name || 'Custom'} — Icon Studio`
  }, [icon.id, pack])
  const tabs = [
      t('All Icons', 'همه آیکون‌ها'),
      t('Favorites', 'علاقه‌مندی‌ها'),
      t('Recently Used', 'اخیراً استفاده شده'),
    ],
    modes = ['all', 'favorites', 'recent'],
    ids =
      page === 'favorites'
        ? favorites
        : page === 'recent'
          ? recent
          : page === 'uploads'
            ? user.map((u) => u.id)
            : page.startsWith('b:')
              ? boards[page.slice(2)]
              : undefined
  const title =
      page === 'uploads'
        ? t('Uploads', 'آپلودها')
        : tabs[modes.indexOf(page)] || page.slice(2),
    active = sets.length + Number(!!style) + Number(!!cat) + Number(!!tag)
  useEffect(() => {
    const w = new Worker(assetPath('search.js'))
    worker.current = w
    w.onmessage = (e) => {
      update(e.data)
      move(-1)
    }
    w.postMessage({ items })
    return () => w.terminate()
  }, [items])
  useEffect(() => {
    const id = setTimeout(
      () =>
        worker.current?.postMessage({
          query,
          sets,
          style,
          cat,
          tag,
          sort,
          ids,
        }),
      query ? 120 : 0,
    )
    return () => clearTimeout(id)
  }, [
    items,
    query,
    sets,
    style,
    cat,
    tag,
    sort,
    page,
    page === 'favorites' ? favorites : null,
    page === 'recent' ? recent : null,
    page.startsWith('b:') ? boards : null,
  ])
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal()
      dialog.current!.scrollTop = 0
      pop('')
    } else dialog.current?.close()
  }, [modal])
  useEffect(() => {
    if (!popup) return
    const close = () => pop('')
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [popup])
  function clear(next = 'all') {
    filter([])
    look('')
    category('')
    tagged('')
    go(next)
    input('')
    sidebar(false)
    order('Popular')
  }
  function favorite() {
    star(toggle(favorites, icon.id))
    notify(
      favorites.includes(icon.id)
        ? t('Removed from favorites', 'حذف شد')
        : t('Added to favorites', 'به علاقه‌مندی‌ها اضافه شد'),
    )
  }
  function add(name: string, arr: string[]) {
    save({
      ...boards,
      [name]: Array.from(new Set([...arr, ...(boards[name] || [])])),
    })
    notify(t('Saved to ', 'ذخیره شد: ') + name)
    open(true)
  }
  const choose: Pick = (i, e) => {
    if (e?.shiftKey) {
      const a = results.list.findIndex((n) => items[n] === icon),
        b = results.list.findIndex((n) => items[n] === i)
      if (a >= 0 && b >= 0) {
        select(
          results.list
            .slice(Math.min(a, b), Math.max(a, b) + 1)
            .map((n) => items[n]),
        )
        return
      }
    }
    if (e?.ctrlKey || e?.metaKey) {
      if (selected.length > 1 || i !== icon)
        select(
          selected.includes(i)
            ? selected.filter((x) => x !== i)
            : [i, ...selected],
        )
      return
    }
    select([i])
    if (page !== 'recent')
      record([i.id, ...recent.filter((x) => x !== i.id)].slice(0, 100))
    if (!modal && window.matchMedia('(max-width:740px)').matches) panel(true)
    if (!i.raw) history.replaceState(null, '', assetPath('icon/' + i.set + '/' + i.name))
    else history.replaceState(null, '', baseUrl)
  }
  async function download() {
    if (busy) return
    loading(true)
    show('')
    notify(t('Preparing download…', 'در حال ساخت…'))
    try {
      await exportIcons(selected, cfg, opts, packs)
      notify(t('Download ready', 'فایل آماده است'))
    } catch (err) {
      console.error(err)
      notify(t('Could not export this format', 'خطا در ساخت خروجی'))
    } finally {
      loading(false)
    }
  }
  function share() {
    if (icon.raw) {
      notify(t('Custom icons are local only', 'آیکون شخصی فقط محلی است'))
      return
    }
    copy(
      location.origin +
        assetPath('icon/' + icon.set + '/' + icon.name) +
        '#' +
        encodeURIComponent(JSON.stringify(cfg)),
    )
  }
  function importSvg(text: string) {
    try {
      const i = upload(text)
      store([i, ...user])
      choose(i)
      write('')
      show('')
      panel(window.matchMedia('(max-width:740px)').matches)
      clear('uploads')
    } catch {
      notify(
        t('Invalid SVG · use paths or shapes under 1 MB', 'SVG نامعتبر است'),
      )
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        pop('')
        sidebar(false)
        panel(false)
        return
      }
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        modal ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as Element)?.tagName)
      )
        return
      const k = e.key.toLowerCase()
      if (k === '/') {
        e.preventDefault()
        search.current?.focus()
      }
      if (k === 'f') favorite()
      if (k === 'd') download()
      if (k === 'c') copy(src)
      if (k === '?') show('keys')
      if (k.startsWith('arrow')) {
        e.preventDefault()
        const n = Number(document.getElementById('grid')?.dataset.cols),
          i = results.list.findIndex((j) => items[j] === icon),
          next = Math.max(
            0,
            Math.min(
              results.list.length - 1,
              i +
                (k === 'arrowup'
                  ? -n
                  : k === 'arrowdown'
                    ? n
                    : (fa ? -1 : 1) * (k === 'arrowleft' ? -1 : 1)),
            ),
          )
        if (results.list.length) {
          choose(items[results.list[next]], e)
          move(next)
        }
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const keys = ['/', 'C', 'D', 'F', '← ↑ ↓ →', 'Shift / Ctrl', 'Esc', '?'],
    actions = [
      t('Search', 'جستجو'),
      t('Copy SVG', 'کپی SVG'),
      t('Download', 'دانلود'),
      t('Favorite', 'پسندیدن'),
      t('Navigate icons', 'حرکت بین آیکون‌ها'),
      t('Select multiple', 'انتخاب چندتایی'),
      t('Close', 'بستن'),
      t('Keyboard shortcuts', 'میان‌برهای صفحه‌کلید'),
    ]
  const sorts = ['Popular', 'A–Z', 'Icon set', 'Newest'],
    sortText = [
      query ? t('Relevance', 'مرتبط') : t('Popular', 'محبوب'),
      t('A–Z', 'الفبایی'),
      t('Icon set', 'مجموعه'),
      t('Newest', 'جدیدترین'),
    ]
  const names: Record<string, string> = {
    upload: t('Upload SVG', 'آپلود SVG'),
    detail: icon.name,
    export: t('Export options', 'تنظیمات خروجی'),
    keys: actions[7],
    filter: t('Filters', 'فیلترها'),
    board: t('New collection', 'مجموعه جدید'),
    more: t('Selection', 'انتخاب') + ' · ' + selected.length,
  }
  const button = (k: string) => ({
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation()
      pop(popup === k ? '' : k)
    },
    'aria-expanded': popup === k,
  })
  const chips = (
    values: string[],
    labels: string[],
    current: string,
    set: (a: string) => void,
  ) => (
    <div className="wrap">
      {values.map((s, i) => (
        <button
          className={'chip ' + (s === current ? 'on' : '')}
          key={s}
          onClick={() => {
            set(s === current ? '' : s)
            sidebar(false)
          }}
        >
          {fa ? labels[i] : s}
        </button>
      ))}
    </div>
  )
  const setsBlock = (
    <>
      <button className="sectionlabel" onClick={() => expand(!expanded)}>
        {t('Icon Sets', 'مجموعه آیکون‌ها')}
        <ChevronDown size={14} />
      </button>
      {packs.slice(0, expanded ? packs.length : 8).map((p, i) => {
        const Symbol = logos[i] || Hexagon
        return (
          <button
            className={'setline ' + (sets.includes(p.set) ? 'checked' : '')}
            aria-pressed={sets.includes(p.set)}
            key={p.set}
            onClick={() => {
              filter(toggle(sets, p.set))
              sidebar(false)
            }}
          >
            <Symbol size={18} style={{ color: colors[i % 10] }} />
            <span>{short[p.set] || p.name}</span>
            <small>{nf(p.count)}</small>
            <i>{sets.includes(p.set) && <Check strokeWidth={3} size={12} />}</i>
          </button>
        )
      })}
      <button className="showall" onClick={() => expand(!expanded)}>
        {expanded
          ? t('Show less', 'کمتر')
          : t(`View all ${packs.length} sets`, `همه ${packs.length} مجموعه`)}
        <ChevronDown size={14} style={{ rotate: expanded ? '180deg' : '' }} />
      </button>
    </>
  )
  return (
    <div
      className="shell"
      onDragOver={(e) => e.preventDefault()}
      onDrop={async (e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file) importSvg(await file.text())
      }}
    >
      <header>
        <div className="brandwrap">
          <button
            className="navmenu"
            aria-label="Menu"
            aria-expanded={side}
            aria-controls="icon-sidebar"
            onClick={() => sidebar((open) => !open)}
          >
            <Menu size={21} />
          </button>
          <Brand />
        </div>
        <div className="search">
          <Search size={20} />
          <input
            ref={search}
            placeholder={t('Search icons...', 'جستجوی آیکون‌ها...')}
            value={query}
            onChange={(e) => input(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                input('')
                e.currentTarget.blur()
              }
              if (e.key === 'Enter' && results.list.length)
                choose(items[results.list[0]])
            }}
          />
          {query ? (
            <button onClick={() => input('')}>
              <X size={17} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="tools">
          <span className={'total catalog-state ' + (catalogFailed ? 'failed' : '')} role="status">
            <i />
            {catalogReady
              ? `${nf(items.length)} ${t('icons', 'آیکون')}`
              : catalogFailed
                ? t('Starter preview · full catalog unavailable', 'پیش‌نمایش آماده است · کاتالوگ کامل بارگیری نشد')
                : `${nf(items.length)} ${t('starter icons · loading full library…', 'آیکون اولیه · در حال بارگیری کتابخانه…')}`}
          </span>
          <button
            className="boxed"
            title={names.upload}
            onClick={() => show('upload')}
          >
            <Upload size={16} />
            <span>{names.upload}</span>
          </button>
          <em />
          <button title={t('فارسی', 'English')} onClick={() => language(!fa)}>
            <Globe2 size={18} />
            <span>{fa ? 'فا' : 'EN'}</span>
          </button>
          <div className="relative">
            <button title={t('Theme', 'پوسته')} {...button('theme')}>
              {theme === 'dark' ? (
                <Moon size={19} />
              ) : theme === 'light' ? (
                <Sun size={19} />
              ) : (
                <Monitor size={19} />
              )}
            </button>
            {popup === 'theme' && (
              <div className="popup" onClick={(e) => e.stopPropagation()}>
                {[Moon, Sun, Monitor].map((M, i) => (
                  <button
                    key={i}
                    className={
                      theme === ['dark', 'light', 'system'][i] ? 'on' : ''
                    }
                    onClick={() => {
                      setTheme(['dark', 'light', 'system'][i])
                      pop('')
                    }}
                  >
                    <M size={16} />
                    {
                      [
                        t('OLED dark', 'تیره OLED'),
                        t('Light', 'روشن'),
                        t('System', 'سیستم'),
                      ][i]
                    }
                  </button>
                ))}
                <label className="row">
                  <Palette size={16} />
                  {t('Accent', 'رنگ تم')}
                  <input
                    type="color"
                    value={accent}
                    onChange={(e) => {
                      setAccent(e.target.value)
                      change({ color: e.target.value })
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </header>
      {(side || sheet) && (
        <div
          className={'scrim ' + (side ? 'left' : 'right')}
          onClick={() => {
            sidebar(false)
            panel(false)
          }}
        />
      )}
      <aside id="icon-sidebar" className={'sidebar ' + (side ? 'visible' : '')}>
        <div className="sidescroll">
          <div className="block">
            <div className="sectionlabel">{t('Library', 'کتابخانه')}</div>
            {[LayoutGrid, Heart, History].map((Sym, i) => (
              <button
                className={'navline ' + (page === modes[i] ? 'active' : '')}
                key={i}
                onClick={() => clear(modes[i])}
              >
                <Sym size={18} />
                {tabs[i]}
                {i === 1 && <small>{favorites.length}</small>}
              </button>
            ))}
            {user.length > 0 && (
              <button className="navline" onClick={() => clear('uploads')}>
                <Upload size={17} />
                {t('Uploads', 'آپلودها')}
              </button>
            )}
            <div className="row">
              <button
                className="navline"
                onClick={() =>
                  Object.keys(boards).length ? open(!collection) : show('board')
                }
              >
                <Folder size={18} />
                {t('Collections', 'مجموعه‌های من')}
              </button>
              <button
                title={names.board}
                className="add"
                onClick={() => show('board')}
              >
                <Plus size={16} />
              </button>
            </div>
            {collection &&
              Object.keys(boards).map((k) => (
                <button
                  className={'navline ' + (page === 'b:' + k ? 'active' : '')}
                  key={k}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const id = e.dataTransfer.getData('text/plain')
                    if (byId.has(id)) add(k, [id])
                  }}
                  onClick={() => clear('b:' + k)}
                >
                  <ChevronRight size={14} />
                  {k}
                  <small>{boards[k].length}</small>
                </button>
              ))}
          </div>
          <div className="block">{setsBlock}</div>
          <div className="block">
            <div className="sectionlabel">{t('Style', 'سبک')}</div>
            {chips(styles.slice(0, 6), faStyles, style, look)}
            <button className="showall" onClick={() => show('filter')}>
              {t('More filters', 'فیلترهای بیشتر')}
              <Filter size={13} />
            </button>
          </div>
          <div className="block">
            <div className="sectionlabel">{t('Category', 'دسته‌بندی')}</div>
            {chips(categories, faCats, cat, category)}
          </div>
        </div>
        <div className="sidefoot">
          <a
            href="https://github.com/DarknessShade"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile: DarknessShade"
            title={t('GitHub profile: DarknessShade', 'پروفایل گیت‌هاب DarknessShade')}
          >
            <GitHubMark size={17} />
            GitHub
          </a>
          {sourceArchive && (
            <a
              href={sourceArchive}
              target="_blank"
              rel="noreferrer"
              aria-label="Source ZIP"
              title={t('Download source ZIP', 'دانلود سورس ZIP')}
            >
              <Archive size={16} /> ZIP
            </a>
          )}
        </div>
      </aside>
      <main>
        <div className="toolbar">
          <h1>{query ? t('Search results', 'نتایج جستجو') : title}</h1>
          <span className="count">{nf(results.list.length)}</span>
          {!catalogReady && (
            <span className={'catalog-note ' + (catalogFailed ? 'failed' : '')} role="status">
              {catalogFailed
                ? t('Starter preview · full library unavailable', 'پیش‌نمایش اولیه · کتابخانه کامل در دسترس نیست')
                : t('Starter preview · loading full library…', 'پیش‌نمایش اولیه · در حال بارگیری کتابخانه کامل…')}
              {catalogFailed && (
                <button onClick={() => location.reload()}>{t('Retry', 'تلاش دوباره')}</button>
              )}
            </span>
          )}
          <div className="spacer" />
          <div className="relative">
            <button
              className="sort"
              {...button('sort')}
              title={t('Sort', 'مرتب‌سازی')}
            >
              <ArrowDownWideNarrow size={16} />
              <span>{sortText[sorts.indexOf(sort)]}</span>
              <ChevronDown size={14} />
            </button>
            {popup === 'sort' && (
              <div className="popup">
                {sorts.map((s, i) => (
                  <button key={s} onClick={() => order(s)}>
                    {sortText[i]}
                    {sort === s && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            title={names.filter}
            className={'boxed filters ' + (active ? 'on' : '')}
            onClick={() => show('filter')}
          >
            <SlidersHorizontal size={16} />
          </button>
          <div className="densities">
            {[LayoutGrid, Grid3X3, List].map((S, i) => (
              <button
                key={i}
                className={density === i ? 'on' : ''}
                title={['Grid', 'Compact', 'List'][i]}
                onClick={() => resize(i)}
              >
                <S size={16} />
              </button>
            ))}
          </div>
        </div>
        {(!!active || results.hint || page.startsWith('b:')) && (
          <div className="wrap tags">
            {sets.map((k) => (
              <button
                className="chip"
                key={k}
                onClick={() => filter(toggle(sets, k))}
              >
                {k}
                <X size={13} />
              </button>
            ))}
            {[style, cat, tag].map(
              (k, i) =>
                k && (
                  <button
                    className="chip"
                    key={i}
                    onClick={() => [look, category, tagged][i]('')}
                  >
                    {k}
                    <X size={13} />
                  </button>
                ),
            )}
            {results.hint && (
              <button onClick={() => input(results.hint)}>
                {t('Did you mean', 'منظورتان این بود')} {results.hint}?
              </button>
            )}
            {page.startsWith('b:') && (
              <button
                className="chip"
                onClick={() => {
                  const next = { ...boards }
                  delete next[page.slice(2)]
                  save(next)
                  clear()
                }}
              >
                <Trash2 size={14} />
                {t('Delete collection', 'حذف مجموعه')}
              </button>
            )}
          </div>
        )}
        <Grid
          {...{ items, selected, choose, density, focus }}
          query={results.q}
          list={results.list}
          clear={() => clear()}
          open={() => show('detail')}
          more={(i) => {
            if (!selected.includes(i)) select([i])
            else if (i !== icon) select([i, ...selected.filter((x) => x !== i)])
            show('more')
          }}
        />
        {selected.length > 1 && (
          <div className="floating">
            <button onClick={() => select([icon])}>
              <X size={16} />
            </button>
            {selected.length} {t('selected', 'انتخاب شده')}
            <button onClick={() => show('more')}>
              <Folder size={16} />
            </button>
            <button onClick={() => show('export')}>
              <Download size={16} />
              ZIP
            </button>
          </div>
        )}
      </main>
      <aside className={'rightpanel ' + (sheet ? 'visible' : '')}>
        <Panel
          {...{ icon, src, pack, share, download, failed: !!rawFailed }}
          favorite={favorites.includes(icon.id)}
          fav={favorite}
          modal={show}
          format={opts.format}
          close={() => panel(false)}
          count={selected.length}
        />
      </aside>
      <dialog
        aria-label={names[modal]}
        ref={dialog}
        onCancel={() => show('')}
        onClick={(e) => {
          if (e.target === dialog.current) show('')
        }}
      >
        {modal && (
          <div className="dialoginner">
            <div className="dialoghead">
              <h2>{names[modal]}</h2>
              <button onClick={() => show('')}>
                <X size={20} />
              </button>
            </div>
            {modal === 'keys' && (
              <section>
                {keys.map((k, i) => (
                  <div className="row" key={k}>
                    {actions[i]}
                    <kbd>{k}</kbd>
                  </div>
                ))}
                {sourceArchive && (
                  <a href={sourceArchive} target="_blank" rel="noreferrer">
                    <Archive size={16} />{' '}
                    {t('Download source ZIP', 'دانلود سورس ZIP')}
                  </a>
                )}
              </section>
            )}
            {modal === 'filter' && (
              <section>
                <strong>{t('Style', 'سبک')}</strong>
                {chips(styles, faStyles, style, look)}
                <strong>{t('Category', 'دسته‌بندی')}</strong>
                {chips(categories, faCats, cat, category)}
                <strong>{t('Tags', 'برچسب‌ها')}</strong>
                {chips(
                  [
                    'home',
                    'edit',
                    'favorite',
                    'zoom',
                    'love',
                    'profile',
                    'gear',
                    'arrow',
                    'photo',
                    'user',
                    'find',
                    'email',
                  ],
                  [
                    'خانه',
                    'ویرایش',
                    'محبوب',
                    'بزرگنمایی',
                    'قلب',
                    'پروفایل',
                    'چرخ‌دنده',
                    'پیکان',
                    'عکس',
                    'کاربر',
                    'جستجو',
                    'ایمیل',
                  ],
                  tag,
                  tagged,
                )}
                <div className="row">
                  <button onClick={() => clear()}>
                    {t('Reset all', 'بازنشانی')}
                  </button>
                  <button className="primary" onClick={() => show('')}>
                    {t('Show', 'نمایش')} {nf(results.list.length)}
                  </button>
                </div>
              </section>
            )}
            {modal === 'export' && (
              <ExportSettings
                o={opts}
                change={optionsSet}
                {...{ src, download }}
                count={selected.length}
              />
            )}
            {modal === 'upload' && (
              <section>
                <label className="drop">
                  <Upload size={25} />
                  {t(
                    'Drop an SVG or choose a file',
                    'فایل SVG را رها یا انتخاب کنید',
                  )}
                  <input
                    type="file"
                    accept=".svg"
                    onChange={async (e) => {
                      if (e.target.files?.[0])
                        importSvg(await e.target.files[0].text())
                    }}
                  />
                </label>
                <textarea
                  dir="ltr"
                  value={paste}
                  onChange={(e) => write(e.target.value)}
                  placeholder={t(
                    'Paste SVG code here…',
                    'کد SVG را اینجا وارد کنید…',
                  )}
                />
                <button
                  className="primary"
                  disabled={!paste}
                  onClick={() => importSvg(paste)}
                >
                  {t('Import SVG', 'ورود SVG')}
                </button>
              </section>
            )}
            {modal === 'board' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (board.trim()) {
                    add(
                      board.trim(),
                      selected.map((x) => x.id),
                    )
                    edit('')
                    show('')
                  }
                }}
              >
                <section>
                  <input
                    value={board}
                    onChange={(e) => edit(e.target.value)}
                    maxLength={40}
                    required
                    placeholder={t('Collection name', 'نام مجموعه')}
                  />
                  <button className="primary">
                    {t('Create and add selection', 'ساخت و افزودن انتخاب')}
                  </button>
                </section>
              </form>
            )}
            {modal === 'more' && (
              <section>
                <button className="chip" onClick={() => show('detail')}>
                  <PanelsTopLeft size={15} />
                  {t('Details & compare', 'جزئیات و مقایسه')}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    favorite()
                    show('')
                  }}
                >
                  <Heart size={16} />
                  {actions[3]}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    copy(src)
                    show('')
                  }}
                >
                  <Copy size={16} />
                  {actions[1]}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    share()
                    show('')
                  }}
                >
                  <Link2 size={16} />
                  {t('Share link', 'اشتراک')}
                </button>
                <button className="chip" onClick={() => show('export')}>
                  <Download size={16} />
                  {names.export}
                </button>
                <strong>{t('Add to collection', 'افزودن به مجموعه')}</strong>
                {Object.keys(boards).map((k) => (
                  <button
                    className="chip"
                    key={k}
                    onClick={() => {
                      add(
                        k,
                        selected.map((x) => x.id),
                      )
                      show('')
                    }}
                  >
                    <Folder size={16} />
                    {k}
                  </button>
                ))}
                <button className="chip" onClick={() => show('board')}>
                  <Plus size={16} />
                  {names.board}
                </button>
                {page.startsWith('b:') && (
                  <button
                    onClick={() => {
                      const k = page.slice(2)
                      save({
                        ...boards,
                        [k]: boards[k].filter(
                          (id) => !selected.some((a) => a.id === id),
                        ),
                      })
                      show('')
                    }}
                  >
                    {t('Remove from collection', 'حذف از مجموعه')}
                  </button>
                )}
              </section>
            )}
            {modal === 'detail' && (
              <Detail {...{ icon, src, pack, items, choose, download }} />
            )}
            {toast && (
              <div role="status" className="toast">
                {toast}
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  )
}
