export const screenVertex=`#version 300 es
in vec2 corner;
void main(){gl_Position=vec4(corner,0.,1.);}`

/* One ray per pixel against a unit sphere. Longitude 0 faces +z, north is +y. */
export const earthFragment=`#version 300 es
precision highp float;
uniform vec2 size;
uniform vec3 eye,right,up,ahead,sun,lens;   // lens: focal length, centre shift x and y
uniform vec4 star;                          // sun on screen x, y, visibility, exposure
uniform float time,sharp;
uniform sampler2D day,lights,clouds,indiaDay,indiaLights,galaxy;
out vec4 paint;
const float PI=3.14159265;
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec2 atlas(vec3 n){return vec2(.5+atan(n.x,n.z)/(2.*PI),.5-asin(clamp(n.y,-1.,1.))/PI);}
vec3 stars(vec3 d){
  vec3 sky=texture(galaxy,atlas(normalize(d+vec3(0.,.12*d.x,0.)))).rgb;
  vec3 c=sky*vec3(.62,.7,1.)+sky*sky*vec3(2.4,2.,2.2);
  for(int i=0;i<2;i++){
    float k=i==0?95.:210.;
    vec3 cell=floor(d*k),f=fract(d*k)-.5;
    float h=hash(cell+float(i)*17.);
    if(h>.966){
      float r=length(f-(vec3(hash(cell+3.),hash(cell+7.),hash(cell+11.))-.5)*.5);
      float b=exp(-r*r*(i==0?70.:46.))*(.1+pow(hash(cell+5.),4.)*(i==0?3.4:1.5));
      b*=.8+.2*sin(time*(1.+h*3.)+h*900.);
      c+=b*mix(vec3(.65,.78,1.),vec3(1.,.82,.62),hash(cell+13.));
    }
  }
  return c;
}
void main(){
  vec2 p=(2.*gl_FragCoord.xy-size)/size.y;
  vec3 rd=normalize(ahead*lens.x+right*(p.x-lens.y)+up*(p.y-lens.z));
  float b=dot(eye,rd),c=dot(eye,eye)-1.,h=b*b-c;
  float closest=length(eye-rd*b);
  vec3 col=vec3(0.);
  // Thickness of lit air along the ray, brightest where the limb faces the sun.
  vec3 graze=normalize(eye-rd*b);
  float toward=dot(graze,sun);
  float height=closest-1.;
  float phase=pow(max(dot(rd,sun),0.),6.);
  if(h>0.&&b<0.){
    float t=-b-sqrt(h);
    vec3 n=eye+rd*t;
    float lon=atan(n.x,n.z),lat=asin(clamp(n.y,-1.,1.));
    vec2 uv=vec2(.5+lon/(2.*PI),.5-lat/PI);
    // Avoid a mipmap seam on the date line.
    vec2 gx=dFdx(uv),gy=dFdy(uv);
    if(abs(gx.x)>.5)gx.x-=sign(gx.x);
    if(abs(gy.x)>.5)gy.x-=sign(gy.x);
    vec3 land=textureGrad(day,uv,gx,gy).rgb;
    float sea=smoothstep(.015,.09,land.b-land.r*1.04);
    float town=textureGrad(lights,uv,gx,gy).r;
    float halo=textureGrad(lights,uv,gx*14.+vec2(.0012,0.),gy*14.+vec2(0.,.0012)).r;
    vec2 q=vec2((lon*180./PI-60.)/44.,(42.-lat*180./PI)/40.);
    vec2 inside=smoothstep(vec2(0.),vec2(.09),q)*smoothstep(vec2(0.),vec2(.09),1.-q);
    float near=inside.x*inside.y*sharp;
    if(near>0.){
      vec2 a=gx*vec2(360./44.,180./40.),e=gy*vec2(360./44.,180./40.);
      vec3 fine=textureGrad(indiaDay,q,a,e).rgb;
      float coast=smoothstep(.02,.075,fine.b-fine.r*1.02-fine.g*.12+.012);
      float dry=1.-coast;
      land=mix(land,mix(land,fine,dry),near);
      sea=mix(sea,coast,near);
      town=mix(town,textureGrad(indiaLights,q,a,e).r,near);
      halo=mix(halo,textureGrad(indiaLights,q,a*16.+vec2(.006,0.),e*16.+vec2(0.,.006)).r,near);
    }
    float drift=time*.00022;
    vec2 cu=vec2(uv.x-drift,uv.y);
    float cover=textureGrad(clouds,cu,gx,gy).r;
    cover=smoothstep(.12,.92,cover);
    cover*=1.-.62*near*star.w;                      // clear skies over the destination
    float ndl=dot(n,sun);
    vec3 east=normalize(vec3(n.z,0.,-n.x)),north=cross(n,east);
    vec2 tilt=vec2(dot(sun,east),-dot(sun,north))*.0016/max(.18,ndl+.25);
    float shade=smoothstep(.2,1.,textureGrad(clouds,cu+tilt,gx,gy).r)*.55;
    float light=smoothstep(-.1,.32,ndl);
    float dusk=exp(-pow((ndl-.03)*9.,2.));
    vec3 tint=mix(vec3(1.,.46,.2),vec3(1.,.97,.92),smoothstep(-.02,.34,ndl));
    vec3 water=mix(vec3(.008,.035,.09),land*.6+vec3(0.,.012,.03),.45);
    vec3 ground=mix(pow(land,vec3(1.18))*1.28,water,sea);
    vec3 v=-rd,half_=normalize(sun+v);
    float ripple=.9+.1*hash(floor(n*900.));
    float glint=pow(max(dot(n,half_),0.),220.)*.55+pow(max(dot(n,half_),0.),26.)*.07;
    vec3 lit=ground*(1.-shade*light)*1.45+sea*glint*tint*ripple;
    col=lit*light*tint;
    float night=1.-smoothstep(-.14,.1,ndl);
    vec3 moon=mix(land,vec3(.02,.06,.14),sea*.7);
    col+=moon*vec3(.035,.055,.105)*night;
    float veil=1.-cover*.72;
    float beat=.93+.07*sin(time*1.7+hash(floor(n*420.))*40.);
    vec3 lamps=vec3(1.,.55,.2)*town*1.35+vec3(1.,.86,.62)*pow(town,2.6)*2.3+vec3(1.,.42,.12)*halo*.62;
    col+=lamps*night*veil*beat;
    vec3 fluff=vec3(1.)*light*tint*1.05+vec3(1.,.42,.22)*dusk*.34+vec3(.02,.03,.055)*night+vec3(1.,.5,.2)*halo*.22*night;
    col=mix(col,fluff,cover*(.86*light+.4*(1.-light)));
    // Air between the eye and the ground.
    float rim=1.-max(dot(n,v),0.);
    vec3 air=mix(vec3(1.,.36,.12),vec3(.2,.48,1.),smoothstep(-.05,.3,ndl));
    float haze=pow(rim,3.4)*.95+pow(rim,11.)*1.1;
    col+=air*haze*smoothstep(-.24,.22,ndl)*(1.+phase*1.6);
    col+=vec3(.05,.12,.3)*pow(rim,6.)*.55*night;
    col+=vec3(1.,.3,.08)*dusk*.03*(1.-cover);
  }else{
    float out_=b<0.?max(height,0.):9.;
    float gone=1.-exp(-out_*90.);
    col=stars(rd)*gone*(1.-star.z*.55);
    float lift=smoothstep(-.34,.2,toward);
    vec3 low=mix(vec3(1.,.28,.06),vec3(.36,.62,1.),smoothstep(-.04,.24,toward));
    vec3 high=vec3(.1,.3,1.);
    col+=low*exp(-out_*210.)*lift*(1.15+phase*3.2);
    col+=high*exp(-out_*62.)*lift*(.62+phase*1.1);
    col+=vec3(.16,.34,.2)*exp(-pow((out_-.017)*330.,2.))*.09*(1.-lift);  // airglow
    col+=vec3(.05,.12,.3)*exp(-out_*120.)*.5;
    float disc=dot(rd,sun);
    col+=vec3(1.,.95,.86)*smoothstep(.99989,.99996,disc)*18.*gone;
  }
  // The star itself: core, veil, long thin rays. Hidden when the Earth is in the way.
  vec2 s=p-star.xy;
  float d=length(s),angle=atan(s.y,s.x);
  float rays=pow(abs(sin(angle*4.+.6)),42.)*.5+pow(abs(sin(angle*7.-.4)),60.)*.24;
  vec3 warm=vec3(1.,.78,.5);
  col+=star.z*(warm*.018/(d*d+.004)+warm*rays*.06/(d+.04)*exp(-d*2.2)
    +vec3(1.,.5,.2)*.2*exp(-d*3.)+vec3(.5,.66,1.)*.34*exp(-abs(s.y)*70.)*exp(-abs(s.x)*1.5));
  for(int i=1;i<5;i++){
    vec2 g=p+star.xy*(float(i)*.42-.55);
    float r=.03+.03*float(i);
    col+=star.z*mix(vec3(.3,.5,1.),vec3(1.,.5,.25),float(i)/4.)*.03*smoothstep(r,r*.86,length(g));
  }
  col*=1.08;
  col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  col=pow(clamp(col,0.,1.),vec3(1./1.12));
  col+=(hash(vec3(gl_FragCoord.xy,fract(time)*61.))-.5)/190.;
  paint=vec4(col,1.);
}`

