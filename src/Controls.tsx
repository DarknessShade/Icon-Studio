import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Copy,
  Minus,
  Plus,
  Pipette,
  RotateCcw,
  X,
  FlipHorizontal,
  FlipVertical,
  Bookmark,
  FolderOpen,
  Link2,
} from 'lucide-react'
import {
  channels,
  defaults,
  describe,
  interpret,
  safe,
  toHex,
  useStudio,
  type Config,
} from './studio'
export const Locale = createContext({
  fa: false,
  toast: '',
  notify: (_s: string) => {},
})
export function useText() {
  const { fa } = useContext(Locale)
  return (en: string, faText: string) => (fa ? faText : en)
}
export function useSaved<T>(key: string, fallback: T) {
  const [v, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {}
  }, [v, key])
  return [v, set] as const
}
export function useCopy() {
  const { notify } = useContext(Locale),
    t = useText()
  return async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      notify(t('Copied to clipboard', 'کپی شد'))
    } catch {
      notify(t('Clipboard access denied', 'دسترسی به کلیپ‌بورد رد شد'))
    }
  }
}
export function Select({
  value,
  options,
  onChange,
  label,
}: {
  value: string
  options: string[]
  onChange: (v: string) => void
  label?: string
}) {
  return (
    <label className="select">
      <select
        aria-label={label || value}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </label>
  )
}
export function Slider({
  title,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  set,
  reset = 0,
  track,
  compact = false,
}: {
  title: string
  value: number
  min?: number
  max?: number
  step?: number
  unit?: string
  set: (n: number) => void
  reset?: number
  track?: string
  compact?: boolean
}) {
  const [drag, setDrag] = useState(false),
    [draft, setDraft] = useState<string | null>(null),
    pct = ((value - min) / (max - min)) * 100
  const put = (n: number) => set(+Math.max(min, Math.min(max, n)).toFixed(2))
  const bar = (
    <div
      className={'bar ' + (track ? 'colored' : '')}
      style={{
        background:
          track ||
          `linear-gradient(to right,var(--a) ${pct}%, var(--line2) ${pct}%)`,
      }}
    >
      <input
        aria-label={title}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => put(+e.target.value)}
        onPointerDown={() => setDrag(true)}
        onLostPointerCapture={() => setDrag(false)}
        onPointerUp={() => setDrag(false)}
        onBlur={() => setDrag(false)}
      />
      {drag && (
        <output style={{ left: `clamp(12px, ${pct}%, calc(100% - 12px))` }}>
          {+value.toFixed(2)}
          {unit}
        </output>
      )}
    </div>
  )
  return (
    <div
      className={'slider ' + (compact ? 'compact' : '')}
      onDoubleClick={() => put(reset)}
    >
      <div className="row">
        <span>{title}</span>
        {compact && bar}
        <div className="numeric" dir="ltr">
          <button aria-label={title + ' −'} onClick={() => put(value - step)}>
            <Minus size={12} />
          </button>
          <input
            aria-label={title + ' value'}
            type="number"
            step={step}
            min={min}
            max={max}
            value={draft ?? +value.toFixed(step < 1 ? 2 : 0)}
            onFocus={() => setDraft(String(+value.toFixed(step < 1 ? 2 : 0)))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            onChange={(e) => {
              setDraft(e.target.value)
              if (
                e.target.value &&
                +e.target.value >= min &&
                +e.target.value <= max
              )
                set(+e.target.value)
            }}
            onBlur={() => {
              if (draft) put(+draft)
              setDraft(null)
            }}
          />
          <small>{unit}</small>
          <button aria-label={title + ' +'} onClick={() => put(value + step)}>
            <Plus size={12} />
          </button>
        </div>
      </div>
      {!compact && bar}
    </div>
  )
}
const palette = [
  '#FFFFFF',
  '#9CA3AF',
  '#00E5FF',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#FF505D',
  '#FF922B',
  '#FFD43B',
  '#2BDF90',
  '#000000',
  '#64748B',
  '#06B6D4',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#DC2626',
  '#EA580C',
  '#CA8A04',
  '#16A34A',
  '#E0F2FE',
  '#B6D3FA',
  '#67E8F9',
  '#93C5FD',
  '#C4B5FD',
  '#FDA4CF',
  '#FEA3A3',
  '#FDBA74',
  '#FEF08A',
  '#86EFAC',
  '#111827',
  '#334155',
  '#155E75',
  '#1E40AF',
  '#581C87',
  '#831843',
  '#991B1B',
  '#9A3412',
  '#854D0E',
  '#14532D',
]
export function Color({
  value,
  set,
}: {
  value: string
  set: (v: string) => void
}) {
  const [ext, show] = useState(false),
    [mode, format] = useState('HEX'),
    [draft, edit] = useState<string | null>(null),
    [recent, remember] = useSaved<string[]>('colors', []),
    copy = useCopy(),
    t = useText(),
    { notify } = useContext(Locale)
  const [hsv, update] = useState(channels(value)),
    [h, s, v] = hsv,
    base = toHex([h, 100, 100]),
    text = describe(value, mode) ?? value
  useEffect(() => {
    if (toHex(hsv) !== value.toUpperCase()) update(channels(value))
    const id = setTimeout(
      () =>
        remember((old) =>
          [value, ...old.filter((x) => x !== value)].slice(0, 10),
        ),
      550,
    )
    return () => clearTimeout(id)
  }, [value])
  function change(a: number[]) {
    update(a)
    set(toHex(a))
  }
  function point(e: React.PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect(),
      clamp = (a: number) => Math.max(0, Math.min(100, a * 100))
    change([
      h,
      clamp((e.clientX - r.left) / r.width),
      clamp(1 - (e.clientY - r.top) / r.height),
    ])
  }
  async function sample() {
    const Eye = (
      window as unknown as {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> }
      }
    ).EyeDropper
    if (!Eye) {
      show(true)
      notify(
        t(
          'Use the color picker in this browser',
          'از انتخابگر رنگ استفاده کنید',
        ),
      )
      return
    }
    try {
      set((await new Eye().open()).sRGBHex.toUpperCase())
    } catch {}
  }
  const swatches = (arr: string[]) => (
    <div className="swatches">
      {arr.map((c) => (
        <button
          key={c}
          title={c}
          className={value === c ? 'picked' : ''}
          style={{ background: c }}
          onClick={() => set(c)}
        />
      ))}
    </div>
  )
  return (
    <>
      <div className="flexline" dir="ltr">
        <div className="hex">
          <button
            aria-label="Color picker"
            onClick={() => show(!ext)}
            style={{ background: value }}
          />
          <input
            value={draft ?? text}
            aria-label={mode}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              edit(e.target.value)
              const c = interpret(e.target.value)
              if (c) set(c)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            onBlur={() => edit(null)}
          />
          <button title="Copy color" onClick={() => copy(text)}>
            <Copy size={15} />
          </button>
        </div>
        <button title="Eyedropper" className="boxed" onClick={sample}>
          <Pipette size={17} />
        </button>
      </div>
      {ext && (
        <div className="expanded">
          <div className="row">
            <Select
              value={mode}
              options={['HEX', 'RGB', 'HSL', 'HSB', 'OKLCH']}
              onChange={format}
            />
            <button onClick={() => show(false)}>
              <X size={16} />
            </button>
          </div>
          <div
            className="plane"
            style={{
              background: `linear-gradient(transparent,black),linear-gradient(90deg,white,${base})`,
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              point(e)
            }}
            onPointerMove={point}
          >
            <i style={{ left: s + '%', top: 100 - v + '%' }} />
          </div>
        </div>
      )}
      <Slider
        title={t('Hue', 'فام')}
        compact
        value={h}
        set={(n) => change([n, s || 100, v || 100])}
        reset={186}
        max={360}
        unit="°"
        track="linear-gradient(90deg,#ff3030,#ff0,#00ff32,#00ffff,#0040ff,#f0f,#f00)"
      />
      {ext && (
        <>
          <Slider
            compact
            title={t('Saturation', 'اشباع')}
            value={s}
            set={(n) => change([h, n, v])}
            reset={100}
            unit="%"
            track={`linear-gradient(90deg,${toHex([h, 0, v])},${toHex([h, 100, v])})`}
          />
          <Slider
            compact
            title={t('Brightness', 'روشنایی')}
            value={v}
            set={(n) => change([h, s, n])}
            reset={100}
            unit="%"
            track={`linear-gradient(90deg,black,${toHex([h, s, 100])})`}
          />
        </>
      )}
      <Alpha value={value} />
      {swatches(ext ? palette : palette.slice(0, 10))}
      {ext && (
        <>
          <small>{t('Recent colors', 'رنگ‌های اخیر')}</small>
          {swatches(recent)}
        </>
      )}
    </>
  )
}
function Alpha({ value }: { value: string }) {
  const { cfg, change } = useStudio(),
    t = useText()
  return (
    <Slider
      compact
      value={cfg.alpha}
      title={t('Opacity', 'شفافیت')}
      unit="%"
      reset={100}
      set={(alpha) => change({ alpha })}
      track={`linear-gradient(90deg,transparent,${value}),repeating-conic-gradient(#777 0 25%,#333 0 50%) 0/8px 8px`}
    />
  )
}
export function Customize({ share }: { share: () => void }) {
  const { cfg: c, change: p } = useStudio(),
    t = useText(),
    { notify } = useContext(Locale),
    [target, pick] = useState<'color' | 'fill' | 'bg' | 'shade'>('color'),
    [presets, save] = useSaved<Record<string, Config>>('presets', {}),
    [open, setOpen] = useState(false)
  const range = (
    key: keyof Config,
    title: string,
    max: number,
    min = 0,
    step = 1,
    unit = '',
  ) => (
    <Slider
      value={c[key] as number}
      reset={defaults[key] as number}
      {...{ title, max, min, step, unit }}
      set={(v) => p({ [key]: v })}
    />
  )
  const check = (key: keyof Config, label: string) => (
    <label className="row toggle">
      {label}
      <input
        type="checkbox"
        checked={!!c[key]}
        onChange={() => p({ [key]: !c[key] })}
      />
    </label>
  )
  const choice = (key: keyof Config, label: string, options: string[]) => (
    <div className="row">
      {label}
      <Select
        value={String(c[key])}
        options={options}
        onChange={(v) =>
          p({ [key]: v, ...(key === 'bgGradient' ? { background: true } : {}) })
        }
      />
    </div>
  )
  const preset = useRef<HTMLInputElement>(null)
  return (
    <div className="custom">
      <section>
        <div className="row">
          <button
            title={t('Advanced color picker', 'انتخاب پیشرفته رنگ')}
            onClick={(e) =>
              e.currentTarget
                .closest('section')
                ?.querySelector<HTMLButtonElement>('.hex button')
                ?.click()
            }
          >
            <strong>{t('Color', 'رنگ')}</strong>
            <ChevronDown size={13} />
          </button>
          <label className="pickmode">
            <select
              aria-label="Color target"
              value={target}
              onChange={(e) => {
                const k = e.target.value as typeof target
                pick(k)
                if (k === 'fill') p({ filled: true })
                if (k === 'bg') p({ background: true })
                if (k === 'shade') p({ shadow: true })
              }}
            >
              {['Stroke', 'Fill', 'Background', 'Shadow'].map((x, i) => (
                <option key={x} value={['color', 'fill', 'bg', 'shade'][i]}>
                  {t(x, ['خط', 'داخل', 'زمینه', 'سایه'][i])}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <Color
          value={c[target]}
          set={(v) =>
            p({
              [target]: v,
              current: false,
              ...(target === 'fill'
                ? { filled: true }
                : target === 'bg'
                  ? { background: true }
                  : target === 'shade'
                    ? { shadow: true }
                    : {}),
            })
          }
        />
      </section>
      <section>
        {range('size', t('Size', 'اندازه'), 512, 8, 1, 'px')}
        {range('width', t('Stroke width', 'ضخامت خط'), 4, 0.25, 0.05, 'px')}
        {range('rotation', t('Rotation', 'چرخش'), 360, 0, 1, '°')}
        <div className="row">
          {t('Flip', 'بازتاب')}
          <div className="flexline">
            <button
              title="Horizontal"
              className={'boxed ' + (c.x ? 'on' : '')}
              onClick={() => p({ x: !c.x })}
            >
              <FlipHorizontal size={17} />
            </button>
            <button
              title="Vertical"
              className={'boxed ' + (c.y ? 'on' : '')}
              onClick={() => p({ y: !c.y })}
            >
              <FlipVertical size={17} />
            </button>
          </div>
        </div>
      </section>
      <details>
        <summary>{t('Shape & stroke', 'شکل و خط')}</summary>
        <section>
          <div className="wrap">
            {[12, 16, 20, 24, 32, 48, 64, 96, 128, 256, 512].map((size) => (
              <button className="chip" key={size} onClick={() => p({ size })}>
                {size}
              </button>
            ))}
          </div>
          {range('pad', t('Padding', 'فاصله'), 10, -4, 0.5)}
          {choice('cap', t('Line cap', 'انتهای خط'), [
            'round',
            'butt',
            'square',
          ])}
          {choice('join', t('Join', 'اتصال'), ['round', 'miter', 'bevel'])}
          {range('dash', t('Dash', 'خط‌چین'), 20, 0, 0.25)}
          {range('offset', t('Offset', 'جابجایی'), 30, -30, 0.25)}
          {check('filled', t('Fill outline', 'پر کردن داخل'))}
          {check('current', 'currentColor')}
          {check('dimensions', t('Fixed dimensions', 'ابعاد ثابت'))}
        </section>
      </details>
      <details>
        <summary>{t('3D & depth', 'سه‌بعدی و عمق')}</summary>
        <section>
          <button
            className="chip"
            onClick={() =>
              p({
                tiltX: 16,
                tiltY: -22,
                perspective: 650,
                depth: 5,
                depthAngle: 45,
                shadow: true,
                dx: 1,
                dy: 4,
                blur: 5,
                shade: '#00505A',
              })
            }
          >
            {t('Apply 3D preset', 'اعمال جلوه سه‌بعدی')}
          </button>
          {range('tiltX', t('Tilt X', 'چرخش X'), 60, -60, 1, '°')}
          {range('tiltY', t('Tilt Y', 'چرخش Y'), 60, -60, 1, '°')}
          {range('perspective', t('Perspective', 'پرسپکتیو'), 1600, 250, 25, 'px')}
          {range('depth', t('Extrusion depth', 'عمق برجستگی'), 12, 0, 1, 'px')}
          {range('depthAngle', t('Depth direction', 'جهت عمق'), 360, 0, 1, '°')}
          <button
            className="chip"
            onClick={() =>
              p({
                tiltX: defaults.tiltX,
                tiltY: defaults.tiltY,
                perspective: defaults.perspective,
                depth: defaults.depth,
                depthAngle: defaults.depthAngle,
              })
            }
          >
            {t('Reset 3D', 'بازنشانی سه‌بعدی')}
          </button>
        </section>
      </details>
      <details>
        <summary>{t('Gradient', 'گرادیان')}</summary>
        <section>
          {choice('gradient', t('Gradient', 'گرادیان'), [
            'None',
            'Linear',
            'Radial',
          ])}
          {c.gradient !== 'None' && (
            <>
              <div
                className="gradient"
                style={{
                  background: `linear-gradient(90deg,${[...c.stops]
                    .sort((a, b) => a.p - b.p)
                    .map((o) => o.c + ' ' + o.p + '%')
                    .join(',')})`,
                }}
              />
              {c.stops.map((o, i) => (
                <div className="flexline" key={i}>
                  <input
                    type="color"
                    value={o.c}
                    onChange={(e) =>
                      p({
                        stops: c.stops.map((a) =>
                          a === o ? { ...a, c: e.target.value } : a,
                        ),
                      })
                    }
                  />
                  <Slider
                    compact
                    title={String(i + 1)}
                    value={o.p}
                    set={(v) =>
                      p({
                        stops: c.stops.map((a) =>
                          a === o ? { ...a, p: v } : a,
                        ),
                      })
                    }
                  />
                  {c.stops.length > 2 && (
                    <button
                      onClick={() =>
                        p({ stops: c.stops.filter((a) => a !== o) })
                      }
                    >
                      <Minus size={15} />
                    </button>
                  )}
                </div>
              ))}
              {c.stops.length < 5 && (
                <button
                  className="chip"
                  onClick={() =>
                    p({ stops: [...c.stops, { p: 50, c: c.color }] })
                  }
                >
                  + {t('Color stop', 'رنگ')}
                </button>
              )}
              {range('angle', t('Angle', 'زاویه'), 360)}
            </>
          )}
        </section>
      </details>
      <details>
        <summary>{t('Background & effects', 'زمینه و جلوه‌ها')}</summary>
        <section>
          {check('background', t('Background', 'زمینه'))}
          <div className="wrap">
            {[
              t('Square', 'مربع'),
              t('Rounded', 'گرد'),
              t('Squircle', 'نرم'),
              t('Circle', 'دایره'),
            ].map((v, i) => (
              <button
                className="chip"
                key={v}
                onClick={() =>
                  p({ background: true, radius: [0, 4, 8, 12][i], pad: 3 })
                }
              >
                {v}
              </button>
            ))}
          </div>
          {range('radius', t('Radius', 'شعاع'), 12, 0, 0.5)}
          {choice('bgGradient', t('Background gradient', 'گرادیان پس‌زمینه'), [
            'None',
            'Linear',
            'Radial',
          ])}
          <label className="row">
            {t('Background color', 'رنگ زمینه')}
            <input
              type="color"
              value={c.bg}
              onChange={(e) => p({ background: true, bg: e.target.value })}
            />
          </label>
          {c.bgGradient !== 'None' && (
            <>
              <label className="row">
                {t('End color', 'رنگ دوم')}
                <input
                  type="color"
                  value={c.bgEnd}
                  onChange={(e) =>
                    p({ background: true, bgEnd: e.target.value })
                  }
                />
              </label>
              {range('angle', t('Angle', 'زاویه'), 360)}
            </>
          )}
          {check('shadow', t('Shadow', 'سایه'))}
          <button
            className="chip"
            onClick={() =>
              p({ shadow: true, shade: c.color, dx: 0, dy: 0, blur: 2 })
            }
          >
            {t('Glow', 'درخشش')}
          </button>
          {range('dx', 'X', 10, -10, 0.25)}
          {range('dy', 'Y', 10, -10, 0.25)}
          {range('blur', t('Blur', 'تاری'), 8, 0, 0.25)}
          {choice('animation', t('Animation', 'انیمیشن'), [
            'None',
            'Spin',
            'Bounce',
            'Pulse',
            'Shake',
            'Draw',
          ])}
          {range('speed', t('Duration', 'مدت'), 10, 0.1, 0.1, 's')}
        </section>
      </details>
      <section>
        {check(
          'all',
          t('Apply to all icons on screen', 'اعمال روی همه آیکون‌ها'),
        )}
        <div className="wrap">
          <button className="chip" onClick={() => setOpen(!open)}>
            <Bookmark size={15} />
            {t('Presets', 'الگوها')}
          </button>
          <button className="chip" onClick={share}>
            <Link2 size={15} />
            {t('Share', 'اشتراک')}
          </button>
          <button className="chip" onClick={() => p(defaults)}>
            <RotateCcw size={14} />
            {t('Reset', 'بازنشانی')}
          </button>
        </div>
        {open && (
          <>
            <div className="flexline">
              <input ref={preset} placeholder={t('Preset name', 'نام الگو')} />
              <button
                className="chip"
                onClick={() => {
                  const key = preset.current?.value.trim()
                  if (key) {
                    save({ ...presets, [key]: c })
                    notify(t('Saved', 'ذخیره شد'))
                  }
                }}
              >
                {t('Save', 'ذخیره')}
              </button>
            </div>
            {Object.keys(presets).map((k) => (
              <button
                className="chip"
                key={k}
                onClick={() => p(safe(presets[k]))}
              >
                <FolderOpen size={14} />
                {k}
              </button>
            ))}
          </>
        )}
      </section>
    </div>
  )
}
