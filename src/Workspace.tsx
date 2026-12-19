import {
  memo,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  ChevronDown,
  Check,
  Heart,
  Expand,
  Copy,
  Download,
  RotateCcw,
  SlidersHorizontal,
  CodeXml,
  PanelsTopLeft,
  Share2,
  X,
  Blend,
  Image as Picture,
  Sun,
  Moon,
  Grid2X2,
  ExternalLink,
  SearchX,
  MoreHorizontal,
} from 'lucide-react'
import {
  defaults,
  svg,
  paths,
  uri,
  type Icon,
  type Config,
  type Pack,
  useStudio,
} from './studio'
import { Customize, Select, Slider, useText, useCopy, Locale } from './Controls'
import { generate, languages } from './code'
import { formats, imageCopy, type Options } from './export'
export function useRaw(icon: Icon) {
  const [data, set] = useState<{
    id: string
    body?: string[]
    failed?: boolean
  }>()
  useEffect(() => {
    let active = true
    paths(icon)
      .then((body) => {
        if (!body?.[1]) throw new Error('Icon body is empty')
        if (active) set({ id: icon.id, body })
      })
      .catch(() => {
        if (active) set({ id: icon.id, failed: true })
      })
    return () => {
      active = false
    }
  }, [icon])
  return {
    body: data?.id === icon.id ? data.body : undefined,
    failed: data?.id === icon.id && !!data.failed,
  }
}
export const CatalogIcon = memo(function CatalogIcon({
  icon,
  c,
  size,
  muted = false,
}: {
  icon: Icon
  c: Config
  size: number
  muted?: boolean
}) {
  const { body: raw } = useRaw(icon)
  return raw ? (
    <img
      draggable={false}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={muted ? 'neutral' : ''}
      src={uri(
        svg(
          raw,
          { ...c, current: false, color: muted ? '#DEE3EC' : c.color },
          'studio',
          true,
        ),
      )}
    />
  ) : (
    <span style={{ width: size, height: size }} />
  )
})
export type Pick = (
  i: Icon,
  ev?: { ctrlKey: boolean; shiftKey: boolean; metaKey: boolean },
) => void
export function Grid({
  list,
  items,
  selected,
  choose,
  density,
  query,
  focus,
  more,
  open,
  clear,
}: {
  list: number[]
  items: Icon[]
  selected: Icon[]
  choose: Pick
  density: number
  query: string
  focus: number
  more: (x: Icon) => void
  open: () => void
  clear: () => void
}) {
  const box = useRef<HTMLDivElement>(null),
    [dim, measure] = useState({ w: 640, h: 900 }),
    [y, scroll] = useState(0),
    c = useStudio((s) => s.cfg),
    t = useText()
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      measure({ w: e.contentRect.width, h: e.contentRect.height }),
    )
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    box.current!.scrollTop = 0
    scroll(0)
  }, [list, density])
  const rows = density === 2,
    cols = rows
      ? 1
      : Math.max(2, Math.floor((dim.w + 10) / (density === 1 ? 89 : 104))),
    rh = rows ? 60 : density === 1 ? 91 : 107,
    start = Math.max(0, Math.floor(y / rh) - 2) * cols,
    end = start + (Math.ceil(dim.h / rh) + 5) * cols
  const ids = new Set(selected.map((a) => a.id)),
    neutral =
      !c.all ||
      (c.color === defaults.color &&
        c.gradient === 'None' &&
        !location.hash &&
        c.current === false)
  useEffect(() => {
    if (focus < 0) return
    const el = box.current!,
      top = Math.floor(focus / cols) * rh
    if (top < el.scrollTop) el.scrollTop = top
    if (top + rh > el.scrollTop + el.clientHeight)
      el.scrollTop = top + rh - el.clientHeight
    requestAnimationFrame(() =>
      el
        .querySelector<HTMLButtonElement>(`button[data-i="${focus}"]`)
        ?.focus({ preventScroll: true }),
    )
  }, [focus, cols, rh])
  return (
    <div
      ref={box}
      data-cols={cols}
      id="grid"
      className={'gridscroll ' + (rows ? 'rows' : '')}
      onScroll={(e) => scroll(e.currentTarget.scrollTop)}
    >
      {!list.length ? (
        <div className="empty">
          <SearchX size={36} />
          <h3>{t('No icons here', 'آیکونی پیدا نشد')}</h3>
          <button onClick={clear} className="chip">
            {t('Browse all icons', 'همه آیکون‌ها')}
          </button>
        </div>
      ) : (
        <div
          style={{
            height: Math.ceil(list.length / cols) * rh,
            position: 'relative',
          }}
        >
          <div
            className="tiles"
            style={{
              top: (start / cols) * rh,
              gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`,
              gridAutoRows: rh - 10,
            }}
          >
            {list.slice(start, end).map((n, j) => {
              const icon = items[n],
                on = ids.has(icon.id),
                index = icon.name.indexOf(query)
              return (
                <button
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData('text/plain', icon.id)
                  }
                  data-i={start + j}
                  key={icon.id}
                  aria-pressed={on}
                  title={icon.id}
                  className={'tile ' + (on ? 'chosen' : '')}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    more(icon)
                  }}
                  onClick={(e) => choose(icon, e)}
                  onDoubleClick={open}
                >
                  <CatalogIcon
                    icon={icon}
                    size={Math.max(
                      14,
                      Math.min(
                        rows ? 32 : 46,
                        (c.all ? c.size : 24) + (density === 0 ? 7 : 3),
                      ),
                    )}
                    c={on || c.all ? c : defaults}
                    muted={!on && neutral}
                  />
                  <span dir="ltr">
                    {index >= 0 && query ? (
                      <>
                        {icon.name.slice(0, index)}
                        <mark>{query}</mark>
                        {icon.name.slice(index + query.length)}
                      </>
                    ) : (
                      icon.name
                    )}
                  </span>
                  {rows && (
                    <small>
                      {icon.set} · {icon.style}
                    </small>
                  )}
                  {on && (
                    <i>
                      <Check size={10} strokeWidth={3.4} />
                    </i>
                  )}
                  <b
                    title={t('Options', 'گزینه‌ها')}
                    onClick={(e) => {
                      e.stopPropagation()
                      more(icon)
                    }}
                  >
                    <MoreHorizontal size={16} />
                  </b>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
export function Code({ src, icon }: { src: string; icon: Icon }) {
  const [lang, set] = useState('SVG'),
    [mode, change] = useState('Pretty'),
    c = useStudio((s) => s.cfg),
    copy = useCopy(),
    t = useText()
  let value = '',
    error = false
  try {
    value = generate(src, c, icon, lang, mode)
  } catch {
    error = true
    value = t(
      'This shape cannot be converted. Try SVG.',
      'از قالب SVG استفاده کنید.',
    )
  }
  return (
    <section className="code">
      <div className="row">
        <Select value={lang} onChange={set} options={languages} />
        <Select
          value={mode}
          options={['Optimized', 'Pretty', 'Minified']}
          onChange={change}
        />
      </div>
      {['Android XML', 'SwiftUI', 'Compose'].includes(lang) && (
        <small>
          {t(
            'Static paths · filters, gradients and masks may differ.',
            'مسیر ثابت؛ افکت‌ها و گرادیان ممکن است متفاوت باشند.',
          )}
        </small>
      )}
      <pre dir="ltr">
        {value.split(/("[^"]*"|<\/?[\w-]+|[{}])/g).map((a, i) => (
          <span
            key={i}
            className={
              a.startsWith('"') ? 'str' : a.startsWith('<') ? 'tag' : ''
            }
          >
            {a}
          </span>
        ))}
      </pre>
      <button
        disabled={error}
        className="boxed wide"
        onClick={() => copy(value)}
      >
        <Copy size={16} />
        {t('Copy', 'کپی')} {lang}
      </button>
    </section>
  )
}
function Playground({ src }: { src: string }) {
  const t = useText(),
    image = <img src={uri(src)} alt="" width={22} />
  return (
    <section className="play">
      <div className="row boxed">
        {image}
        <strong>Studio</strong>
        <span>• • •</span>
      </div>
      <div className="example">
        {image}
        {t('Action button', 'دکمه عملیات')}
      </div>
      <div className="mock">
        {image}
        <strong>{t('Card preview', 'پیش‌نمایش کارت')}</strong>
        <div />
        <div />
      </div>
      <div className="appicon">{image}</div>
    </section>
  )
}
export type RightProps = {
  icon: Icon
  pack?: Pack
  src: string
  failed: boolean
  favorite: boolean
  fav: () => void
  modal: (v: string) => void
  share: () => void
  format: string
  download: () => void
  count: number
  close: () => void
}
export function Panel({
  icon,
  pack,
  src,
  failed,
  favorite,
  fav,
  modal,
  share,
  format,
  download,
  count,
  close,
}: RightProps) {
  const t = useText(),
    copy = useCopy(),
    [tab, set] = useState(0),
    [bg, background] = useState(0),
    { cfg, change } = useStudio()
  const tabs = [
    t('Customize', 'ویرایش'),
    t('Code', 'کد'),
    t('Playground', 'نمایش'),
  ]
  return (
    <>
      <div className="panelhead">
        <div className="ident">
          <strong dir="ltr">{icon.name}</strong>
          <small>
            {pack?.name || 'Custom'} <span>·</span> {icon.style}
          </small>
        </div>
        <button
          title={t('Favorite', 'علاقه‌مندی')}
          onClick={fav}
          className={favorite ? 'pink' : ''}
        >
          <Heart size={18} fill={favorite ? 'currentColor' : 'none'} />
        </button>
        <button title={t('Share link', 'اشتراک')} onClick={share}>
          <Share2 size={17} />
        </button>
        <button className="mobile" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className={'preview bg' + bg}>
        <button
          className="topright"
          title={t('Icon details', 'جزئیات')}
          onClick={() => modal('detail')}
        >
          <Expand size={17} />
        </button>
        <button
          className="bottomleft"
          title={t('Preview background', 'پس‌زمینه')}
          onClick={() => background((bg + 1) % 4)}
        >
          {
            [
              <Grid2X2 size={15} />,
              <Sun size={16} />,
              <Moon size={16} />,
              <Blend size={16} />,
            ][bg]
          }
        </button>
        {src ? (
          <img
            alt={icon.name}
            src={uri(
              cfg.current
                ? src.replace('<svg ', `<svg color="${cfg.color}" `)
                : src,
            )}
            style={{
              width: Math.min(132, Math.max(40, cfg.size * 4)),
              transform:
                cfg.tiltX || cfg.tiltY
                  ? `perspective(${cfg.perspective}px) rotateX(${cfg.tiltX}deg) rotateY(${cfg.tiltY}deg)`
                  : undefined,
              transformStyle: 'preserve-3d',
              transition: 'transform 180ms ease',
            }}
            onClick={() => modal('detail')}
          />
        ) : (
          <div className={'preview-placeholder ' + (failed ? 'failed' : '')} role="status">
            <span className={failed ? 'preview-error-mark' : 'preview-loader'} />
            <span>
              {failed
                ? t('Could not load this icon preview', 'پیش‌نمایش آیکون بارگیری نشد')
                : t('Loading icon preview…', 'در حال بارگیری پیش‌نمایش…')}
            </span>
            {failed && (
              <button onClick={() => location.reload()}>
                {t('Reload', 'بارگذاری دوباره')}
              </button>
            )}
          </div>
        )}
        <small dir="ltr">
          {cfg.size} × {cfg.size}
        </small>
      </div>
      <div className="tabs">
        {[SlidersHorizontal, CodeXml, PanelsTopLeft].map((Symbol, i) => (
          <button
            key={i}
            className={tab === i ? 'active' : ''}
            onClick={() => set(i)}
          >
            <Symbol size={15} />
            {tabs[i]}
          </button>
        ))}
      </div>
      <div className="editarea" key={tab}>
        {tab === 0 ? (
          <Customize share={share} />
        ) : tab === 1 ? (
          <Code src={src} icon={icon} />
        ) : (
          <Playground src={src} />
        )}
      </div>
      <div className="foot">
        <div className="flexline">
          <button
            className="boxed"
            title={t('Reset all', 'بازنشانی')}
            onClick={() => change(defaults)}
          >
            <RotateCcw size={17} />
          </button>
          <button
            className="boxed"
            title="Copy SVG (C)"
            onClick={() => copy(src)}
          >
            <Copy size={17} />
          </button>
          <div className="split">
            <button onClick={download}>
              <Download size={17} />
              {count > 1
                ? `${t('Download', 'دانلود')} ${count} · ZIP`
                : t('Download ', 'دانلود ') + format}
            </button>
            <button
              aria-label="Export options"
              title={t('Export options', 'گزینه‌های خروجی')}
              onClick={() => modal('export')}
            >
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
export function ExportSettings({
  o,
  change,
  src,
  download,
  count,
}: {
  o: Options
  change: (v: Options) => void
  src: string
  download: () => void
  count: number
}) {
  const t = useText(),
    { cfg, change: patch } = useStudio(),
    { notify } = useContext(Locale),
    set = (v: Partial<Options>) => change({ ...o, ...v })
  return (
    <section>
      <div className="wrap">
        {[
          ...formats,
          ...(document
            .createElement('canvas')
            .toDataURL('image/avif')
            .startsWith('data:image/avif')
            ? ['AVIF']
            : []),
        ].map((format) => (
          <button
            key={format}
            className={'chip ' + (format === o.format ? 'on' : '')}
            onClick={() => set({ format })}
          >
            {format}
          </button>
        ))}
      </div>
      <div className="row">
        {t('Scale', 'مقیاس')}
        <div className="wrap">
          {[1, 2, 3, 4].map((scale) => (
            <button
              key={scale}
              className={'chip ' + (o.scale === scale ? 'on' : '')}
              onClick={() => set({ scale })}
            >
              {scale}×
            </button>
          ))}
        </div>
      </div>
      <Slider
        title={t('Quality', 'کیفیت')}
        value={o.quality}
        set={(quality) => set({ quality })}
        reset={90}
        unit="%"
      />
      {o.format === 'WebP' && (
        <label className="row toggle">
          Lossless
          <input
            type="checkbox"
            checked={o.lossless}
            onChange={() => set({ lossless: !o.lossless })}
          />
        </label>
      )}
      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={o.solid}
            onChange={() => set({ solid: !o.solid })}
          />{' '}
          {t('Solid bitmap background', 'زمینه رنگی تصویر')}
        </label>
        <input
          type="color"
          value={cfg.bg}
          onChange={(e) => patch({ bg: e.target.value })}
        />
      </div>
      <label>
        {t('File name', 'نام فایل')} · {'{set} {name} {size}'}
        <input
          dir="ltr"
          value={o.pattern}
          onChange={(e) => set({ pattern: e.target.value })}
        />
      </label>
      <button
        className="boxed wide"
        onClick={async () => {
          try {
            notify((await imageCopy(src, cfg, o)) + ' ✓')
          } catch {
            notify(t('Clipboard not available', 'کلیپ‌بورد در دسترس نیست'))
          }
        }}
      >
        <Picture size={17} />
        {t('Copy as image', 'کپی تصویر')}
      </button>
      <button className="primary" onClick={download}>
        <Download size={18} />
        {t('Download', 'دانلود')} {o.format} · {count}
      </button>
    </section>
  )
}
export function Detail({
  icon,
  src,
  pack,
  items,
  choose,
  download,
}: {
  icon: Icon
  src: string
  pack?: Pack
  items: Icon[]
  choose: Pick
  download: () => void
}) {
  const t = useText(),
    c = useStudio((s) => s.cfg)
  const base = (name: string) =>
    name
      .replace(/^(round|sharp|twotone|baseline|outline)-/, '')
      .replace(
        /-(?:16|20|24|28|32|outline|line|solid|fill|light|regular|bold|duotone|thin|sharp|rounded|mini|micro).*$/,
        '',
      )
  const target = base(icon.name),
    same = items
      .filter(
        (a) =>
          a.id !== icon.id &&
          (base(a.name) === target ||
            icon.tags.includes(base(a.name)) ||
            a.tags.includes(target)),
      )
      .sort((a, b) => Number(b.set === icon.set) - Number(a.set === icon.set))
  return (
    <>
      <section>
        <div className="pair">
          {['#090B10', '#fafafa'].map((background) => (
            <div key={background} style={{ background }}>
              <img width={100} src={uri(src)} />
            </div>
          ))}
        </div>
        <div className="row">
          {[12, 16, 24, 32, 48, 64].map((size) => (
            <img key={size} width={size} alt={size + 'px'} src={uri(src)} />
          ))}
        </div>
        <div className="row">
          <a href={pack?.author.url} rel="noreferrer" target="_blank">
            {pack?.name} <ExternalLink size={13} />
          </a>
          <a href={pack?.license.url} rel="noreferrer" target="_blank">
            {pack?.license.title}
          </a>
        </div>
        <button className="primary" onClick={download}>
          <Download size={16} />
          {t('Download', 'دانلود')}
        </button>
        <strong>{t('Compare styles & sets', 'مقایسه سبک و مجموعه')}</strong>
        <div className="similar">
          {(same.length
            ? same
            : items.filter((x) => x.category === icon.category).slice(0, 12)
          ).map((x) => (
            <button title={x.id} key={x.id} onClick={() => choose(x)}>
              <CatalogIcon icon={x} size={30} c={c} />
              {x.set} · {x.style}
            </button>
          ))}
        </div>
      </section>
      <Code src={src} icon={icon} />
    </>
  )
}