/* Light drawn over the globe: 0 border, 1 columns above cities, 2 routes. */
export const lineVertex=`#version 300 es
precision highp float;
in vec2 corner;            // along 0..1, side -1..1
in vec4 ends;              // lon, lat, lon, lat in radians
in vec4 trait;             // order, weight, seed, unused
uniform vec2 view;
uniform vec3 eye,right,up,ahead,lens;
uniform float kind,grow,time;
out float along,side,fade,mark; out vec4 look;
vec3 point(vec2 g,float r){return r*vec3(cos(g.y)*sin(g.x),sin(g.y),cos(g.y)*cos(g.x));}
vec2 screen(vec3 p,out float z){
  vec3 q=p-eye;z=dot(q,ahead);
  return vec2(dot(q,right),dot(q,up))*lens.x/max(z,.001)+lens.yz;
}
float clear(vec3 p){
  vec3 d=p-eye;float l=length(d);d/=l;
  float b=dot(eye,d),h=b*b-dot(eye,eye)+1.;
  return h<0.||-b-sqrt(h)>l-.006?1.:0.;
}
vec3 path(float t){
  if(kind<.5)return point(mix(ends.xy,ends.zw,t),1.0016);
  if(kind<1.5)return point(ends.xy,1.+t*trait.y*.075*smoothstep(trait.x*.6,trait.x*.6+.4,grow));
  vec3 a=point(ends.xy,1.),b=point(ends.zw,1.);
  float w=acos(clamp(dot(a,b),-1.,1.));
  return (a*sin((1.-t)*w)+b*sin(t*w))/sin(w)*(1.+sin(PI_*t)*min(w*.2,.13));
}
void main(){
  float t=corner.x,z,z2;
  float reach=kind>1.5?smoothstep(trait.x*.7,trait.x*.7+.3,grow):1.;
  float u=t*reach;
  vec3 here=path(u);
  vec2 a=screen(here,z),b=screen(path(u+.012),z2);
  vec2 dir=(b-a);dir=dir/max(length(dir),1e-5);
  float px=kind<.5?1.5:kind<1.5?2.6:1.35;
  a+=vec2(-dir.y,dir.x)*corner.y*px*2.6/view.y;
  gl_Position=vec4(a.x*view.y/view.x,a.y,0.,z>0.?1.:-1.);
  along=t;side=corner.y;mark=trait.z;
  fade=clear(here)*(kind<.5?smoothstep(trait.x-.02,trait.x,grow*1.03):kind<1.5?step(.001,grow):step(.001,reach));
  look=trait;
}`.replaceAll('PI_','3.14159265')
export const lineFragment=`#version 300 es
precision highp float;
in float along,side,fade,mark; in vec4 look;
uniform float kind,grow,time,strength;
out vec4 paint;
void main(){
  float core=exp(-side*side*9.),glow=exp(-side*side*2.4)*.35;
  vec3 c;float a;
  if(kind<.5){
    float head=exp(-pow((look.x-grow)*26.,2.))*step(grow,.999);
    c=mix(vec3(1.,.72,.42),vec3(1.),head);a=.62+head*2.;
  }else if(kind<1.5){
    c=mix(vec3(1.,.93,.8),vec3(1.,.42,.16),along);a=pow(1.-along,1.5)*.85;
  }else{
    float run=fract(time*(.16+mark*.1)+mark*7.);
    float bead=exp(-pow((along-run)*17.,2.))+exp(-pow((along-run+1.)*17.,2.));
    c=mix(vec3(1.,.56,.3),vec3(1.,.95,.88),bead);a=.16+bead*1.2;
    a*=smoothstep(0.,.04,along)*smoothstep(0.,.04,1.-along)*.6+.4;
  }
  a*=(core+glow)*fade*strength;
  paint=vec4(c*a,0.);
}`
