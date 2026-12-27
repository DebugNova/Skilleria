import type {MetadataRoute} from 'next'
// Lets a phone keep Skilleria on its home screen and open it without browser bars, in the same frame a store app would use.
export default function manifest():MetadataRoute.Manifest{
  return {
    id:'/',name:'Skilleria',short_name:'Skilleria',start_url:'/',scope:'/',display:'standalone',
    background_color:'#08080a',theme_color:'#08080a',
    icons:[
      {src:'/app/icon-192.png',sizes:'192x192',type:'image/png'},
      {src:'/app/icon-512.png',sizes:'512x512',type:'image/png'},
      {src:'/app/icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}
    ]
  }
}
