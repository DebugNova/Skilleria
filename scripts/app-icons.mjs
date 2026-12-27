// Draws the installable-app icons from the founders' mark. Run again only if the mark changes: node scripts/app-icons.mjs
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
import {blades} from '../src/components/brand-paths.ts'
const half=blades.map(d=>`<path d="${d}"/>`).join('')
// The mark fills 58% of the height, inside the circle Android may crop to.
const icon=size=>{
  const k=size*.58/380
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#08080a"/>
    <g fill="#fff" transform="translate(${(size-268*k)/2} ${(size-380*k)/2}) scale(${k})">${half}<g transform="rotate(180 134 190)">${half}</g></g></svg>`)
}
mkdirSync('public/app',{recursive:true})
for(const [name,size] of [['icon-192',192],['icon-512',512],['apple-180',180]])await sharp(icon(size)).png({palette:true,compressionLevel:9}).toFile(`public/app/${name}.png`)
