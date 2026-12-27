/* The sunrise over the Himalaya from the founder's portfolio, brought over unchanged.
   Every shader writes premultiplied colour. Coordinates are CSS pixels from the top left. */
export const FULL = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray;
out vec4 o;
uniform vec2 uView; uniform float uPx,uTime,uA; uniform sampler3D uNoise;
const float TAU=6.2831853;
vec2 here(){ return vec2(gl_FragCoord.x,uView.y*uPx-gl_FragCoord.y)/uPx; }
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uNoise,(i+f+.5)/64.).r; }
float n2(vec2 p){ return n3(vec3(p,.5)); }
float dith(){ return (h1(gl_FragCoord.xy)-.5)/255.; }
vec3 film(vec3 x){ x*=.92; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2)); }
vec3 body(float T){ T=clamp(T,1000.,30000.)/100.; vec3 c; c.r=T<=66.?1.:1.293*pow(T-60.,-.1332);
  c.g=T<=66.?.3901*log(T)-.6318:1.1299*pow(T-60.,-.0755); c.b=T>=66.?1.:(T<=19.?0.:.5432*log(T-10.)-1.1963); c=clamp(c,0.,1.); return c*c*(.3+.7*c); }
`;

export const STAR_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 aS;
uniform vec2 uView; uniform float uTravel,uSpeed,uA; out vec2 vP; flat out vec2 vL; flat out vec3 vC;
void main(){
  float z=fract(aS.z-uTravel)*.97+.03, z2=min(1.,z+uSpeed*(.35+z)); float F=max(uView.x,uView.y)*.5;
  vec2 a=aS.xy*F/z*.62, b=aS.xy*F/z2*.62; vec2 d=a-b; float len=length(d); vec2 t=len>.01?d/len:vec2(1.,0.), n=vec2(-t.y,t.x);
  float w=clamp((.46+aS.w*aS.w*1.35)/(z+.22),.7,3.6), pad=w+1.; int k=gl_VertexID; vec2 c=vec2(k==0||k==2||k==3?-1.:1.,k==0||k==1||k==4?-1.:1.);
  vec2 l=vec2(c.x>0.?len+pad:-pad,c.y*pad); vP=l; vL=vec2(len,w); vec2 s=uView*.5+b+t*l.x+n*l.y;
  gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.);
  float h=fract(aS.w*91.7+aS.x*7.3); vec3 tint=mix(mix(vec3(1.,.74,.50),vec3(1.,.97,.92),smoothstep(0.,.4,h)),vec3(.68,.80,1.),smoothstep(.6,1.,h));
  vC=tint*smoothstep(1.,.72,z)*smoothstep(.03,.10,z)*(.34+1.0*aS.w)*uA/(1.+len*.012); }`;

export const STAR_F = `#version 300 es
precision highp float; in vec2 vP; flat in vec2 vL; flat in vec3 vC; out vec4 o;
void main(){ float d=length(vP-vec2(clamp(vP.x,0.,vL.x),0.)); float a=exp(-d*d/(vL.y*vL.y*.42)); o=vec4(vC*a,0.); }`;

/** Everything on the ground is a satellite picture of the one patch in view (longitude 48 to 128, latitude 10 to 48).
    uReal fades those pictures in once they have loaded. Under the pointer (uPtr, uTouch) the clouds part and the towns light up. */
