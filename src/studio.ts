import { formatHex, formatRgb, formatHsl, hsv, oklch, parse } from 'culori'
import { create } from 'zustand'
import DOMPurify from 'dompurify'
export const baseUrl = import.meta.env.BASE_URL
export const assetPath = (path: string) => `${baseUrl}${path.split('/').filter(Boolean).join('/')}`
export const routePath = () =>
  location.pathname.startsWith(baseUrl)
    ? location.pathname.slice(baseUrl.length)
    : location.pathname.slice(1)
export type Icon = {
  id: string
  set: string
  name: string
  style: string
  tags: string[]
  category: string
  file: string
  raw?: string[]
}
export type Pack = {
  set: string
  name: string
  count: number
  license: { title: string; url: string }
  author: { name: string; url: string }
}
export const defaults = {
  color: '#00E5FF',
  alpha: 100,
  size: 24,
  width: 2,
  fill: '#008DFF',
  filled: false,
  bg: '#16242E',
  bgEnd: '#28618B',
  bgGradient: 'None',
  background: false,
  radius: 5,
  pad: 0,
  rotation: 0,
  tiltX: 0,
  tiltY: 0,
  perspective: 700,
  depth: 0,
  depthAngle: 45,
  x: false,
  y: false,
  cap: 'round',
  join: 'round',
  dash: 0,
  offset: 0,
  current: false,
  gradient: 'None',
  angle: 45,
  stops: [
    { p: 0, c: '#00E5FF' },
    { p: 100, c: '#8466FF' },
  ],
  shadow: false,
  dx: 0,
  dy: 1,
  blur: 1,
  shade: '#00E5FF',
  animation: 'None',
  speed: 2,
  dimensions: true,
  all: true,
}
export type Config = typeof defaults
export const safe = (input: Config) => {
  const result = { ...defaults }
  for (const k of Object.keys(defaults) as (keyof Config)[]) {
    const v = input?.[k]
    if (typeof v !== typeof defaults[k]) continue
    if (
      typeof v === 'string' &&
      String(defaults[k]).startsWith('#') &&
      !/^#[0-9a-f]{6}$/i.test(v)
    )
      continue
    if (k === 'size' && (!Number.isInteger(v) || Number(v) < 8)) continue
    if (typeof v === 'string' && !/^[#a-zA-Z0-9 ]{1,24}$/.test(v)) continue
    if (typeof v === 'number' && !Number.isFinite(v)) continue
    if (k === 'perspective' && (Number(v) < 100 || Number(v) > 5000)) continue
    if (typeof v === 'number' && k !== 'perspective' && Math.abs(v) > 512)
      continue
    if (
      k === 'stops' &&
      (!Array.isArray(v) ||
        v.length < 2 ||
        v.length > 5 ||
        !v.every(
          (o) => o && typeof o.p === 'number' && /^#[\da-f]{6}$/i.test(o.c),
        ))
    )
      continue
    Object.assign(result, { [k]: v })
  }
  return result
}
function initial() {
  try {
    return safe(JSON.parse(decodeURIComponent(location.hash.slice(1))))
  } catch {
    return defaults
  }
}
export const useStudio = create<{
  cfg: Config
  change: (v: Partial<Config>) => void
}>((set) => ({
  cfg: initial(),
  change: (v) => set((s) => ({ cfg: { ...s.cfg, ...v } })),
}))
export function channels(value: string) {
  const c = hsv(value)!
  return [c.h || 0, c.s * 100, c.v * 100]
}
export const toHex = ([h, s, v]: number[]): string =>
  (
    formatHex({ mode: 'hsv', h, s: s / 100, v: v / 100 }) || '#000000'
  ).toUpperCase()
export function describe(value: string, mode: string) {
  const c = oklch(value)!
  return mode === 'RGB'
    ? formatRgb(value)
    : mode === 'HSL'
      ? formatHsl(value)
      : mode === 'HSB'
        ? 'hsb(' + channels(value).map(Math.round).join(', ') + ')'
        : mode === 'OKLCH'
          ? `oklch(${c.l.toFixed(4)} ${c.c.toFixed(4)} ${(c.h || 0).toFixed(2)})`
          : value
}
export function interpret(value: string) {
  const nums = value.match(/[\d.]+/g)
  if (/^hsb/i.test(value) && nums?.length === 3) return toHex(nums.map(Number))
  const c = parse(value)
  return c && formatHex(c)?.toUpperCase()
}
const cache = new Map<string, Promise<Record<string, string[]>>>()
export async function paths(icon: Icon) {
  if (icon.raw) return icon.raw
  if (!cache.has(icon.file))
    cache.set(
      icon.file,
      fetch(assetPath('icons/' + icon.file + '.pack'))
        .then(async (r) => {
          if (!r.ok || !r.body) throw new Error('Icon chunk unavailable')
          if (!('DecompressionStream' in window))
            throw new Error('This browser does not support gzip decompression')
          const stream = r.body.pipeThrough(new DecompressionStream('gzip'))
          return new Response(stream).json()
        })
        .catch((e) => {
          cache.delete(icon.file)
          throw e
        }),
    )
  return (await cache.get(icon.file)!)[icon.name]
}
export const uri = (svg: string) =>
  'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
export function svg(raw: string[], c: Config, uid = 'studio', grid = false) {
  const [vx, vy, w, h] = raw[0].split(/[ ,]+/).map(Number),
    s = 24 / Math.max(w, h),
    paint = c.current ? 'currentColor' : c.color,
    grad = c.gradient !== 'None',
    ink = grad ? `url(#${uid})` : paint
  const kind = c.gradient === 'Radial' ? 'radialGradient' : 'linearGradient'
  const coords =
    kind === 'linearGradient'
      ? `x1="${vx}" y1="${vy + h / 2}" x2="${vx + w}" y2="${vy + h / 2}" gradientTransform="rotate(${c.angle} ${vx + w / 2} ${vy + h / 2})"`
      : `cx="${vx + w / 2}" cy="${vy + h / 2}" r="${Math.max(w, h) / 2}"`
  const bgKind = c.bgGradient === 'Linear' ? 'linearGradient' : 'radialGradient'
  const bgGrad = c.background && c.bgGradient !== 'None'
  const backdrop = bgGrad
    ? `<defs><${bgKind} id="${uid}Bg" ${bgKind === 'linearGradient' ? `gradientTransform="rotate(${c.angle} .5 .5)"` : ''}><stop stop-color="${c.bg}"/><stop offset="1" stop-color="${c.bgEnd}"/></${bgKind}></defs>`
    : ''
  const gradient = grad
    ? `<defs><${kind} id="${uid}" gradientUnits="userSpaceOnUse" ${coords}>${[
        ...c.stops,
      ]
        .sort((a, b) => a.p - b.p)
        .map((o) => `<stop offset="${o.p}%" stop-color="${o.c}"/>`)
        .join('')}</${kind}></defs>`
    : ''
  const stroke = raw[1].includes('stroke="currentColor"')
  const inside = c.filled && !grad ? c.fill : ink
  const body = raw[1]
    .replaceAll('fill="currentColor"', `fill="${inside}"`)
    .replaceAll('currentColor', ink)
    .replace(
      /stroke-width="[\d.]+"/g,
      `stroke-width="${+(c.width / s).toFixed(4)}"`,
    )
    .replace(/stroke-linecap="\w+"/g, `stroke-linecap="${c.cap}"`)
    .replace(/stroke-linejoin="\w+"/g, `stroke-linejoin="${c.join}"`)
    .replace(/fill="none"/g, c.filled ? `fill="${c.fill}"` : 'fill="none"')
  const depth = Math.max(0, Math.min(12, Math.round(c.depth)))
  const sideColor = '#' +
    c.color.slice(1).match(/.{2}/g)!.map((channel) =>
      Math.round(parseInt(channel, 16) * 0.38).toString(16).padStart(2, '0'),
    ).join('')
  const sideBody = body.replaceAll(ink, sideColor).replaceAll(c.fill, sideColor)
  const radians = (c.depthAngle * Math.PI) / 180
  const extrusion = Array.from({ length: depth }, (_, i) => {
    const step = i + 1
    const dx = ((Math.cos(radians) * step) / s).toFixed(3)
    const dy = ((Math.sin(radians) * step) / s).toFixed(3)
    return `<g transform="translate(${dx} ${dy})">${sideBody}</g>`
  }).join('')
  const anim: Record<string, string> = {
    Spin: 'to{transform:rotate(360deg)}',
    Pulse: '50%{opacity:.25}',
    Bounce: '50%{transform:translateY(-10%)}',
    Shake: '25%{transform:translateX(-6%)}75%{transform:translateX(6%)}',
    Draw: 'from{stroke-dashoffset:100}to{stroke-dashoffset:0}',
  }
  const motion = Object.hasOwn(anim, c.animation)
    ? `<style>@keyframes a${uid}{${anim[c.animation]}}.a${uid}{transform-origin:center;animation:a${uid} ${c.speed}s ease-in-out infinite;${c.animation === 'Draw' ? 'stroke-dasharray:100' : ''}}</style>`
    : ''
  const scale = 1 - c.pad / 12,
    trans = `translate(12 12) rotate(${c.rotation}) scale(${(c.x ? -1 : 1) * scale * s} ${(c.y ? -1 : 1) * scale * s}) translate(${-vx - w / 2} ${-vy - h / 2})`
  const effect = c.shadow
    ? ` style="filter:drop-shadow(${c.dx}px ${c.dy}px ${c.blur}px ${c.shade})"`
    : ''
  const size =
    c.dimensions || grid ? ` width="${c.size}" height="${c.size}"` : ''
  const normalized = `<svg xmlns="http://www.w3.org/2000/svg"${size} viewBox="0 0 24 24"${c.current ? '' : ` color="${c.color}"`}>${gradient}${backdrop}${motion}${c.background ? `<rect width="24" height="24" rx="${c.radius}" fill="${bgGrad ? `url(#${uid}Bg)` : c.bg}"/>` : ''}<g${motion ? ` class="a${uid}"` : ''}${effect}${c.alpha !== 100 ? ` opacity="${c.alpha / 100}"` : ''}><g${trans === 'translate(12 12) rotate(0) scale(1 1) translate(-12 -12)' ? '' : ` transform="${trans}"`}${c.dash ? ` stroke-dasharray="${c.dash / s}" stroke-dashoffset="${c.offset / s}"` : ''} fill="${stroke ? (c.filled ? c.fill : 'none') : inside}">${extrusion}${body}</g></g></svg>`
  return !motion && !effect && c.alpha === 100
    ? normalized.replace('<g><g', '<g').replace('</g></g></svg>', '</g></svg>')
    : normalized
}
export function upload(input: string): Icon {
  if (input.length > 1000000) throw Error('SVG exceeds 1 MB')
  const clean = DOMPurify.sanitize(input, {
    USE_PROFILES: { svg: true },
    FORBID_TAGS: [
      'style',
      'use',
      'image',
      'a',
      'script',
      'foreignObject',
      'animate',
      'set',
    ],
    FORBID_ATTR: ['style', 'href', 'xlink:href'],
  })
  const node = new DOMParser().parseFromString(
    clean,
    'image/svg+xml',
  ).documentElement
  if (
    node.localName !== 'svg' ||
    !node.querySelector('path,circle,rect,polygon,line,polyline,ellipse') ||
    /url\((?!#)/i.test(clean)
  )
    throw Error('Invalid SVG')
  const view =
    node.getAttribute('viewBox') ||
    `0 0 ${parseFloat(node.getAttribute('width') || '24')} ${parseFloat(node.getAttribute('height') || '24')}`
  const box = view.split(/[ ,]+/).map(Number)
  if (
    box.length !== 4 ||
    !box.every(Number.isFinite) ||
    Math.min(...box.slice(2)) <= 0
  )
    throw Error('Invalid viewBox')
  for (const key of ['width', 'height', 'viewBox', 'xmlns'])
    node.removeAttribute(key)
  const body = node.outerHTML
    .replace(/^<svg/, '<g')
    .replace(/<\/svg>$/, '</g>')
    .replace(/(fill|stroke)="(?!none|url)[^"]+"/g, '$1="currentColor"')
  return {
    id: 'custom:' + Date.now(),
    set: 'custom',
    name: 'custom-' + Date.now().toString().slice(-5),
    style: 'custom',
    tags: [],
    category: 'UI',
    file: '',
    raw: [view, body],
  }
}
