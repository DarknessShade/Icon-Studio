const synonyms = {
  خانه: 'home',
  منزل: 'house',
  جستجو: 'search',
  جست‌وجو: 'search',
  تنظیمات: 'settings',
  کاربر: 'user',
  پیکان: 'arrow',
  فلش: 'arrow',
  قلب: 'heart',
  ستاره: 'star',
  عکس: 'image',
  دوربین: 'camera',
  زنگ: 'bell',
  تلفن: 'phone',
  کتاب: 'book',
  قفل: 'lock',
  پیام: 'message',
  زمان: 'clock',
  ساعت: 'clock',
  ابر: 'cloud',
  نقشه: 'map',
  ایمیل: 'mail',
  دانلود: 'download',
  موسیقی: 'music',
  فایل: 'file',
  پوشه: 'folder',
  ماشین: 'car',
  افزودن: 'plus',
  حذف: 'trash',
  چشم: 'eye',
  سبد: 'cart',
  خورشید: 'sun',
  ماه: 'moon',
  راست: 'right',
  چپ: 'left',
  بالا: 'up',
  پایین: 'down',
}
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0,
    j = 0,
    n = 0
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
    } else {
      if (++n > 1) return false
      if (a.length === b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) {
        i += 2
        j += 2
      } else {
        if (a.length >= b.length) i++
        if (a.length <= b.length) j++
      }
    }
  }
  return true
}
let items = []
onmessage = ({ data: d }) => {
  if (d.items) {
    items = d.items.map((x) => ({
      ...x,
      text: [x.name, ...x.tags, x.category, x.set, x.style]
        .join(' ')
        .toLowerCase(),
    }))
    return
  }
  const words = d.query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map((x) => (Object.hasOwn(synonyms, x) ? synonyms[x] : x)),
    q = words.join('-'),
    ids = d.ids && new Map(d.ids.map((x, i) => [x, i]))
  let hint = ''
  const out = []
  items.forEach((x, i) => {
    if (
      (ids && !ids.has(x.id)) ||
      (d.sets.length && !d.sets.includes(x.set)) ||
      (d.style && x.style !== d.style) ||
      (d.cat && x.category !== d.cat) ||
      (d.tag && !x.tags.includes(d.tag))
    )
      return
    let score = !q
      ? 0
      : x.name === q
        ? 0
        : x.name.startsWith(q + '-')
          ? 1
          : x.name.startsWith(q)
            ? 2
            : words.every((w) => x.text.includes(w))
              ? 3
              : 4
    if (score === 4) {
      if (q.length < 3 || !x.name.split('-').some((p) => near(p, q))) return
      if (!hint) hint = x.name
    }
    out.push([i, score])
  })
  out.sort(([a, s], [b, t]) =>
    d.sort === 'A–Z'
      ? items[a].name.localeCompare(items[b].name)
      : d.sort === 'Icon set'
        ? items[a].set.localeCompare(items[b].set)
        : d.sort === 'Newest'
          ? items[b].updated - items[a].updated
          : s - t || (ids ? ids.get(items[a].id) - ids.get(items[b].id) : 0),
  )
  postMessage({
    list: out.map((x) => x[0]),
    hint: out[0]?.[1] === 4 ? hint : '',
    q,
  })
}