export const DAWN = COMMON + `
uniform vec2 uC,uSunAt,uPtr; uniform float uR,uLon,uLat,uUp,uReal,uDrift,uTouch; uniform vec3 uSun; uniform sampler2D uSoil,uRelief,uTowns,uClouds;
void main(){
  vec2 s=here(),q=(s-uC)/uR; q.y=-q.y; float r=length(q),inside=smoothstep(.75,-.75,(r-1.)*uR*uPx),up=max(0.,(r-1.)*uR),big=clamp(uView.x/1300.,.42,1.15);
  // Worked out for every pixel, sky included, so the picture stays sharp right up to the horizon.
  vec2 e=q/max(1.,r+1e-4); vec3 n=vec3(e,sqrt(max(0.,1.-dot(e,e)))); float sl=sin(uLat),cl=cos(uLat); vec3 g=vec3(n.x,n.y*cl+n.z*sl,-n.y*sl+n.z*cl);
  vec2 ll=vec2(degrees(uLon+atan(g.x,g.z)),degrees(asin(clamp(g.y,-1.,1.)))),uv=vec2((ll.x-48.)/80.,(48.-ll.y)/38.),dx=dFdx(uv),dy=dFdy(uv);
  // Air: a bright skin on the horizon, then blue thinning into black. Low towards the sun it turns to gold.
  float side=dot(e,normalize(uSunAt-uC)),near=exp(-(1.-side)*26.),lit=smoothstep(-.35,.5,dot(vec3(e,0.),uSun)),deep=clamp(uR*.03,16.,62.);
  vec3 blue=vec3(.05,.20,.80)*exp(-up/deep)+vec3(.16,.50,1.)*.8*exp(-up/(deep*.34))+vec3(.75,.92,1.)*.9*exp(-up/(deep*.085)),gold=vec3(1.,.42,.13)*1.5*exp(-up/(deep*.30))+vec3(1.,.70,.40)*exp(-up/(deep*.12));
  vec3 sky=(blue*(.32+.68*uUp)+gold*near*uUp)*lit;
  float ds=length(s-uSunAt)/big; vec3 glare=vec3(1.,.88,.70)*(1.5*exp(-ds/44.)+.36*exp(-ds/200.))*uUp+vec3(1.,.72,.45)*exp(-abs(s.y-uSunAt.y)/2.2)*exp(-abs(s.x-uSunAt.x)/(330.*big))*.5*uUp;
  sky+=glare+vec3(1.,.93,.82)*(smoothstep(35.,24.,ds)*9.+1.6*exp(-ds/19.))*uUp; vec3 col=sky;
  if(inside>0.){
    float mu=dot(n,uSun),sunny=max(mu,0.); vec3 day=textureGrad(uSoil,uv,dx,dy).rgb; day=mix(vec3(.004,.016,.045),day*day,uReal);
    float hill=(textureGrad(uRelief,uv,dx,dy).r*2.-1.)*uReal,wet=smoothstep(.0,.012,day.b-day.r)*smoothstep(.10,.03,day.g);
    vec2 turn=vec2(1.42,1.25),cv=uv*turn+vec2(uDrift,.06),cx=dx*turn,cy=dy*turn; float fine=(n2(ll*vec2(7.,8.5))-.5)*.5+(n2(ll*vec2(19.,23.)+7.)-.5)*.3;
    float c0=textureGrad(uClouds,cv,cx,cy).r,c1=textureGrad(uClouds,cv+vec2(.0042,-.0075),cx,cy).r,cloud=smoothstep(.20,1.05,c0+fine*c0*(1.-c0)*2.4)*.92*uReal,shade=smoothstep(.12,.8,c1)*uReal;
    float hand=0.; if(uTouch>.004){ vec2 to=(s-uPtr)/(170.*big); hand=smoothstep(.05,.95,exp(-dot(to,to)*(.75+fine*1.6)))*uTouch; cloud*=1.-.9*hand; shade*=1.-.9*hand; }
    // Sunlight reddens as it skims the edge of the day.
    vec3 ray=exp(-vec3(.030,.082,.200)/(sunny+.05))*smoothstep(-.04,.16,mu)*2.6; float day01=smoothstep(-.10,.22,mu);
    vec3 land=mix(day*1.25,vec3(.004,.022,.062)+day*.8,wet); float slope=clamp(1.+hill*mix(2.1,1.35,smoothstep(.1,.6,mu)),.05,2.4);
    vec3 k=land*(ray*(.25+sunny)*slope*(1.-.62*shade*(1.-cloud))+vec3(.09,.17,.34)*day01*(.5+.5*slope));
    k+=ray*wet*pow(max(0.,dot(n,normalize(uSun+vec3(0.,0.,1.)))),60.)*.22*(1.-shade);
    vec3 top=vec3(.80,.84,.90)*(ray*(.24+sunny)*clamp(1.+(c0-c1)*2.4,.35,1.7)+vec3(.10,.17,.32)*day01+vec3(.0025,.004,.008)); k=mix(k,top,cloud);
    float dark=1.-smoothstep(-.06,.20,mu); k*=1.-.62*hand; float town=textureGrad(uTowns,uv,dx,dy).r*uReal; k+=(vec3(1.,.55,.20)*town*1.5+vec3(1.,.80,.52)*town*town*town*2.6)*max(dark*(1.+hand*1.6),hand*1.5)*(1.-cloud*.86);
    k+=vec3(.0012,.0022,.0050)*(1.-day01);
    // The air lies thicker towards the horizon.
    float thick=exp(-n.z*6.2); k=mix(k,(vec3(.20,.47,.95)*.62+vec3(1.,.50,.20)*near*uUp*.6)*lit*(.30+.70*uUp),clamp(thick*.86,0.,1.)*smoothstep(-.25,.3,mu)); k+=(vec3(.75,.92,1.)*.75+gold*near*uUp*.35)*exp(-n.z*22.)*lit*(.32+.68*uUp);
    k+=glare*.42*smoothstep(-26.,16.,length(uSunAt-uC)-uR); k*=1.-.80*smoothstep(uView.y-110.,uView.y-22.,s.y);   // keeps the footer readable
    col=mix(sky,k,inside); }
  col=film(col); float veil=smoothstep(.12,.62,max(col.g,col.b));   // bright air hides the stars behind it
  o=vec4(col*uA+dith(),max(inside,veil)*uA); }`;

