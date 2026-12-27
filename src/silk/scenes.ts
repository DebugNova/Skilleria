import {base,type Colour,type Ribbon} from './silk'

export const dyes={
  gig:'#e2442b','part-time':'#dd9c1e','full-time':'#0c7a62',contract:'#3049d8',services:'#cf3d7c',freelance:'#2a8fc4',white:'#ececf0'
} as const
export type Dye=keyof typeof dyes
const colour=(hex:string):Colour=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255) as Colour
const ease=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/* What a scene may read each frame. `live` is set by the component that owns the canvas. */
export type Frame={time:number,since:number,step:number,ratio:number,x:number,y:number,calm:boolean,live:{value:number,dye:Dye}}
export type Scene=(f:Frame,memory:Ribbon[])=>Ribbon[]

type Cut=Partial<Ribbon>&{path:number[]}
/* Every curve starts and ends off screen, so the cloth always comes from somewhere and goes somewhere. x is stretched to fit the canvas.
   Each kind of work hangs its own way: a gig is one easy swing, part-time repeats, full-time is the broadest cloth. */
const forms:Record<Exclude<Dye,'white'>,Cut>={
  gig:{path:[.1,1.75,0, -.02,-1.15,0, .52,-1.05,0, 1.5,1.05,0],length:4,width:.62,wave:[.06,1.3,.4],coil:[0,0],twist:[.5,2.3,.35]},
  'part-time':{path:[.2,1.7,0, .1,.1,0, .5,-.5,0, 1.5,-.1,0],length:4.6,width:.34,wave:[.03,1.1,.25],coil:[.3,3],twist:[.4,1.6,.25]},
  'full-time':{path:[.24,2.2,0, .04,-.2,0, .5,-.62,0, 1.7,-.1,0],length:4.6,width:1.05,wave:[.05,.9,.5],coil:[0,0],twist:[.3,2,.35]},
  contract:{path:[.32,1.9,0, .95,.2,0, .02,-.2,0, .72,-1.9,0],length:4,width:.62,wave:[.05,1.6,.4],coil:[0,0],twist:[.2,6.6,.2]},
  services:{path:[.0,1.8,0, .2,-.2,0, .6,-.35,0, 1.6,.35,0],length:4.2,width:.42,wave:[.04,1.2,.3],coil:[.5,1],twist:[.4,2.2,.3]},
  freelance:{path:[.16,1.8,0, -.12,-2.1,0, .95,2.5,0, 1.5,-.75,-.4],length:5.6,width:.36,wave:[.05,1.4,.7],coil:[0,0],twist:[.5,5,.5]}
}
const fit=(path:number[],ratio:number)=>path.map((v,i)=>i%3?v:v*ratio)
export const order=['gig','part-time','full-time','contract','services','freelance'] as const
const numbers=['length','width','roll','size'] as const,lists=['wave','coil','twist','at','colour','path'] as const
function chase(from:Ribbon,to:Ribbon,k:number):Ribbon{
  const next={...to} as Ribbon
  for(const n of numbers)next[n]=mix(from[n],to[n],k)
  for(const n of lists)(next[n] as number[])=(from[n] as number[]).map((v,i)=>mix(v,(to[n] as number[])[i],k))
  return next
}
const four=[0,1,2,3]
// Where the four loose ribbons come from before they fold into the mark.
const adrift=four.map(b=>({roll:[.5,-.35,3.6,2.75][b],length:10,width:.4,phase:b*1.9,wave:[.34,1.1,.6] as Ribbon['wave'],twist:[b*.6,3.4,.5] as Ribbon['twist'],at:[[-.5,.55],[-.9,-.2],[.9,.2],[.5,-.55]][b].concat(b*.18-.27) as Ribbon['at']}))

