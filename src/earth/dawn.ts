import {DAWN,FALLS,FULL,METEOR_F,METEOR_V,STAR_F,STAR_V} from './dawn-shaders'
import {clamp,ease,mix,rad} from './camera'

/* The end of every page, from the founder's portfolio. The sun rises over the Himalaya as you arrive. The pointer moves it, down until it sets
   and the cities light, and parts the clouds under it. A click calls down a shooting star. `v` is the time since arriving. */
const SETTLED=1.1,FALL=[.62,.95],STARS=5600,REST=.77,LOW=.42
// The pictures' texture units, and what stands in until each has loaded.
const ground=[['uSoil','day',[2,6,16,255]],['uRelief','relief',[128]],['uTowns','towns',[0]],['uClouds','clouds',[0]]] as const,spare=5
type Star={x:number,y:number,dx:number,dy:number,t:number}
const outCubic=(n:number)=>1-(1-clamp(n))**3
const unit=(x:number,y:number,z:number)=>{const l=Math.hypot(x,y,z);return [x/l,y/l,z/l]}

export function dawn(canvas:HTMLCanvasElement,area:HTMLElement):()=>void{
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'})
  if(!gl)return ()=>{}
  const calm=matchMedia('(prefers-reduced-motion: reduce)'),events=new AbortController(),on={signal:events.signal,passive:true}
  let gone=false,visible=false,frame=0,last=0,v=0,real=0,loaded=false,W=0,H=0,phone=false,quality=1,slow=16
  const pointer={x:-9999,y:-9999},hand={on:false,x:0,y:0,glow:0,sun:REST,high:LOW}
  const falls:Star[]=[],flying=new Float32Array(FALLS*8)

  function program(vertex:string,fragment:string){
    const p=gl!.createProgram()
    for(const [kind,source] of [[gl!.VERTEX_SHADER,vertex],[gl!.FRAGMENT_SHADER,fragment]] as const){
      const s=gl!.createShader(kind)!
      gl!.shaderSource(s,source);gl!.compileShader(s)
      if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS)&&!gl!.isContextLost())console.error('Dawn shader',gl!.getShaderInfoLog(s))
      gl!.attachShader(p,s);gl!.deleteShader(s)
    }
    gl!.linkProgram(p)
    const slots=new Map<string,WebGLUniformLocation|null>()
    const at=(n:string)=>{if(!slots.has(n))slots.set(n,gl!.getUniformLocation(p,n));return slots.get(n)!}
    return {p,ok:gl!.getProgramParameter(p,gl!.LINK_STATUS) as boolean,use(values:Record<string,number|number[]>){
      gl!.useProgram(p);gl!.uniform2f(at('uView'),W,H);gl!.uniform1f(at('uPx'),canvas.width/W);gl!.uniform1f(at('uTime'),(performance.now()/1000)%10000)
      for(const [n,x] of Object.entries(values)){
        if(typeof x==='number')gl!.uniform1f(at(n),x)
        else if(x.length===2)gl!.uniform2fv(at(n),x)
        else gl!.uniform3fv(at(n),x)
      }
    },at}
  }
  const star=program(STAR_V,STAR_F),scene=program(FULL,DAWN),meteor=program(METEOR_V,METEOR_F)
  const dispose=()=>{for(const g of [star,scene,meteor])gl.deleteProgram(g.p)}
  if(!star.ok||!scene.ok||!meteor.ok){dispose();return ()=>{}}
  const empty=gl.createVertexArray(),sky=gl.createVertexArray()
  gl.bindVertexArray(sky);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  const field=new Float32Array(STARS*4)
  for(let i=0;i<STARS;i++){const a=Math.random()*6.283,r=.05+Math.sqrt(Math.random())*1.75;field.set([Math.cos(a)*r,Math.sin(a)*r,Math.random(),Math.random()**1.7],i*4)}
  gl.bufferData(gl.ARRAY_BUFFER,field,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(empty)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,1);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)

  // Noise lives in a small texture. Working it out per pixel would cost far more.
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_3D,gl.createTexture())
  for(const [k,x] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]] as const)gl.texParameteri(gl.TEXTURE_3D,k,x)
  const noise=new Float32Array(64**3)
  for(let i=0,s=1234567;i<noise.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;noise[i]=(s>>>8)/16777216}
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R16F,64,64,64,0,gl.RED,gl.FLOAT,noise)
  gl.useProgram(scene.p);gl.uniform1i(scene.at('uNoise'),4)
  ground.forEach(([name,,px],i)=>{
    gl.uniform1i(scene.at(name),i)
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,i?gl.R8:gl.RGBA8,1,1,0,i?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px))
  })
  /* The pictures go up a strip per frame on a spare unit, so nothing stalls, and are swapped in whole. */
  async function pictures(){
    const small=innerWidth*(devicePixelRatio||1)<1300,next=()=>new Promise(r=>requestAnimationFrame(r)),stale=()=>gone||gl!.isContextLost(),made:WebGLTexture[]=[]
    const blobs=await Promise.all(ground.map(async([,file])=>{const r=await fetch('/dawn/'+file+(small?'-small':'')+'.webp');if(!r.ok)throw Error(file);return r.blob()}))
    const extra=gl!.getExtension('EXT_texture_filter_anisotropic'),most=extra?Math.min(small?4:8,gl!.getParameter(extra.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1
    for(let i=0;i<ground.length;i++){
      const picture=await createImageBitmap(blobs[i]);if(stale())return
      const t=gl!.createTexture()!,wrap=i===3?gl!.MIRRORED_REPEAT:gl!.CLAMP_TO_EDGE
      made.push(t);gl!.activeTexture(gl!.TEXTURE0+spare);gl!.bindTexture(gl!.TEXTURE_2D,t)
      gl!.texStorage2D(gl!.TEXTURE_2D,Math.floor(Math.log2(Math.max(picture.width,picture.height)))+1,i?gl!.R8:gl!.RGBA8,picture.width,picture.height)
      gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,gl!.LINEAR_MIPMAP_LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_S,wrap);gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_T,wrap)
      if(extra)gl!.texParameterf(gl!.TEXTURE_2D,extra.TEXTURE_MAX_ANISOTROPY_EXT,most)
      for(let y=0;y<picture.height;y+=256){
        const strip=await createImageBitmap(picture,0,y,picture.width,Math.min(256,picture.height-y));await next();if(stale())return
        gl!.activeTexture(gl!.TEXTURE0+spare);gl!.bindTexture(gl!.TEXTURE_2D,t)
        gl!.texSubImage2D(gl!.TEXTURE_2D,0,0,y,i?gl!.RED:gl!.RGBA,gl!.UNSIGNED_BYTE,strip);strip.close()
      }
      gl!.generateMipmap(gl!.TEXTURE_2D);picture.close();await next()
    }
    if(stale())return
    made.forEach((t,i)=>{gl!.activeTexture(gl!.TEXTURE0+i);gl!.bindTexture(gl!.TEXTURE_2D,t)})
    loaded=true;area.dataset.dawn='';if(calm.matches){real=1;draw(0)}
  }

  function measure(){
    W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return
    phone=W<=560||W<=H
    const density=Math.min(devicePixelRatio||1,1.75,Math.sqrt(3400000/(W*H)))*quality
    canvas.width=Math.round(W*density);canvas.height=Math.round(H*density)
    if(!hand.on)hand.sun=phone?.72:REST
    if(calm.matches)draw(0)
  }
  function follow(dt:number){
    const soon=1-Math.exp(-dt*9),late=1-Math.exp(-dt*2.6)
    if(hand.glow<.01){hand.x=pointer.x;hand.y=pointer.y}
    hand.x+=(pointer.x-hand.x)*soon;hand.y+=(pointer.y-hand.y)*soon;hand.glow+=((hand.on?1:0)-hand.glow)*late
    // The sun stays on the right: the mountains' shading is baked into their picture.
    hand.sun+=((hand.on?mix(.54,.94,pointer.x/W):phone?.72:REST)-hand.sun)*late
    hand.high+=((hand.on?clamp(2-((pointer.y/H-.2)/.7)*2,0,1.1):LOW)-hand.high)*late
  }
  /* A shooting star crosses most of the window and burns up where the visitor clicked. */
  function shootingStars(dt:number){
    const [come,fade]=FALL;let n=0
    for(const f of falls){
      f.t+=dt
      const p=clamp(f.t/come),q=clamp((f.t-come)/fade),head=p**1.35,tail=mix(Math.max(0,head-.42),1,outCubic(q*1.6))
      flying.set([f.x-f.dx*(1-head),f.y-f.dy*(1-head),f.x-f.dx*(1-tail),f.y-f.dy*(1-tail),ease(p*4)*(1-q)**3,q>0?(1-q)**2.2:0,outCubic(q)*150,0],n++*8)
    }
    while(falls.length&&falls[0].t>come+fade)falls.shift()
    if(!n)return
    meteor.use({});gl!.uniform4fv(meteor.at('uStar'),flying);gl!.drawArraysInstanced(gl!.TRIANGLES,0,6,Math.min(n,FALLS))
  }
  function draw(dt:number){
    if(!W||gone||gl!.isContextLost())return
    const t=(performance.now()/1000)%10000
    gl!.viewport(0,0,canvas.width,canvas.height);gl!.clear(gl!.COLOR_BUFFER_BIT)
    star.use({uTravel:(.4+performance.now()*3.5e-6)%1,uSpeed:0,uA:1});gl!.bindVertexArray(sky);gl!.drawArraysInstanced(gl!.TRIANGLES,0,6,STARS)
    const R=Math.max(H*2.3,W*1.25),up=outCubic(v/.95),hy=H*(phone?.7:.6)+(1-up)*H*.5,h=hand,lx=h.x/W-.5,ly=h.y/H-.5
    const cx=W*(.5-lx*h.glow*.022),cy=hy+R-H*ly*h.glow*.03,rise=ease((v-.25)/1.05),sx=W*h.sun,sun=rise*h.high,limb=cy-Math.sqrt(R*R-(sx-cx)**2)
    if(loaded)real=Math.min(1,real+dt/.9)
    // It sways a few degrees and stays inside the pictures' patch. The clouds drift past on their own.
    scene.use({uC:[cx,cy],uR:R,uLon:(86+3*Math.sin(t*.02))*rad,uLat:-46*rad,uSun:unit(mix(.36,.43,sun)+(h.sun-.77)*.7,mix(.2,.38,sun),mix(-.95,-.89,sun)),
      uUp:ease((v-.15)/.8)*mix(1,.45+.55*clamp(h.high),rise),uReal:ease(real),uDrift:t*.0003,uSunAt:[sx,limb+mix(44,-H*.075,sun)],uPtr:[h.x,h.y],uTouch:h.glow,uA:1})
    gl!.bindVertexArray(empty);gl!.drawArrays(gl!.TRIANGLES,0,3)
    shootingStars(dt)
  }
  function step(now:number){
    frame=0
    if(!visible||gone||calm.matches)return
    const gap=last?now-last:16,dt=Math.min(.05,Math.max(.001,gap/1000));last=now
    slow=slow*.94+gap*.06;if(slow>27&&quality>.5){quality-=.12;slow=16;measure()}
    // Arriving always plays the sunrise. Leaving completely winds it back.
    const box=canvas.getBoundingClientRect(),seen=(innerHeight-box.top)/Math.min(H,innerHeight)
    if(seen>.42||v>0)v=Math.min(4,v+dt*.95)
    follow(dt);draw(dt);frame=requestAnimationFrame(step)
  }
  function wake(){
    if(gone||!visible)return
    if(calm.matches){v=4;draw(0)}
    else if(!frame){last=0;frame=requestAnimationFrame(step)}
  }
  const place=(e:MouseEvent)=>{const b=canvas.getBoundingClientRect();pointer.x=e.clientX-b.left;pointer.y=e.clientY-b.top}
  area.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.isPrimary){place(e);if(v>SETTLED)hand.on=true}},on)
  area.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!e.isPrimary)return;place(e)},on)
  area.addEventListener('pointerleave',()=>{hand.on=false},on)
  for(const name of ['pointerup','pointercancel'] as const)area.addEventListener(name,e=>{if(e.pointerType!=='mouse')hand.on=false},on)
  area.addEventListener('click',e=>{
    if(v<SETTLED||!e.detail||calm.matches||(e.target as Element).closest('a,button'))return
    place(e);if(falls.length===FALLS)falls.shift()
    const {x,y}=pointer
    falls.push({x,y,dx:(x>W/2?1:-1)*W*(.42+Math.random()*.2),dy:Math.max(H*.3,y*.8+H*.12),t:0})
  },on)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gone=true},{signal:events.signal})
  calm.addEventListener('change',wake,on)
  const size=new ResizeObserver(measure)
  const watch=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible&&!calm.matches){v=0;hand.on=false}wake()})
  size.observe(canvas);watch.observe(canvas)
  void pictures().catch(()=>{})   // without them the planet is dark sea under its air
  return ()=>{gone=true;cancelAnimationFrame(frame);events.abort();size.disconnect();watch.disconnect();dispose()}
}
