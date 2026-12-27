import {cities,guwahati,type Place} from './places'
import {earth,type Earth,type Shot,type Vec} from './earth'
import {ball,clamp,ease,flare,look,mix,project} from './camera'

/* The film, in seconds. Look at lon/lat from a distance (Earth radii), at an elevation, standing to the south.
   At 0 the Earth covers the sun exactly. Moving east lets it out, and then India is ahead. */
type Key=[time:number,lon:number,lat:number,distance:number,elevation:number]
const film:Key[]=[[0,1,2,3.5,90],[1.5,9,5,3.45,90],[3.4,24,14,3.1,90],[5.6,48,20,2.4,86],[8.2,74,21.5,1.3,64],[10.6,81.5,20.5,.9,51],[17,82,20.5,.84,49]]
const dawnSun=178.5
export const arrived=9.8
const finished=60
function camera(time:number){
  const last=film.length-1
  if(time>=film[last][0])return film[last].slice(1)
  let i=0
  while(time>=film[i+1][0])i++
  const slope=(k:number,c:number)=>k<=0||k>=last?0:(film[k+1][c]-film[k-1][c])/(film[k+1][0]-film[k-1][0])
  const a=film[i],b=film[i+1],h=b[0]-a[0],t=(time-a[0])/h
  return [1,2,3,4].map(c=>(2*t**3-3*t*t+1)*a[c]+(t**3-2*t*t+t)*h*slope(i,c)+(3*t*t-2*t**3)*b[c]+(t**3-t*t)*h*slope(i+1,c))
}