export const scenes={
  /* Page openings: cloth that falls from above and sweeps out to the right. On a phone it crosses above the words. */
  mast:({since,ratio,x,y,calm,live})=>{
    const wide=ratio>1.2,drop=calm?0:1-ease(since/1.7)
    return [{...base,colour:colour(dyes[live.dye]),length:4.6,width:wide?.8:.62,wave:[.07,1.15,.5],twist:[.35,2.5,.45],phase:1.1+y*.2,shadow:.3,
      path:fit(wide?[.04,1.9,0, -.02,-1.45,0, .5,-1.25,0, 1.35,1.1,0]:[-1.5,1.1,0, -.5,-1.3,0, .4,1.1,0, 1.5,.1,0],ratio),
      at:[drop*.4+x*.05,drop*1.5+y*.05,0]}]
  },
  /* The same fall in a shallow card: titles of signed-in pages and jobs. */
  strip:({since,ratio,x,y,calm,live})=>{
    const wide=ratio>2.4,drop=calm?0:1-ease(since/1.3)
    return [{...base,colour:colour(dyes[live.dye]),length:ratio*1.5,width:wide?1.08:.74,wave:[.1,1.1,.45],twist:[.3,2.3,.35],phase:.6,shadow:.26,
      path:fit(wide?[.08,2.3,0, .16,-1.7,0, .62,-1.1,0, 1.3,1.3,0]:[-.2,2,0, .1,-1.5,0, .6,-1,0, 1.6,1.1,0],ratio),at:[x*.05,drop*1.6+y*.04,0]}]
  },
  /* The six kinds of work. One ribbon that is re-cut and re-dyed as the page moves. */
  kinds:({step,ratio,x,y,live,calm},memory)=>{
    const wide=ratio>1.15,dye=live.dye==='white'?'gig':live.dye,form=forms[dye]
    const want:Ribbon={...base,...form,colour:colour(dyes[dye]),phase:.8,shadow:.32,at:[x*.07,y*.06,0]}
    want.path=fit(form.path,ratio)
    if(!wide){want.path=[-1.7,.7,0, -.5,.2,0, .5,.9,0, 1.7,.5,0];want.length=3.4;want.at=[0,.36,-2.4]}
    const next=memory[0]?chase(memory[0],want,calm?1:1-Math.exp(-step*4.2)):want
    return [memory[0]=next]
  },
  /* A whole wall of cloth. */
  cloth:({ratio,x,live})=>[{...base,colour:colour(dyes[live.dye]),length:Math.max(3.6,ratio*2.9),width:4.4,wave:[.12,1.1,.42],twist:[.12,.35,.12],roll:.16+x*.03,phase:2.2,at:[0,0,-1]}],
  /* Loose ribbons that fold into the mark as value goes from 0 to 1. */
  mark:({ratio,x,y,live})=>four.map(b=>({...base,...adrift[b],colour:colour(dyes[live.dye]),blade:b,fold:live.value,size:Math.min(.8,ratio*.92),
    at:adrift[b].at.map((v,i)=>i===2?v*(1-live.value):(v*Math.min(1,ratio))*(1-live.value)+(i?y*.03:x*.03)) as Ribbon['at']})),
  /* Sign in: the mark floats over moving cloth that is re-dyed through the six kinds of work. The pointer turns the mark and stirs the cloth. */
  sign:({time,ratio,x,y,calm})=>{
    const spell=7,i=Math.floor(time/spell),t=calm?0:ease((time%spell-spell+2.2)/2.2),from=colour(dyes[order[i%6]]),to=colour(dyes[order[(i+1)%6]])
    const flat=ratio>.72&&ratio<1.8,sway=calm?0:Math.sin(time*.55)*.22
    return [{...base,ground:true,colour:from.map((v,k)=>mix(v,to[k],t)*.86) as Colour,length:Math.max(4.4,ratio*3.4),width:5,wave:[.16,1.15,.5],twist:[.12,.4,.14],
      roll:.5+x*.05,phase:2.2+x*.25+(calm?0:time*.1),at:[0,y*.05,-1.2]},
      ...four.map(b=>({...base,colour:colour(dyes.white),blade:b,fold:1,shadow:.42,size:flat?.38:Math.min(.5,ratio*.56),turn:[sway+x*.55,-y*.35] as [number,number],
        at:[x*.04,(flat?.42:.26)+y*.03+(calm?0:Math.sin(time*.8)*.018),.25] as Ribbon['at']}))]
  }
} satisfies Record<string,Scene>
export type SceneName=keyof typeof scenes
