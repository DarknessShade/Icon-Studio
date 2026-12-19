import JSZip from 'jszip'
import { assetPath, svg, paths, uri, type Icon, type Config, type Pack } from './studio'
import { base64, generate } from './code'
export const formats = [
  'SVG',
  'PNG',
  'WebP',
  'JPG',
  'ICO',
  'PDF',
  'Android XML',
  'Base64',
  'Multi-size',
  'ICNS PNG',
  'Sprite',
  'Icon font',
]
export const options = {
  format: 'SVG',
  scale: 1,
  quality: 90,
  solid: false,
  lossless: false,
  pattern: '{set}-{name}',
}
export type Options = typeof options
export function save(data: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
async function render(src: string, n: number, bg?: string) {
  const im = new Image()
  im.src = uri(src)
  await im.decode()
  const canvas = document.createElement('canvas')
  canvas.width = n
  canvas.height = n
  const ctx = canvas.getContext('2d')!
  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, n, n)
  }
  ctx.drawImage(im, 0, 0, n, n)
  return ctx
}
async function raster(src: string, n: number, c: Config, o: Options) {
  const ctx = await render(
      src,
      n,
      o.solid ? c.bg : o.format === 'JPG' ? '#fff' : undefined,
    ),
    mime =
      o.format === 'JPG'
        ? 'image/jpeg'
        : o.format === 'WebP'
          ? 'image/webp'
          : o.format === 'AVIF'
            ? 'image/avif'
            : 'image/png'
  if (o.format === 'WebP' && o.lossless) {
    const { default: encode } = await import('@jsquash/webp/encode.js')
    return new Blob(
      [
        await encode(ctx.getImageData(0, 0, n, n), {
          lossless: 1,
          quality: o.quality,
        }),
      ],
      { type: mime },
    )
  }
  return new Promise<Blob>((resolve, reject) =>
    ctx.canvas.toBlob(
      (b) =>
        b?.type === mime
          ? resolve(b)
          : reject(Error('Image format unavailable')),
      mime,
      o.quality / 100,
    ),
  )
}
export async function imageCopy(src: string, c: Config, o: Options) {
  const type =
    o.format === 'WebP' && ClipboardItem.supports?.('image/webp')
      ? 'image/webp'
      : 'image/png'
  await navigator.clipboard.write([
    new ClipboardItem({
      [type]: raster(src, c.size * o.scale, c, {
        ...o,
        format: type === 'image/png' ? 'PNG' : 'WebP',
      }),
    }),
  ])
  return type
}
// Follow exterior and interior alpha contours clockwise, keeping counters intact.
async function outline(src: string) {
  const n = 256,
    data = (await render(src, n)).getImageData(0, 0, n, n).data,
    edges = new Map<number, number[]>(),
    stride = n + 1
  function add(a: number, b: number) {
    const other = edges.get(b)
    if (other?.includes(a)) {
      other.splice(other.indexOf(a), 1)
      if (!other.length) edges.delete(b)
    } else edges.set(a, [...(edges.get(a) || []), b])
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (data[(y * n + x) * 4 + 3] > 64) {
        const i = y * stride + x
        add(i, i + 1)
        add(i + 1, i + stride + 1)
        add(i + stride + 1, i + stride)
        add(i + stride, i)
      }
  let d = ''
  while (edges.size) {
    const start = edges.keys().next().value!,
      pt = (j: number) =>
        `${(j % stride) * 4} ${1024 - 4 * Math.floor(j / stride)}`
    let i = start,
      dir = 0
    d += 'M' + pt(i)
    do {
      const arr = edges.get(i)!
      const next = arr.pop()!
      if (!arr.length) edges.delete(i)
      if (dir && next - i !== dir) d += 'L' + pt(i)
      dir = next - i
      i = next
    } while (i !== start)
    d += 'Z'
  }
  return d
}
export function credits(icons: Icon[], packs: Pack[]) {
  return (
    [...new Set(icons.map((x) => x.set))]
      .map((k) => {
        const p = packs.find((a) => a.set === k)
        return p
          ? `${p.name} — ${p.author.name}\n${p.author.url}\n${p.license.title} ${p.license.url || ''}`
          : 'User-provided SVG'
      })
      .join('\n\n') +
    '\n\nDistributed with modifications via Icon Studio. Source data: Iconify.'
  )
}
export async function exportIcons(
  icons: Icon[],
  c: Config,
  o: Options,
  packs: Pack[],
) {
  const zip = new JSZip(),
    f = o.format,
    multi = ['Multi-size', 'ICNS PNG'].includes(f),
    batch = multi || icons.length > 1 || f === 'Icon font' || f === 'Sprite',
    names = new Set<string>()
  let sprite = '',
    fontShapes = '',
    css = `@font-face{font-family:IconStudio;src:url('icon-studio.woff2') format('woff2'),url('icon-studio.ttf') format('truetype')}\n`
  function add(name: string, b: Blob) {
    if (batch) zip.file(name, b)
    else save(b, name)
  }
  for (const [i, icon] of icons.entries()) {
    const src = svg(await paths(icon), c, 'studio' + i),
      size = c.size * o.scale
    let name = (o.pattern || '{name}')
      .replaceAll('{set}', icon.set)
      .replaceAll('{name}', icon.name)
      .replaceAll('{size}', String(c.size))
      .replace(/[^\w-]/g, '_')
    while (names.has(name)) name += '_' + i
    names.add(name)
    if (f === 'Sprite') {
      sprite += `<symbol viewBox="0 0 24 24" id="${name}">${src.slice(src.indexOf('>') + 1, -6)}</symbol>\n`
      continue
    }
    if (f === 'Icon font') {
      const code = (57344 + i).toString(16)
      fontShapes += `<glyph glyph-name="i${i}" unicode="&#x${code};" horiz-adv-x="1024" d="${await outline(src)}"/>`
      css += `.i-${name}:before{font-family:IconStudio;content:"\\${code}"}\n`
      continue
    }
    if (multi) {
      for (const n of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) {
        if (f === 'ICNS PNG' && [24, 48].includes(n)) continue
        const b = await raster(src, n, c, { ...o, format: 'PNG' })
        if (f === 'Multi-size') add(`${name}/${n}.png`, b)
        else {
          if (n < 1024) add(`${name}.iconset/icon_${n}x${n}.png`, b)
          if (n >= 32 && n !== 128)
            add(`${name}.iconset/icon_${n / 2}x${n / 2}@2x.png`, b)
        }
      }
      continue
    }
    if (f === 'SVG')
      add(name + '.svg', new Blob([src], { type: 'image/svg+xml' }))
    else if (f === 'Base64') add(name + '.txt', new Blob([base64(src)]))
    else if (f === 'Android XML')
      add(
        name + '.xml',
        new Blob([generate(src, c, icon, f)], { type: 'application/xml' }),
      )
    else if (f === 'PDF') {
      const { jsPDF } = await import('jspdf'),
        pdf = new jsPDF({ unit: 'pt', format: [size, size] })
      pdf.addImage(
        (await render(src, Math.min(2048, size * 4))).canvas,
        'PNG',
        0,
        0,
        size,
        size,
      )
      add(name + '.pdf', pdf.output('blob'))
    } else if (f === 'ICO') {
      const n = Math.min(256, size),
        png = await raster(src, n, c, o),
        header = new Uint8Array(22)
      header.set([0, 0, 1, 0, 1, 0, n, n, 0, 0, 1, 0, 32, 0])
      const view = new DataView(header.buffer)
      view.setUint32(14, png.size, true)
      view.setUint32(18, 22, true)
      add(name + '.ico', new Blob([header, png], { type: 'image/x-icon' }))
    } else add(name + '.' + f.toLowerCase(), await raster(src, size, c, o))
  }
  if (f === 'Sprite')
    zip.file(
      'sprite.svg',
      `<svg xmlns="http://www.w3.org/2000/svg">${sprite}</svg>`,
    )
  if (f === 'Icon font') {
    const { createFont, woff2 } = await import('fonteditor-core')
    await woff2.init(assetPath('woff2.wasm'))
    const font = createFont(
      `<svg xmlns="http://www.w3.org/2000/svg"><defs><font id="IconStudio" horiz-adv-x="1024"><font-face font-family="IconStudio" units-per-em="1024" ascent="1024" descent="0"/>${fontShapes}</font></defs></svg>`,
      { type: 'svg' },
    )
    for (const type of ['ttf', 'woff2'] as const)
      zip.file('icon-studio.' + type, font.write({ type }) as ArrayBuffer)
    zip.file('icon-studio.css', css)
  }
  if (batch) {
    zip.file('LICENSES/credits.txt', credits(icons, packs))
    save(
      await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }),
      'Icon-Studio.zip',
    )
  }
}
