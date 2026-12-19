import { readFile, mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

type LocalIcon = { id:string; name:string; set:string; style:string; tags:string[]; category:string; viewBox:string; body:string }
type Pack = { prefix:string; name:string; license:string; license_id:string; license_url:string; url:string; author:string; author_url:string; count:number }
const root=process.cwd(), source=path.join(root,'data/icon-data'), target=path.join(root,'public/icons')
const unpack=async(file:string)=>JSON.parse(gunzipSync(await readFile(file)).toString('utf8'))
async function main(){
 const catalog=await unpack(path.join(source,'catalog.pack')) as Array<[string,string,string,string[],string,string,string]>
 const packs=JSON.parse(await readFile(path.join(source,'licenses.json'),'utf8')) as Pack[]
 await rm(target,{recursive:true,force:true}); await mkdir(target,{recursive:true})
 const index:Record<string,unknown>[]=[]
 const setCounts=new Map<string,number>()
 const prefixes=[...new Set(catalog.map(x=>x[0].split(':')[0]))]
 for(const prefix of prefixes){
  const records=await unpack(path.join(source,'chunks',`${prefix}.pack`)) as LocalIcon[]
  let shard:Record<string,string[]>={},n=0,chunk=0
  for(const icon of records){const name=icon.id.slice(icon.id.indexOf(':')+1),file=`${prefix}-${chunk}`
   index.push({id:icon.id,name,set:prefix,style:icon.style,tags:icon.tags,category:icon.category,file,updated:0})
   shard[name]=[icon.viewBox,icon.body];n++;chunk=Math.floor(n/400)
   if(n%400===0){await writeFile(path.join(target,`${file}.pack`),gzipSync(JSON.stringify(shard),{level:9}));shard={}}
  }
  if(Object.keys(shard).length)await writeFile(path.join(target,`${prefix}-${Math.floor((n-1)/400)}.pack`),gzipSync(JSON.stringify(shard),{level:9}))
  setCounts.set(prefix,n)
 }
 const setInfo=packs.map(p=>({set:p.prefix,name:p.name,count:setCounts.get(p.prefix)||0,license:{title:p.license,url:p.license_url,id:p.license_id},author:{name:p.author,url:p.author_url}})).filter(x=>x.count)
 await writeFile(path.join(target,'sets.json'),JSON.stringify(setInfo))
 const startupNames=['house','search','heart','star','user','settings','bell','mail','camera','image','folder','file','clock','calendar','arrow-left','menu','download','plus','check']
 const byId=new Map(index.map((item)=>[String(item.id),item]))
 const starter=startupNames.map((name)=>byId.get(`lucide:${name}`)).filter(Boolean)
 await writeFile(path.join(target,'starter.json'),JSON.stringify(starter))
 const json=JSON.stringify(index)
 await writeFile(path.join(target,'index.bin'),gzipSync(json,{level:9}))
 const creditText=packs.filter(p=>setCounts.has(p.prefix)).map(p=>`${p.name} (${p.prefix}) — ${setCounts.get(p.prefix)||0} bundled icons\nAuthor: ${p.author} — ${p.author_url}\nLicense: ${p.license} (${p.license_id}) — ${p.license_url}\nSource metadata: https://icon-sets.iconify.design/${p.prefix}/`).join('\n\n')+'\n\nMIT at the project root applies only to original Icon Studio code, not these icon sets, fonts, dependencies, or trademarks. See THIRD_PARTY_NOTICES.md.\n'
 await writeFile(path.join(root,'public/credits.txt'),creditText)
 console.log(`Converted ${index.length.toLocaleString()} icons across ${setInfo.length} collections into ${target}`)
}
void main()