/* Returns a function that stops it. Drag or arrow keys turn the view, Home returns, Space pauses. */
export function flight(stage:HTMLElement,hero:HTMLElement):()=>void{
  const canvas=stage.querySelector('canvas')!
  const marker=stage.querySelector<HTMLElement>('.marker')!,tip=stage.querySelector<HTMLElement>('.tip')!
  const asks=[...stage.querySelectorAll<HTMLElement>('[data-place]')]
  const places=asks.map(a=>a.dataset.place!.split(',').map(Number) as unknown as Place)
  const calm=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover)').matches
  const saver=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
  let time=calm.matches?finished:0,clock=0,paused=calm.matches
  let dx=0,dy=0,hx=0,hy=0,vx=0,rest=0,scroll=0
  let frame=0,last=0,visible=true,gone=false,width=0,height=0,quality=1,slow=0,words=0
  let engine:Earth|undefined,loaded=false
  let drag:{id:number,x:number,y:number}|undefined
  let pointer:{x:number,y:number}|undefined
  const text=hero.querySelector<HTMLElement>('.heroText')!,headline=text.querySelector('h1')!

  // Words above the globe on tall screens, beside it on wide ones. home.css switches at the same shape.
  const stacked=()=>width<900&&width*9<height*10
  function shot():Shot{
    const phone=stacked(),ratio=width/height
    let [lon,lat,distance,elevation]=camera(time)
    const landed=ease((time-8)/2.6)
    // Scrolling moves the morning across the country and brings the camera down to Guwahati.
    const morning=scroll*landed,dive=ease(morning*1.15)
    distance=mix(distance,phone?.42:.3,dive);elevation=mix(elevation,62,dive);lat=mix(lat,26.1,dive);lon=mix(lon,91.7,dive)
    lon+=dx+hx*landed*3.4;lat=clamp(lat+dy+hy*landed*2.4,-78,78)
    // Pull back on narrow screens so all of India stays in frame.
    if(phone)distance*=mix(1.5,1.62,ease((time-6)/4))
    const view=look(lon,lat,distance,elevation,180+(dx*.35+hx*5)*landed)
    const sun=ball(mix(dawnSun,118,morning),mix(-3,9,morning))
    const base=phone?mix(ratio<.7?2.0:2.3,2.35,landed):mix(2.35,2.45,landed)
    // Leave the left of a wide screen, and the top of a tall one, to the words.
    const freeTop=phone?clamp(words/height,.3,.62):0
    const lens:Vec=[base,phone?0:mix(ratio*.38,ratio*.36,landed),phone?-freeTop*mix(1,.86,landed):mix(0,-.05,landed)]
    return {width,height,...view,sun,lens,star:flare(view,sun,lens,ratio),calm:landed,time:clock+7,
      border:ease((time-8.2)/2.5),columns:clamp((time-9)/1.9),routes:clamp((time-9.6)/3),
      world:ease((time-2.6)/1.4)*(1-ease((time-7)/1.6))*(1-landed),strength:1-.9*ease(morning*1.6)}
  }
  function labels(s:Shot){
    const u=time-arrived-.8,there=u>-.6,phone=stacked()
    const put=(el:HTMLElement,p:{x:number,y:number})=>{el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`}
    const home=project(s,guwahati)
    put(marker,home)
    marker.classList.toggle('on',there&&home.seen&&home.x>30&&home.x<width-30)
    const gap=3.4,life=2.9,cycle=gap*asks.length,limitX=phone?0:text.offsetLeft+text.offsetWidth*.42
    asks.forEach((el,i)=>{
      const p=project(s,places[i]),since=u-i*gap,age=since<0?-1:since%cycle
      put(el,p)
      // Never cover the headline.
      const clear=p.x-80>text.offsetLeft+headline.offsetLeft+headline.offsetWidth||p.y<headline.offsetTop-20||p.y>headline.offsetTop+headline.offsetHeight+90
      const on=p.seen&&clear&&p.x>limitX&&p.x<width-40&&p.y>90&&p.y<height-60&&scroll<.22&&
        (calm.matches?i<1:there&&age>=0&&age<life)
      el.classList.toggle('on',on);el.classList.toggle('answered',on&&(calm.matches||age>1.2))
    })
    let nearest='',best=30
    if(pointer&&there&&!drag)for(const [name,lon,lat] of cities){
      const p=project(s,[lon,lat]),d=Math.hypot(p.x-pointer.x,p.y-pointer.y)
      if(p.seen&&d<best&&name!=='Guwahati'){best=d;nearest=name;put(tip,p)}
    }
    if(tip.textContent!==nearest&&nearest)tip.textContent=nearest
    tip.classList.toggle('on',!!nearest)
    hero.classList.toggle('landed',there)
    hero.style.setProperty('--morning',scroll.toFixed(3))
  }
  function paint(){
    if(!width||gone)return
    const s=shot()
    if(engine&&loaded)engine.draw(s)
    labels(s)
  }
  function resize(){
    width=stage.clientWidth;height=stage.clientHeight
    if(!width)return
    words=text.offsetTop+(text.lastElementChild as HTMLElement).offsetTop+(text.lastElementChild as HTMLElement).offsetHeight-height*.02
    const density=Math.min(devicePixelRatio||1,1.75,Math.sqrt(3400000/(width*height)))*quality
    canvas.width=Math.round(width*density);canvas.height=Math.round(height*density)
    paint()
  }
  function step(now:number){
    frame=0
    if(!visible||gone||!loaded)return
    if('sheet' in document.documentElement.dataset){last=0;frame=requestAnimationFrame(step);return}
    const gapMs=last?now-last:16,dt=last?Math.min(.05,gapMs/1000):0
    last=now
    // Give slower graphics fewer pixels rather than fewer frames.
    if(dt){slow=slow*.94+gapMs*.06;if(slow>27&&quality>.5){quality-=.12;slow=16;resize()}}
    if(!paused){
      clock+=dt
      // Someone who scrolls before the flight lands should not have to wait for it.
      time+=dt*(scroll>.03&&time<arrived?7:1)
    }
    const pull=1-Math.exp(-dt*2.6)
    if(!drag){
      if(Math.abs(vx)>.02){dx+=vx;vx*=.94}
      if(now>rest){dx-=dx*pull*.7;dy-=dy*pull*.7}
    }
    const wantX=fine&&pointer&&!calm.matches?pointer.x/width-.5:0,wantY=fine&&pointer&&!calm.matches?.5-pointer.y/height:0
    hx+=(wantX-hx)*pull*.6;hy+=(wantY-hy)*pull*.6
    paint()
    if(!paused||drag||Math.abs(vx)>.02||Math.abs(wantX-hx)+Math.abs(wantY-hy)>.004||Math.abs(dx)+Math.abs(dy)>.05)frame=requestAnimationFrame(step)
  }
  function wake(){if(!frame&&visible&&loaded){last=0;frame=requestAnimationFrame(step)}}
  function move(x:number,y:number){
    const free=time<8
    dx=free?dx-x:clamp(dx-x,-16,16);dy=clamp(dy+y,free?-60:-9,free?60:9)
    rest=performance.now()+2600
  }
  function down(e:PointerEvent){
    if(e.button!==0||drag||!loaded)return
    canvas.setPointerCapture(e.pointerId);vx=0
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};wake()
  }
  function track(e:PointerEvent){
    const box=stage.getBoundingClientRect()
    if(e.pointerType==='mouse')pointer={x:e.clientX-box.left,y:e.clientY-box.top}
    if(drag?.id===e.pointerId){
      const k=(time<8?72:26)/height,x=(e.clientX-drag.x)*k
      move(x,(e.clientY-drag.y)*k);vx=-x*.6
      drag.x=e.clientX;drag.y=e.clientY
    }
    wake()
  }
  const release=()=>{drag=undefined;wake()}
  const leave=()=>{pointer=undefined;wake()}
  function key(e:KeyboardEvent){
    const arrows:Record<string,[number,number]>={ArrowLeft:[6,0],ArrowRight:[-6,0],ArrowUp:[0,5],ArrowDown:[0,-5]}
    if(e.key==='Home'){dx=dy=vx=0}
    else if(e.key===' '){if(calm.matches)return;paused=!paused}
    else if(arrows[e.key])move(...arrows[e.key])
    else return
    e.preventDefault();if(calm.matches)paint();else wake()
  }
  function scrolled(){
    const range=hero.offsetHeight-innerHeight
    const next=range>40?clamp(-hero.getBoundingClientRect().top/range):0
    if(next===scroll)return
    scroll=next
    if(visible&&loaded){if(frame||!paused)wake();else paint()}
  }
  function fallback(){loaded=false;time=finished;hero.classList.add('plain');labels(shot())}
  function start(){
    if(gone)return
    engine=earth(canvas)
    if(!engine){fallback();return}
    const mine=engine
    engine.ready.then(()=>{
      if(gone||engine!==mine)return
      loaded=true;hero.classList.add('loaded');hero.classList.remove('plain')
      resize();wake()
      // Phones and data savers keep the small set, about 460 KB.
      if(!saver&&width*(devicePixelRatio||1)>1100)mine.sharpen()
    }).catch(()=>{if(!gone&&engine===mine){engine=undefined;fallback()}})
  }
  const lost=(e:Event)=>{e.preventDefault();engine=undefined;loaded=false;cancelAnimationFrame(frame);frame=0;fallback()}
  const settle=()=>{if(calm.matches){time=finished;paused=true;dx=dy=0;paint()}}
  const size=new ResizeObserver(resize)
  const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
  size.observe(stage);size.observe(text);watch.observe(stage)
  const events={pointerdown:down,pointermove:track,lostpointercapture:release,pointerleave:leave,keydown:key,webglcontextlost:lost,webglcontextrestored:start}
  for(const [name,fn] of Object.entries(events))canvas.addEventListener(name,fn as EventListener)
  calm.addEventListener('change',settle);addEventListener('scroll',scrolled,{passive:true})
  start();scrolled()
  return ()=>{
    gone=true;cancelAnimationFrame(frame);size.disconnect();watch.disconnect()
    calm.removeEventListener('change',settle);removeEventListener('scroll',scrolled)
    for(const [name,fn] of Object.entries(events))canvas.removeEventListener(name,fn as EventListener)
    engine?.dispose()
  }
}
