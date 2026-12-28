'use strict';
function createRenderer(canvas,imgs) {
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL 2 unavailable')
 const pg=gl.createProgram();
 function attach(type,src){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,src); gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(pg,sh);gl.deleteShader(sh)
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){
  vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
 }`)
 attach(gl.FRAGMENT_SHADER,"#version 300 es\nprecision highp float;\nin vec2 uv;\nuniform sampler2D coffee;\nuniform sampler2D paper;\nuniform sampler2D pigment;\nuniform float t,aspect,reduceMotion;\nout vec4 frag;\nfloat sat(float x){return clamp(x,0.,1.);}\nmat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\nfloat smoothMirror(float v, float border){\n  float d=max(abs(v-.5)-.5,0.);\n  float bump=border*(1.-exp(-d/border));\n  return clamp(v,0.,1.)-sign(v-.5)*bump;\n}\nfloat grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}\nvoid main(){\n  float p=t+.042*sin(t*6.2831853);\n  float mobile=step(aspect,1.0);\n  \n  vec2 ratio=vec2(aspect,1.);\n  float anim=1.-reduceMotion;\n  float hit=smoothstep(.11,.59,p)*(1.-smoothstep(.59,.92,p))*anim;\n  float attack=smoothstep(.005,.63,p)*anim;\n  float sweep=smoothstep(.03,.48,p)*anim;\n  float arrive=(1.-smoothstep(.31,.985,p))*anim;\n  vec2 drift=mix(vec2(.664,.486),vec2(.504,.352),mobile);\n  vec2 focus=mix(drift,vec2(.503,.505),sweep);\n  vec2 Q=(uv-focus)*ratio;\n  vec2 xy=Q / max(1.,aspect*.58);\n  // Primary curl is anchored just inside the deer's neck, in the dark liquid.\n  float radius=length(xy);\n  vec2 polar=turn(-(.18+.87*exp(-radius*2.65))*(attack*1.75-.74)*hit)*xy;\n  vec2 tc=vec2(.5)+polar*vec2(.385,.578)*(1.09-.25*hit);\n  vec3 dye=texture(pigment,tc).rgb;\n  vec3 fibres=texture(pigment,tc*vec2(1.29,-1.32)+vec2(-.145,1.15)).rgb;\n  vec2 turb=vec2(dye.g+fibres.b,dye.b+fibres.g)-1.;\n  float curl=attack*(.41+exp(-radius*2.27)*1.92);\n  float moving=smoothstep(.12,.54,p)*anim;\n  float rotation=.09*attack+curl*moving;\n  // A curved, tilting macro camera tracks the surface as it fills the frame.\n  float coffeeSize=mix(min(.928,aspect*.778),min(.574,aspect*1.15),mobile);\n  float tilt=1.+.26*Q.y*hit;\n  float expansion=exp2(2.45*attack*attack);\n  vec2 ray=turn(-rotation)*Q*vec2(1.,1.+.095*hit)/tilt;\n  vec2 A=vec2(.504,.504)+vec2(.005,.106)*attack;\n  vec2 milk=A+(ray+moving*(.036+.13*hit)*turb)/(vec2(1.77778,1.)*coffeeSize*expansion);\n  vec2 mip=vec2(smoothMirror(milk.x,.242),smoothMirror(milk.y,.047));\n  vec3 latte=texture(coffee,mip).rgb;\n  // The camera lands in the central ink brushstroke below the red ribbon.\n  float bh=max(1.,aspect/1.846154);\n  vec2 span=ratio/(vec2(1.846154,1.)*bh);\n  vec2 center=vec2(mix(.5,.808,1.-smoothstep(.62,1.84,aspect)),.5);\n  center=clamp(center,span*.5,1.-span*.5);\n  center.y=mix(.22,.50,span.y);\n  vec2 dest=mix(center,vec2(.544,.536),arrive);\n  vec2 bRay=turn(.255*arrive*arrive)*((uv-.5)*span);\n  vec2 B=dest+bRay/exp2(1.34*arrive*arrive);\n  B=clamp(B,.001,.999);\n  vec3 drawing=texture(paper,B).rgb;\n  float w=grain(gl_FragCoord.xy)-.5;\n  float lit=dot(latte,vec3(.315,.566,.119));\n  float middle=smoothstep(.18,.43,p)*(1.-smoothstep(.68,.9,p))*anim;\n  float cover=mix(-.176,1.315,smoothstep(.25,.81,p));\n  float field=dye.r+.027*(dye.g-.5)+.055*(fibres.g-.5)+.018*(lit-.53)+.003*w;\n  float edge=cover-field;\n  float glaze=smoothstep(-.128,.052,edge);\n  float ground=smoothstep(.038,.242,edge-.080*(fibres.b-.5));\n  // Capillary darkening, suspended pale pigment and a restrained gold leaf rim.\n  float wash=smoothstep(.11,.91,.6*dye.b+.4*fibres.g);\n  float silk=pow(max(0.,1.-abs(2.*dye.g-1.)),7.);\n  float salt=clamp(.6*dye.g+.4*fibres.b+.16*w,0.,1.);\n  vec3 tea=mix(vec3(.018,.035,.045),vec3(.062,.32,.33),wash*wash);\n  tea+=vec3(.50,.64,.59)*pow(salt,4.)+vec3(.06,.062,.047)*silk;\n  tea*=.68+.57*smoothstep(-.015,.23,edge);\n  float ridge=exp(-abs(edge+.042)*32.);\n  vec3 cream=mix(latte,vec3(1.,.83,.55),ridge*(.18+.25*wash));\n  vec3 result=mix(cream,tea,glaze);\n  result=mix(result,drawing,ground);\n  float leaf=exp(-abs(edge+.023)*190.)*(.3+.7*silk);\n  float fleck=pow(sat((salt-.54)*3.65),3.)*ridge;\n  result+=vec3(1.,.71,.36)*(.80*leaf+1.17*fleck+.18*ridge)*middle;\n  // A separate trailing brush pass dissipates along the painted silk.\n  result+=vec3(.25,.43,.40)*exp(-abs(edge-.135)*30.)*silk*.32*middle;\n  if(reduceMotion>.5) result=mix(latte,drawing,smoothstep(.18,.82,p));\n  float fade=(1.-smoothstep(.09,.48,p))*(1.-mobile);\n  float left=1.-smoothstep(.04,.56,uv.x);\n  result*=1.-fade*(left*.63+.04);\n  result*=1.-mobile*(1.-smoothstep(.0,.23,uv.y))*.23;\n  float excess=max(0.,abs(milk.y-.5)-.476);\n  float feather=smoothstep(.0,.23,excess)*(1.-smoothstep(.15,.4,p))*mobile;\n  result=mix(result,vec3(.077,.037,.028)+.055*(dye.g-.5),feather);\n  result*=1.-.29*mobile*smoothstep(.49,.78,uv.y)*smoothstep(.6,.89,p);\n  result=mix(result,result*vec3(.81,.93,.98),.18*smoothstep(.73,1.,p));\n  frag=vec4(result+w*.008,1.);\n}\n")
 gl.linkProgram(pg)
 if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg))
 gl.useProgram(pg);gl.disable(gl.DITHER)
 const loc=name=>gl.getUniformLocation(pg,name)
 const t=loc('t'),aspect=loc('aspect'),reduce=loc('reduceMotion')
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
 imgs.forEach((img,i)=>{
  const tex=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex)
  const par=(name,val)=>gl.texParameteri(gl.TEXTURE_2D,name,val)
  par(gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);par(gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT)
  par(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  par(gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(loc(['coffee','paper','pigment'][i]),i)
 })
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU texture upload failed')
 function size(){
  const W=canvas.clientWidth,H=canvas.clientHeight
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3650000/(W*H)))
  canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr)
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.uniform1f(aspect,W/H)
 }
 function draw(p,motion){
  gl.uniform1f(t,p);gl.uniform1f(reduce,motion?1:0)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 size();return {size,draw}
}
