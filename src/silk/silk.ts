import {first,second} from './blades'

export type Colour=[number,number,number]
/* One ribbon. Lengths are in half-heights of the canvas: 1 reaches from the middle to the top edge. */
export type Ribbon={
  colour:Colour,length:number,width:number,
  /* Four control points of the curve it follows, x, y, z each. Put the first and last off screen so no cut end shows. */
  path?:number[],
  wave:[rise:number,frequency:number,depth:number],
  coil:[size:number,turns:number],
  twist:[start:number,turn:number,sway:number],
  at:[x:number,y:number,z:number],roll:number,phase:number,
  /* 0 hangs loose, 1 lies flat as a blade of the mark. */
  fold:number,blade:number,size:number,
  from:number,to:number,alpha:number,shadow:number
  /* Turned about the upright and the level axis, in radians. */
  turn?:[number,number]
  /* Cloth the others cast their shadow on. */
  ground?:boolean
}
const vertex=`#version 300 es
precision highp float;
in vec2 grid;
uniform sampler2D edges;
uniform vec4 body,wave,twist,place;   // length width coil turns | rise frequency depth phase | start turn sway roll | x y z size
uniform vec4 mark;                    // fold, row, sign, aspect
uniform vec2 span;
uniform vec3 path[4];uniform vec2 turn;
uniform float time;
out vec3 spot,normal,along;out vec2 uv;
const float PI=3.14159265,CAM=5.;
vec3 line(float u){
  float s=(u-.5)*body.x,k=wave.y,a=u*body.w*2.*PI+wave.w,v=1.-u;
  vec3 b=v*v*v*path[0]+3.*v*v*u*path[1]+3.*v*u*u*path[2]+u*u*u*path[3];
  vec3 d=v*v*(path[1]-path[0])+2.*v*u*(path[2]-path[1])+u*u*(path[3]-path[2]);
  vec2 n=normalize(vec2(-d.y,d.x)+1e-6);
  float sway=wave.x*(sin(k*s+wave.w+time*.34)+.34*sin(k*1.9*s-time*.23+wave.w*2.3));
  return b+vec3(n*sway,wave.z*cos(k*.83*s+wave.w*1.3+time*.27))+body.z*vec3(sin(a),-cos(a),0.);
}
vec3 loose(float u,float v){
  vec3 c=line(u),t=normalize(line(u+.004)-line(u-.004));
  vec3 side=normalize(cross(vec3(0.,0.,1.),t)),out_=cross(t,side);
  float s=(u-.5)*body.x,e=v-.5;
  float turn=twist.x+twist.y*(u-.5)+twist.z*sin(s*.9+time*.24+wave.w);
  vec3 w=side*cos(turn)+out_*sin(turn),n=out_*cos(turn)-side*sin(turn);
  float drape=.05*sin(e*7.+s*1.3+time*.3)+.09*(4.*e*e-1.)*sin(s*.8+wave.w);
  return c+w*e*body.y+n*drape*body.y;
}
vec3 blade(float u,float v){
  float x=clamp(u,0.,1.)*32.;int i=int(min(floor(x),31.)),row=int(mark.y);
  vec4 e=mix(texelFetch(edges,ivec2(i,row),0),texelFetch(edges,ivec2(i+1,row),0),x-float(i));
  vec2 p=mix(e.xy,e.zw,v)*mark.z;
  // A flat blade still curls a little, which is what shades the artwork.
  return vec3(p.x,-p.y,.16*sin(PI*u)*(1.-u)+.05*sin(PI*v))*place.w;
}
vec3 shape(float u,float v){
  float w=mix(span.x,span.y,u),m=clamp(mark.x*1.7-.7*(mark.y<.5?u:1.-u),0.,1.);
  m=m*m*(3.-2.*m);
  vec3 p=m<1.?loose(w,v):vec3(0.);
  float c=cos(twist.w),s=sin(twist.w);
  p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);
  if(m>0.)p=mix(p,blade(u,v),m)+vec3(0.,0.,sin(m*PI)*.35);
  c=cos(turn.x);s=sin(turn.x);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
  c=cos(turn.y);s=sin(turn.y);p=vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);
  return p+place.xyz;
}
void main(){
  float u=grid.x,v=grid.y;
  vec3 p=shape(u,v);
  float eu=.006,ev=.04;
  vec3 du=shape(u+eu,v)-shape(u-eu,v),dv=shape(u,v+ev)-shape(u,v-ev);
  normal=cross(du,dv);if(dot(normal,normal)<1e-12)normal=vec3(0.,0.,1.);
  along=du;spot=p;uv=vec2(mix(span.x,span.y,u)*body.x,v);
  gl_Position=vec4(p.x*CAM/mark.w,p.y*CAM,-p.z*.5,CAM-p.z);
}`
const fragment=`#version 300 es
precision highp float;
in vec3 spot,normal,along;in vec2 uv;
uniform vec4 colour;uniform float flat_;uniform vec4 mark;uniform vec4 body;
out vec4 paint;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  if(flat_>0.){paint=vec4(1.);return;}
  vec3 n=normalize(normal),v=normalize(vec3(0.,0.,5.)-spot),t=normalize(along);
  float back=step(dot(n,v),0.);n=mix(n,-n,back);
  vec3 w=normalize(cross(n,t));
  // Long, shallow creases that run with the cloth.
  float loose=1.-mark.x*.8;
  vec2 q=vec2(uv.x*.55+3.,uv.y*4.6*max(.4,body.y)+uv.x*.35),f=vec2(uv.x*1.5,uv.y*15.*max(.4,body.y)-uv.x*.8);
  float fold=noise(q+vec2(0.,.22))-noise(q-vec2(0.,.22)),crease=noise(f+vec2(0.,.3))-noise(f-vec2(0.,.3));
  float pull=.45+.55*noise(vec2(uv.x*1.1+9.,uv.y*1.5));
  n=normalize(n+w*(fold*1.15+crease*.3)*pull*loose);
  vec3 key=normalize(vec3(-.45,.75,.65)),rim=normalize(vec3(.8,-.25,.35)),h=normalize(key+v),h2=normalize(rim+v);
  float d=dot(n,key)*.5+.5;
  float th=dot(t,h),th2=dot(t,h2);
  float satin=pow(max(0.,1.-th*th),30.)*pow(max(dot(n,h),0.),9.);
  float sheen=pow(max(0.,1.-th2*th2),12.)*pow(max(dot(n,h2),0.),7.);
  vec3 r=reflect(-v,n);
  float box=smoothstep(.25,.9,dot(r,normalize(vec3(-.2,.86,.42))))*.55+smoothstep(.72,.98,dot(r,normalize(vec3(.75,.2,.6))))*.4;
  float edge=1.-max(dot(n,v),0.);
  vec3 c=colour.rgb,deep=c*c*.3+c*.1,high=mix(c,vec3(1.),.62);
  float cloth=mix(1.,.55,loose);
  vec3 col=mix(deep,c,smoothstep(.3,.9,d))+high*(satin*mix(.3,.62,loose)+box*.42*cloth)+mix(c,vec3(1.),.25)*sheen*.5;
  col+=c*pow(edge,3.)*.3;
  col*=mix(1.,.62,back*(1.-mark.x));
  // Woven hem along both edges, and a thread so fine it only shows close up.
  float hem=min(uv.y,1.-uv.y)*body.y,px=fwidth(uv.y)*body.y;
  col*=1.-.2*loose*(1.-smoothstep(.014,.014+px*1.5,abs(hem-.03)))*step(px,.012);
  col*=1.+.035*loose*(hash(vec2(floor(uv.y*body.y*260.),floor(uv.x*30.)))-.5);
  col=col/(1.+max(max(col.r,max(col.g,col.b))-.82,0.)*.75);
  col+=(hash(gl_FragCoord.xy)-.5)/255.;
  paint=vec4(clamp(col,0.,1.)*colour.a,colour.a);
}`
// One triangle over everything: blurs the shadow twice, then lays it down.
const cover=`#version 300 es
out vec2 at;void main(){at=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(at*2.-1.,0.,1.);}`
const soften=`#version 300 es
precision highp float;
in vec2 at;uniform sampler2D image;uniform vec2 reach;uniform vec3 lay;out vec4 paint;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  if(lay.z>0.){float a=texture(image,at-lay.xy).r*lay.z;paint=vec4(0.,0.,0.,a>0.?a+(hash(gl_FragCoord.xy)-.5)/160.:0.);return;}
  float sum=0.,weight=0.;
  for(int i=-8;i<=8;i++){float x=float(i)/8.,w=exp(-x*x*3.);sum+=texture(image,at+reach*x).r*w;weight+=w;}
  paint=vec4(vec3(sum/weight),1.);
}`
const along=220,across=16,small=8
const plain=(length:number)=>[-.5,0,0,-1/6,0,0,1/6,0,0,.5,0,0].map((v,i)=>i%3?v:v*length)
export type Silk={draw:(ribbons:Ribbon[],time:number)=>void,dispose:()=>void}
export function silk(canvas:HTMLCanvasElement):Silk|undefined{
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'})
  if(!gl)return
  const made:WebGLProgram[]=[]
  function program(...sources:[string,string]){
    const p=gl!.createProgram();made.push(p)
    sources.forEach((source,i)=>{
      const s=gl!.createShader(i?gl!.FRAGMENT_SHADER:gl!.VERTEX_SHADER)!
      gl!.shaderSource(s,source);gl!.compileShader(s)
      if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS)&&!gl!.isContextLost())console.error('Silk shader',gl!.getShaderInfoLog(s))
      gl!.attachShader(p,s);gl!.deleteShader(s)
    })
    gl!.linkProgram(p)
    const slots=new Map<string,WebGLUniformLocation|null>()
    return {p,ok:gl!.getProgramParameter(p,gl!.LINK_STATUS) as boolean,at:(name:string)=>{if(!slots.has(name))slots.set(name,gl!.getUniformLocation(p,name));return slots.get(name)!}}
  }
  const cloth=program(vertex,fragment),blur=program(cover,soften)
  // Leave the context itself alone: React may mount the same canvas again.
  const dispose=()=>{gl.useProgram(null);made.forEach(p=>gl.deleteProgram(p))}
  if(!cloth.ok||!blur.ok){dispose();return}
  const points=new Float32Array((along+1)*(across+1)*2),index=new Uint16Array(along*across*6)
  for(let i=0,k=0;i<=along;i++)for(let j=0;j<=across;j++){points[k++]=i/along;points[k++]=j/across}
  for(let i=0,k=0;i<along;i++)for(let j=0;j<across;j++){
    const a=i*(across+1)+j,b=a+across+1
    index.set([a,b,a+1,a+1,b,b+1],k);k+=6
  }
  const grid=gl.createVertexArray(),empty=gl.createVertexArray();gl.bindVertexArray(grid)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
  const slot=gl.getAttribLocation(cloth.p,'grid');gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,2,gl.FLOAT,false,0,0)
  const edges=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,edges)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,33,2,0,gl.RGBA,gl.FLOAT,Float32Array.from([...first,...second],v=>v/1000))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  // Two small pictures to pass the shadow between while it is blurred.
  const pads=[0,1].map(()=>{
    const image=gl.createTexture(),frame=gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_2D,image)
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]] as const)gl.texParameteri(gl.TEXTURE_2D,k,v)
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0)
    return {image,frame}
  })
  let padW=0,padH=0
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0)
  function paint(r:Ribbon,shadow:boolean){
    const at=cloth.at
    gl!.uniform4f(at('body'),r.length,r.width,...r.coil)
    gl!.uniform4f(at('wave'),...r.wave,r.phase)
    gl!.uniform4f(at('twist'),...r.twist,r.roll)
    gl!.uniform4f(at('place'),...r.at,r.size)
    gl!.uniform4f(at('mark'),r.fold,r.blade%2,r.blade<2?1:-1,canvas.width/canvas.height)
    gl!.uniform2f(at('span'),r.from,r.to)
    gl!.uniform3fv(at('path'),r.path??plain(r.length))
    gl!.uniform2f(at('turn'),...(r.turn??[0,0]))
    gl!.uniform4f(at('colour'),...r.colour,r.alpha)
    gl!.uniform1f(at('flat_'),shadow?1:0)
    gl!.drawElements(gl!.TRIANGLES,index.length,gl!.UNSIGNED_SHORT,0)
  }
  function weave(time:number){gl!.useProgram(cloth.p);gl!.bindVertexArray(grid);gl!.bindTexture(gl!.TEXTURE_2D,edges);gl!.uniform1f(cloth.at('time'),time)}
  function shadow(ribbons:Ribbon[],time:number,strength:number){
    const w=Math.ceil(canvas.width/small),h=Math.ceil(canvas.height/small),ratio=canvas.width/canvas.height
    if(w!==padW||h!==padH){padW=w;padH=h;for(const p of pads){gl!.bindTexture(gl!.TEXTURE_2D,p.image);gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA8,w,h,0,gl!.RGBA,gl!.UNSIGNED_BYTE,null)}}
    gl!.disable(gl!.DEPTH_TEST);gl!.disable(gl!.BLEND);gl!.viewport(0,0,w,h)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER,pads[0].frame);gl!.clear(gl!.COLOR_BUFFER_BIT)
    weave(time);for(const r of ribbons)if(r.shadow>0)paint(r,true)
    gl!.useProgram(blur.p);gl!.bindVertexArray(empty);gl!.uniform3f(blur.at('lay'),0,0,0)
    const pass=(from:number,to:WebGLFramebuffer|null,x:number,y:number)=>{
      gl!.bindFramebuffer(gl!.FRAMEBUFFER,to);gl!.bindTexture(gl!.TEXTURE_2D,pads[from].image)
      gl!.uniform2f(blur.at('reach'),x,y);gl!.drawArrays(gl!.TRIANGLES,0,3)
    }
    pass(0,pads[1].frame,.1/ratio,0);pass(1,pads[0].frame,0,.1)
    gl!.viewport(0,0,canvas.width,canvas.height);gl!.enable(gl!.BLEND)
    gl!.uniform3f(blur.at('lay'),.03/ratio,-.075,strength);pass(0,null,0,0)
  }
  return {dispose,draw(ribbons,time){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    const lay=(list:Ribbon[])=>{weave(time);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);for(const r of list)if(r.alpha>0)paint(r,false)}
    const under=ribbons.filter(r=>r.ground),over=ribbons.filter(r=>!r.ground),strength=Math.max(0,...over.map(r=>r.shadow))
    if(under.length){lay(under);gl.clear(gl.DEPTH_BUFFER_BIT)}
    if(strength>0)shadow(over,time,strength)
    lay(over)
  }}
}
export const base:Ribbon={colour:[.92,.92,.94],length:5,width:.5,wave:[.3,1.2,.4],coil:[0,0],twist:[.4,3,.5],at:[0,0,0],roll:0,phase:0,
  fold:0,blade:0,size:.8,from:0,to:1,alpha:1,shadow:0}