/** Shooting stars, one quad each. uStar holds two vec4 per star: head and tail, then heat, flash and how far the flash has spread. */
export const FALLS = 6
export const METEOR_V = `#version 300 es
precision highp float;
uniform vec2 uView; uniform vec4 uStar[${FALLS * 2}]; out vec2 vP; flat out float vL; flat out vec3 vH;
void main(){
  vec4 a=uStar[gl_InstanceID*2],b=uStar[gl_InstanceID*2+1]; vec2 d=a.zw-a.xy; float len=length(d),pad=b.y>0.?260.:60.; vec2 t=len>.01?d/len:vec2(1.,0.),n=vec2(-t.y,t.x);
  int k=gl_VertexID; vec2 c=vec2(k==0||k==2||k==3?-1.:1.,k==0||k==1||k==4?-1.:1.),l=vec2(c.x>0.?len+pad:-pad,c.y*pad); vP=l; vL=len; vH=b.xyz;
  vec2 s=a.xy+t*l.x+n*l.y; gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.); }`;

export const METEOR_F = `#version 300 es
precision highp float; in vec2 vP; flat in float vL; flat in vec3 vH; out vec4 o;
void main(){
  float u=clamp(vP.x/max(vL,1.),0.,1.),off=length(vP-vec2(clamp(vP.x,0.,vL),0.)),r=length(vP),fade=(1.-u)*(1.-u),w=mix(1.9,.5,u);
  vec3 c=(mix(vec3(1.,.97,.90),vec3(.42,.66,1.),smoothstep(0.,.55,u))*exp(-off*off/(w*w))+vec3(.30,.52,1.)*.20*exp(-off/7.))*fade*vH.x;
  c+=(vec3(1.,.96,.88)*exp(-r*r/14.)*1.4+vec3(1.,.78,.50)*.38*exp(-r/11.))*vH.x;
  if(vH.y>0.){ c+=vec3(1.,.90,.74)*(1.5*exp(-r/16.)+.34*exp(-r/62.))*vH.y*smoothstep(258.,150.,r);
    // It breaks into a few embers that carry on the way it was going.
    for(int i=0;i<9;i++){ float k=float(i),far=.35+.65*fract(k*.618+.13),an=(fract(k*.755+.4)-.5)*2.1; vec2 to=vec2(-cos(an),sin(an))*far*vH.z,w=vP-to; float d=dot(w,w)/(1.2+2.2*fract(k*.37)); c+=mix(vec3(1.,.95,.85),vec3(1.,.58,.26),far)*(exp(-d)+.10*exp(-sqrt(d)*.5))*sqrt(vH.y)*1.2; } }
  o=vec4(c,0.); }`;
