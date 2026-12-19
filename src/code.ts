import svgpath from 'svgpath'
import { toPath } from 'svg-points'
import { uri, type Config, type Icon } from './studio'
export const languages = [
  'SVG',
  'Android XML',
  'XML',
  'React TSX',
  'React JSX',
  'Vue 3',
  'Svelte',
  'Angular',
  'Web Component',
  'HTML',
  'Image · Base64',
  'Image · URL',
  'CSS',
  'CSS Mask',
  'CSS ::before',
  'Flutter',
  'SwiftUI',
  'Compose',
  'React Native',
  'Figma',
  'Tailwind',
  'UnoCSS',
  'Iconify',
]
export const base64 = (s: string) =>
  'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)))
export function vectors(s: string, c: Config) {
  const doc = new DOMParser().parseFromString(s, 'image/svg+xml')
  return Array.from(
    doc.querySelectorAll('path,rect,circle,line,polyline,polygon,ellipse'),
  )
    .filter((el) => !el.closest('defs,mask,clipPath'))
    .map((el) => {
      const attr = (n: string, def: string) =>
        el.closest(`[${n}]`)?.getAttribute(n) ?? def
      const color = (n: string) => {
        const val = attr(n, 'none')
        return val === 'none'
          ? '#00000000'
          : /^#[a-f0-9]{6}$/i.test(val)
            ? val
            : c.color
      }
      const params: Record<string, string | number> = {
        type: el.localName,
        x: 0,
        y: 0,
        cx: 0,
        cy: 0,
        x1: 0,
        x2: 0,
        y1: 0,
        y2: 0,
      }
      for (const a of el.attributes)
        params[a.name] = a.name === 'points' ? a.value : parseFloat(a.value)
      const path = svgpath(el.getAttribute('d') || toPath(params))
        .abs()
        .unshort()
        .unarc()
      let scale = 1,
        alpha = 1
      for (let p: Element | null = el; p; p = p.parentElement) {
        const transform = p.getAttribute('transform')
        if (transform) {
          path.transform(transform)
          scale *= Math.abs(
            parseFloat(transform.match(/scale\(([-.\d]+)/)?.[1] || '1'),
          )
        }
        alpha *= Number(p.getAttribute('opacity') ?? 1)
      }
      path.round(4)
      return {
        d: path.toString(),
        path,
        fill: color('fill'),
        stroke: color('stroke'),
        width: +(scale * Number(attr('stroke-width', '1'))).toFixed(3),
        alpha,
        cap: attr('stroke-linecap', 'butt'),
        join: attr('stroke-linejoin', 'miter'),
      }
    })
}
function native(s: string, c: Config, lang: string) {
  const rows = vectors(s, c),
    size = c.size
  if (lang === 'Android XML')
    return `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${size}dp" android:height="${size}dp" android:viewportWidth="24" android:viewportHeight="24">\n${rows.map((r) => `  <path android:pathData="${r.d}" android:fillColor="${r.fill}" android:fillAlpha="${r.alpha}" android:strokeAlpha="${r.alpha}" android:strokeColor="${r.stroke}" android:strokeWidth="${r.width}" android:strokeLineCap="${r.cap}" android:strokeLineJoin="${r.join}"/>`).join('\n')}\n</vector>`
  if (lang === 'Compose') {
    const color = (v: string) =>
      'SolidColor(Color(0x' + (v.length === 7 ? 'FF' : '') + v.slice(1) + '))'
    return `import androidx.compose.ui.graphics.*\nimport androidx.compose.ui.graphics.vector.*\nimport androidx.compose.ui.unit.dp\n\nval StudioIcon = ImageVector.Builder("Studio", ${size}.dp, ${size}.dp, 24f, 24f).apply {\n${rows.map((r) => `  addPath(pathData = PathParser().parsePathString("${r.d}").toNodes(), fill = ${color(r.fill)}, stroke = ${color(r.stroke)}, strokeLineWidth = ${r.width}f, strokeLineCap = StrokeCap.${title(r.cap)}, strokeLineJoin = StrokeJoin.${title(r.join)}, fillAlpha = ${r.alpha}f, strokeAlpha = ${r.alpha}f)`).join('\n')}\n}.build()`
  }
  const swift = (v: string) =>
    'Color(' +
    ['red', 'green', 'blue']
      .map(
        (k, i) => `${k}: ${parseInt(v.slice(1 + i * 2, 3 + i * 2), 16)}/255.0`,
      )
      .join(', ') +
    ')'
  return `import SwiftUI\nstruct StudioIcon: View {\n var body: some View {\n Canvas { ctx, size in\n ctx.scaleBy(x: size.width / 24, y: size.height / 24)\n${rows
    .map((r, i) => {
      const p = 'p' + i
      let code = ` var ${p} = Path()\n ctx.opacity = ${r.alpha}\n`
      r.path.iterate((a, _, x, y) => {
        const pt = (i: number) => `CGPoint(x: ${a[i]}, y: ${a[i + 1]})`
        code +=
          ` ${p}.` +
          (
            {
              M: `move(to: ${pt(1)})`,
              L: `addLine(to: ${pt(1)})`,
              H: `addLine(to: CGPoint(x: ${a[1]}, y: ${y}))`,
              V: `addLine(to: CGPoint(x: ${x}, y: ${a[1]}))`,
              C: `addCurve(to: ${pt(5)}, control1: ${pt(1)}, control2: ${pt(3)})`,
              Q: `addQuadCurve(to: ${pt(3)}, control: ${pt(1)})`,
            } as Record<string, string>
          )[a[0]] +
          '\n'
      })
      return (
        code.replace(/\.undefined/g, '.closeSubpath()') +
        (r.fill.length === 7
          ? ` ctx.fill(${p}, with: .color(${swift(r.fill)}))\n`
          : '') +
        (r.stroke.length === 7
          ? ` ctx.stroke(${p}, with: .color(${swift(r.stroke)}), style: StrokeStyle(lineWidth: ${r.width}, lineCap: .${r.cap}, lineJoin: .${r.join}))`
          : '')
      )
    })
    .join('\n')}\n }.frame(width: ${size}, height: ${size})\n }\n}`
}
const title = (s: string) => s[0].toUpperCase() + s.slice(1)
export function generate(
  src: string,
  c: Config,
  icon: Icon,
  lang: string,
  mode = 'Optimized',
) {
  let depth = 0
  const s =
    mode === 'Pretty'
      ? src
          .replace(/>\s*</g, '>\n<')
          .split('\n')
          .map((l) => {
            if (l.startsWith('</')) depth--
            const line = '  '.repeat(Math.max(0, depth)) + l
            if (!l.startsWith('</') && !l.endsWith('/>') && !l.includes('</'))
              depth++
            return line
          })
          .join('\n')
      : mode === 'Minified'
        ? src
            .replace(/>\s+</g, '><')
            .replace(/\s+\/>/g, '/>')
            .replace(/ color="#[\da-f]+"/gi, '')
        : src
  const url = uri(s),
    dim = c.size + 'px',
    css = `width:${dim}; height:${dim}; display:inline-block;`,
    bg = `background: url("${url}") center / contain no-repeat;`,
    js = JSON.stringify(s).replaceAll('<', '\\u003c')
  switch (lang) {
    case 'Android XML':
    case 'Compose':
    case 'SwiftUI':
      return native(s, c, lang)
    case 'XML':
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + s
    case 'Vue 3':
    case 'Svelte':
      return lang === 'Vue 3'
        ? `<template>\n  <span v-html="icon" />\n</template>\n<script setup>\nconst icon = ${js}\n</script>`
        : `<script>const icon = ${js}</script>\n{@html icon}`
    case 'Angular':
      return `import { Component } from '@angular/core';\n@Component({ selector:'studio-icon', standalone:true, template:'<img [src]="src" alt="${icon.name}">' })\nexport class StudioIcon { src = ${JSON.stringify(base64(s))}; }`
    case 'Web Component':
      return `customElements.define('studio-icon', class extends HTMLElement {\n connectedCallback(){ if(!this.shadowRoot) this.attachShadow({mode:'open'}).innerHTML = ${js}; }\n});`
    case 'Image · Base64':
    case 'Image · URL':
      return `<img alt="${icon.name}" src="${lang.endsWith('URL') ? url : base64(s)}" />`
    case 'CSS':
      return `.icon { ${css} ${bg} }`
    case 'CSS Mask':
      return `.icon { ${css} background:${c.color}; mask: url("${url}") center / contain no-repeat; }`
    case 'CSS ::before':
      return `.icon::before { content:""; ${css} ${bg} }`
    case 'Flutter':
      return `import 'package:flutter_svg/flutter_svg.dart';\nfinal icon = SvgPicture.string(r'''${s}''', width: ${c.size}, height: ${c.size});`
    case 'React Native':
      return `import { SvgXml } from 'react-native-svg';\nexport default function Icon(){ return <SvgXml xml={${js}} width={${c.size}} height={${c.size}} />; }`
    case 'React TSX':
    case 'React JSX':
      return `export default function Icon({size=${c.size}, color="${c.color}", strokeWidth=${c.width}}${lang === 'React TSX' ? ': {size?:number; color?:string; strokeWidth?:number}' : ''}) {\n return (\n${s
        .replace(
          /<svg[^>]*>/,
          '<svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} color={color} viewBox="0 0 24 24">',
        )
        .replaceAll(`"${c.color}"`, '{color}')
        .replace(
          /stroke-width="([\d.]+)"/g,
          (_, w) => `strokeWidth={strokeWidth * ${+w / c.width}}`,
        )
        .replace(/([a-z]+)-([a-z]+)=/g, (_, a, b) => a + title(b) + '=')
        .replace(/class=/g, 'className=')
        .replace(/style="filter:([^"]+)"/g, 'style={{filter:"$1"}}')
        .replace(/<style>(.*?)<\/style>/g, '<style>{`$1`}</style>')}\n );\n}`
    case 'Tailwind':
    case 'UnoCSS':
      return `<span class="inline-block w-[${dim}] h-[${dim}] bg-contain bg-no-repeat" style="background-image:url('${url.replaceAll("'", '%27')}')"></span>`
    case 'Iconify':
      return `import { addIcon } from 'iconify-icon';\naddIcon('studio:${icon.name}', {width:24,height:24,body:${JSON.stringify(s.slice(s.indexOf('>') + 1, -6))}});\n// <iconify-icon icon="studio:${icon.name}" width="${c.size}"></iconify-icon>`
    default:
      return s
  }
}
