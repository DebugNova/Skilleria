import {border} from './border'
import {cities,routes,wide} from './places'
import * as glsl from './shaders'

export type Vec=[number,number,number]
export type Shot={
  width:number,height:number,eye:Vec,right:Vec,up:Vec,ahead:Vec,sun:Vec,lens:Vec,
  star:[number,number,number],calm:number,time:number,
  border:number,columns:number,routes:number,world:number,strength:number
}
const rad=Math.PI/180
const names=['day','lights','clouds','indiaDay','indiaLights','galaxy'] as const
const files={day:'day',lights:'lights',clouds:'clouds',indiaDay:'india-day',indiaLights:'india-lights',galaxy:'galaxy'}
export type Earth={draw:(shot:Shot)=>void,sharpen:()=>void,dispose:()=>void,ready:Promise<void>}

export function earth(canvas:HTMLCanvasElement):Earth|undefined{
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
  if(!gl)return
  let gone=false
  const free:(()=>void)[]=[]
  function program(vertex:string,fragment:string){
    const p=gl!.createProgram()
    for(const [kind,source] of [[gl!.VERTEX_SHADER,vertex],[gl!.FRAGMENT_SHADER,fragment]] as const){
      const shader=gl!.createShader(kind)!
      gl!.shaderSource(shader,source);gl!.compileShader(shader)
      if(!gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)&&!gl!.isContextLost())console.error('Earth shader',gl!.getShaderInfoLog(shader))
      gl!.attachShader(p,shader);gl!.deleteShader(shader)
    }
    gl!.linkProgram(p);free.push(()=>gl!.deleteProgram(p))
    const slots=new Map<string,WebGLUniformLocation|null>()
    const at=(name:string)=>{if(!slots.has(name))slots.set(name,gl!.getUniformLocation(p,name));return slots.get(name)!}
    return {p,at,ok:gl!.getProgramParameter(p,gl!.LINK_STATUS) as boolean}
  }
  function mesh(p:WebGLProgram,data:Record<string,[Float32Array,number,number]>){
    const vao=gl!.createVertexArray();gl!.bindVertexArray(vao);free.push(()=>gl!.deleteVertexArray(vao))
    for(const [name,[values,size,each]] of Object.entries(data)){
      const buffer=gl!.createBuffer(),slot=gl!.getAttribLocation(p,name)
      free.push(()=>gl!.deleteBuffer(buffer))
      gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);gl!.bufferData(gl!.ARRAY_BUFFER,values,gl!.STATIC_DRAW)
      if(slot<0)continue
      gl!.enableVertexAttribArray(slot);gl!.vertexAttribPointer(slot,size,gl!.FLOAT,false,0,0);gl!.vertexAttribDivisor(slot,each)
    }
    return vao
  }
  const globe=program(glsl.screenVertex,glsl.earthFragment),line=program(glsl.lineVertex,glsl.lineFragment)
  const dispose=()=>{gone=true;free.forEach(f=>f())}
  if(!globe.ok||!line.ok){dispose();return}
  const screen=mesh(globe.p,{corner:[new Float32Array([-1,-1,3,-1,-1,3]),2,0]})

  const strip=(n:number)=>Float32Array.from({length:(n+1)*4},(_,i)=>i%2?(i%4===1?-1:1):Math.floor(i/4)/n)
  const build=(items:number[][],n:number)=>({count:items.length,verts:(n+1)*2,vao:mesh(line.p,{corner:[strip(n),2,0],
    ends:[new Float32Array(items.flatMap(i=>i.slice(0,4).map(v=>v*rad))),4,1],trait:[new Float32Array(items.flatMap(i=>i.slice(4))),4,1]})})
  // The outline is lit from the easternmost point in both directions, as the day would.
  const outline=build(border.flatMap(ring=>{
    const n=ring.length/2-1
    return Array.from({length:n},(_,i)=>[ring[i*2]/100,ring[i*2+1]/100,ring[i*2+2]/100,ring[i*2+3]/100,Math.min(i,n-i)/(n/2),1,0,0])
  }),1)
  const columns=build(cities.map(([,lon,lat,tall],i)=>[lon,lat,lon,lat,Math.min(1,Math.hypot(lon-91.74,lat-26.15)/24),tall,i/cities.length,0]),1)
  const local=build(routes.map(([a,b],i)=>[...a,...b,i/routes.length,1,(i*.37)%1,0]),40)
  const world=build(wide.map(([a,b],i)=>[...a,...b,i/wide.length,1,(i*.43)%1,0]),56)

  const textures=names.map(()=>{
    const t=gl.createTexture();free.push(()=>gl.deleteTexture(t))
    gl.bindTexture(gl.TEXTURE_2D,t)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]))
    return t
  })
  const extra=gl.getExtension('EXT_texture_filter_anisotropic')
  const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  async function load(name:typeof names[number],suffix:string){
    const image=new Image()
    image.src='/earth/'+files[name]+suffix+'.webp'
    await image.decode()
    if(gone||image.width>limit||gl!.isContextLost())return
    gl!.activeTexture(gl!.TEXTURE0+7)
    gl!.bindTexture(gl!.TEXTURE_2D,textures[names.indexOf(name)])
    const mono=name==='lights'||name==='clouds'||name==='indiaLights'
    gl!.pixelStorei(gl!.UNPACK_ALIGNMENT,1)
    gl!.texImage2D(gl!.TEXTURE_2D,0,mono?gl!.R8:gl!.RGB8,mono?gl!.RED:gl!.RGB,gl!.UNSIGNED_BYTE,image)
    gl!.generateMipmap(gl!.TEXTURE_2D)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,gl!.LINEAR_MIPMAP_LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_S,name.startsWith('india')?gl!.CLAMP_TO_EDGE:gl!.REPEAT)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_T,gl!.CLAMP_TO_EDGE)
    if(extra)gl!.texParameterf(gl!.TEXTURE_2D,extra.TEXTURE_MAX_ANISOTROPY_EXT,4)
  }
  const ready=Promise.all(names.map(n=>load(n,n==='galaxy'?'':'-s'))).then(()=>{})
  gl.blendFunc(gl.ONE,gl.ONE)
  return {ready,dispose,
    sharpen(){
      // One at a time so a large upload never stalls two frames in a row. A failed file keeps the small one.
      void ready.then(async()=>{for(const n of ['indiaLights','lights','indiaDay','day','clouds'] as const)await load(n,'').catch(()=>{})})
    },
    draw(s){
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.disable(gl.BLEND)
      gl.useProgram(globe.p);gl.bindVertexArray(screen)
      textures.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(globe.at(names[i]),i)})
      gl.uniform2f(globe.at('size'),canvas.width,canvas.height)
      for(const k of ['eye','right','up','ahead','sun','lens'] as const)gl.uniform3fv(globe.at(k),s[k])
      gl.uniform4f(globe.at('star'),...s.star,s.calm)
      gl.uniform1f(globe.at('time'),s.time);gl.uniform1f(globe.at('sharp'),1)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.enable(gl.BLEND)
      gl.useProgram(line.p)
      gl.uniform2f(line.at('view'),s.width,s.height)
      for(const k of ['eye','right','up','ahead','lens'] as const)gl.uniform3fv(line.at(k),s[k])
      gl.uniform1f(line.at('time'),s.time)
      for(const [kind,shape,grow,strength] of [[2,world,s.world,s.world],[0,outline,s.border,s.strength],[2,local,s.routes,s.strength],[1,columns,s.columns,s.strength]] as const){
        if(grow<=0||strength<=0)continue
        gl.uniform1f(line.at('kind'),kind);gl.uniform1f(line.at('grow'),kind===2&&shape===world?1:grow);gl.uniform1f(line.at('strength'),strength)
        gl.bindVertexArray(shape.vao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,shape.verts,shape.count)
      }
    }}
}
