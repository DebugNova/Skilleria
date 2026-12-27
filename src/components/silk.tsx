'use client'
import {useEffect,useRef} from 'react'
import {silk,type Ribbon,type Silk as Loom} from '@/silk/silk'
import {scenes,type Dye,type Scene,type SceneName} from '@/silk/scenes'

/* Decorative cloth. Draws only while on screen, holds still for reduced motion, and leaves an empty box without WebGL. */
export function Silk({scene,dye='white',live,className=''}:{scene:SceneName,dye?:Dye,live?:React.RefObject<{value:number,dye:Dye}>,className?:string}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current!,calm=matchMedia('(prefers-reduced-motion: reduce)')
    const own={value:1,dye},memory:Ribbon[]=[],host=canvas.parentElement!
    let loom:Loom|undefined,frame=0,last=0,since=0,clock=3,visible=false,gone=false,x=0,y=0,wantX=0,wantY=0,heavy=0,quality=1
    const size=()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      const density=Math.min(devicePixelRatio||1,1.6,Math.sqrt(2200000/(w*h)))*quality
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)
    }
    function paint(step:number){
      if(!loom||!canvas.height)return
      const paintScene:Scene=scenes[scene]
      loom.draw(paintScene({time:clock,since,step,ratio:canvas.width/canvas.height,x,y,calm:calm.matches,live:live?.current??own},memory),clock)
    }
    function tick(now:number){
      frame=0
      if(!visible||gone)return
      if('sheet' in document.documentElement.dataset){last=0;frame=requestAnimationFrame(tick);return}
      const gap=last?now-last:16,step=Math.min(.05,gap/1000);last=now
      heavy=heavy*.93+gap*.07
      if(heavy>26&&quality>.5){quality-=.15;heavy=16;size()}
      clock+=step;since+=step
      const k=1-Math.exp(-step*3);x+=(wantX-x)*k;y+=(wantY-y)*k
      paint(step)
      frame=requestAnimationFrame(tick)
    }
    const wake=()=>{
      if(gone||!visible)return
      if(!loom){loom=silk(canvas);if(!loom)return;canvas.dataset.on='';size()}
      if(calm.matches)paint(1)
      else if(!frame){last=0;frame=requestAnimationFrame(tick)}
    }
    const watch=new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()},{rootMargin:'120px'})
    const fit=new ResizeObserver(()=>{size();paint(1)})
    const move=(e:PointerEvent)=>{if(e.pointerType!=='mouse')return;const b=host.getBoundingClientRect();wantX=(e.clientX-b.left)/b.width*2-1;wantY=1-(e.clientY-b.top)/b.height*2}
    const nudge=()=>{if(calm.matches)paint(1)}
    const lost=(e:Event)=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;loom=undefined;gone=true;delete canvas.dataset.on}
    watch.observe(canvas);fit.observe(canvas)
    host.addEventListener('pointermove',move);canvas.addEventListener('webglcontextlost',lost)
    canvas.addEventListener('repaint',nudge);calm.addEventListener('change',wake)
    return ()=>{
      gone=true;cancelAnimationFrame(frame);watch.disconnect();fit.disconnect()
      host.removeEventListener('pointermove',move);canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('repaint',nudge);calm.removeEventListener('change',wake)
      loom?.dispose()
    }
  },[scene,dye,live])
  return <canvas ref={ref} className={'silk '+className} aria-hidden="true"/>
}
