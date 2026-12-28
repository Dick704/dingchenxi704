var w=`#version 300 es
precision highp float;
in vec2 uv;
// Adapted from the original \u4E00\u6EF4\u6210\u9E7F \xD7 \u79BB\u6068\u70DF film shader in /works/.
// All gallery cuts use the same pigment field and capillary edge.
uniform sampler2D outgoing,incoming;
uniform vec4 fromFrame,toFrame;
uniform sampler2D pigment;
uniform float t,aspect,cut;
out vec4 frag;
float sat(float x){return clamp(x,0.,1.);}
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float smoothMirror(float v, float border){
  float d=max(abs(v-.5)-.5,0.);
  float bump=border*(1.-exp(-d/border));
  return clamp(v,0.,1.)-sign(v-.5)*bump;
}
float grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
void main(){
  float p=t+.042*sin(t*6.2831853);
  float mobile=1.-smoothstep(.48,1.02,aspect);
  bool first=cut<.5;
  vec2 ratio=vec2(aspect,1.);
  float hit=smoothstep(.11,.59,p)*(1.-smoothstep(.59,.92,p));
  float attack=smoothstep(.005,.63,p);
  float sweep=smoothstep(.03,.48,p);
  float arrive=(1.-smoothstep(.31,.985,p));
  // In the gallery the title is centered. Frame the foam underneath it.
  vec2 drift=first?mix(vec2(.5),vec2(.5,.399),mobile):vec2(.5);
  float spin=first?1.:mix(-.32,.32,mod(cut,2.));
  vec2 focus=mix(drift,vec2(.503,.505),sweep);
  vec2 Q=(uv-focus)*ratio;
  vec2 xy=Q / max(1.,aspect*.58);
  // Primary curl is anchored just inside the deer's neck, in the dark liquid.
  float radius=length(xy);
  vec2 polar=turn(-sign(spin)*(.18+.87*exp(-radius*2.65))*(attack*1.75-.74)*hit)*xy;
  polar=turn(cut*1.61)*polar;
  vec2 tc=vec2(.5)+polar*vec2(.385,.578)*(1.09-.25*hit);
  vec3 dye=texture(pigment,tc).rgb;
  vec3 fibres=texture(pigment,tc*vec2(1.29,-1.32)+vec2(-.145,1.15)).rgb;
  vec2 turb=vec2(dye.g+fibres.b,dye.b+fibres.g)-1.;
  float curl=attack*(.41+exp(-radius*2.27)*1.92);
  float moving=smoothstep(.12,.54,p);
  float rotation=.09*attack+curl*moving;
  // A curved, tilting macro camera tracks the surface as it fills the frame.
  vec2 source;
  float excess=0.;
  if(first){
    float coffeeSize=min(1.,aspect*1.15);
    float tilt=1.+.26*Q.y*hit;
    float expansion=exp2(2.45*attack*attack);
    vec2 ray=turn(-rotation)*Q*vec2(1.,1.+.095*hit)/tilt;
    vec2 A=vec2(.5)+vec2(.009,.11)*attack;
    vec2 milk=A+(ray+moving*(.036+.13*hit)*turb)/(vec2(1.77778,1.)*coffeeSize*expansion);
    source=vec2(smoothMirror(milk.x,.242),smoothMirror(milk.y,.047));
    // Carry the extra vertical distance into the feather at phone aspect ratios.
    excess=max(0.,abs(milk.y-.5)-.476);
  }else{
    // Preserve straight lines and faces until the ink crosses the picture.
    vec2 ray=turn(-rotation*spin)*Q;
    ray+=moving*(.023+.095*hit)*turb;
    source=fromFrame.xy+ray/ratio*fromFrame.zw/exp2(1.52*attack*attack);
  }
  vec3 latte=texture(outgoing,source).rgb;
  if(first){
    float feather=smoothstep(.0,.26,excess)*(1.-smoothstep(.15,.4,p))*mobile;
    latte=mix(latte,vec3(.13,.054,.026)+.075*(dye.g-.5),feather);
  }
  // Land on the same crop that will begin the next cut.
  vec2 dest=first?mix(toFrame.xy,vec2(.544,.536),arrive):toFrame.xy;
  vec2 bRay=turn(.255*spin*arrive*arrive)*((uv-.5)*ratio)/ratio*toFrame.zw;
  vec2 B=dest+bRay/exp2((first?1.34:.94)*arrive*arrive);
  vec3 drawing=texture(incoming,B).rgb;
  float w=grain(gl_FragCoord.xy)-.5;
  float lit=dot(latte,vec3(.315,.566,.119));
  float middle=smoothstep(.18,.43,p)*(1.-smoothstep(.68,.9,p));
  float cover=mix(-.176,1.315,smoothstep(.25,.81,p));
  float field=dye.r+.027*(dye.g-.5)+.055*(fibres.g-.5)+.018*(lit-.53)+.003*w;
  float edge=cover-field;
  float glaze=smoothstep(-.128,.052,edge);
  float ground=smoothstep(.038,.242,edge-.080*(fibres.b-.5));
  // Capillary darkening, suspended pale pigment and a restrained gold leaf rim.
  float wash=smoothstep(.11,.91,.6*dye.b+.4*fibres.g);
  float silk=pow(max(0.,1.-abs(2.*dye.g-1.)),7.);
  float salt=clamp(.6*dye.g+.4*fibres.b+.16*w,0.,1.);
  vec3 tea=mix(vec3(.018,.035,.045),vec3(.062,.32,.33),wash*wash);
  tea+=vec3(.50,.64,.59)*pow(salt,4.)+vec3(.06,.062,.047)*silk;
  tea*=.68+.57*smoothstep(-.015,.23,edge);
  float ridge=exp(-abs(edge+.042)*32.);
  vec3 cream=mix(latte,vec3(1.,.83,.55),ridge*(.18+.25*wash));
  vec3 result=mix(cream,tea,glaze);
  result=mix(result,drawing,ground);
  float leaf=exp(-abs(edge+.023)*190.)*(.3+.7*silk);
  float fleck=pow(sat((salt-.54)*3.65),3.)*ridge;
  result+=vec3(1.,.71,.36)*(.80*leaf+1.17*fleck+.18*ridge)*middle;
  // A separate trailing brush pass dissipates along the painted silk.
  result+=vec3(.25,.43,.40)*exp(-abs(edge-.135)*30.)*silk*.32*middle;
  // Pin both endpoints to the source pixels, including at the edges of the mask.
  result=mix(latte,result,smoothstep(.0,.12,t));
  result=mix(result,drawing,smoothstep(.88,1.,t));
  frag=vec4(result+w*.008,1.);
}
`;function X(o,x,_){let e=o.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1});if(!e)throw Error("WebGL 2 unavailable");let i=e.createProgram();function E(t,r){let a=e.createShader(t);if(e.shaderSource(a,r),e.compileShader(a),!e.getShaderParameter(a,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(a));e.attachShader(i,a),e.deleteShader(a)}if(E(e.VERTEX_SHADER,`#version 300 es
    out vec2 uv;
    void main(){
      vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      uv=vec2(p.x,1.-p.y);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`),E(e.FRAGMENT_SHADER,w),e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))throw Error(e.getProgramInfoLog(i));e.useProgram(i),e.disable(e.DITHER);let s=t=>e.getUniformLocation(i,t),k=s("t"),A=s("aspect"),M=s("cut"),P=s("fromFrame"),S=s("toFrame");e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE);let T=(t,r=!1)=>{let a=e.createTexture();e.bindTexture(e.TEXTURE_2D,a);let c=(f,m)=>e.texParameteri(e.TEXTURE_2D,f,m),n=r?e.MIRRORED_REPEAT:e.CLAMP_TO_EDGE;if(c(e.TEXTURE_WRAP_S,n),c(e.TEXTURE_WRAP_T,n),c(e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),c(e.TEXTURE_MAG_FILTER,e.LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),e.generateMipmap(e.TEXTURE_2D),e.getError()!==e.NO_ERROR)throw Error("GPU texture upload failed");return a};e.activeTexture(e.TEXTURE2),T(_,!0),e.activeTexture(e.TEXTURE0);let d=x.map(({image:t})=>T(t));["outgoing","incoming","pigment"].forEach((t,r)=>e.uniform1i(s(t),r));let u,h,l,b,p=0,g=-1,v;function R(){o.width=Math.max(1,Math.round(u*l)),o.height=Math.max(1,Math.round(h*l)),e.viewport(0,0,o.width,o.height)}function y(){u=o.clientWidth||innerWidth,h=o.clientHeight||innerHeight,b=l=Math.min(devicePixelRatio||1,2,Math.sqrt(34e5/(u*h))),R();let t=u/h;e.uniform1f(A,t),v=x.map(({image:r,x:a,y:c})=>{let n=t*r.naturalHeight/r.naturalWidth,f=Math.min(1,n),m=Math.min(1,1/n);return[a*(1-f)+f/2,c*(1-m)+m/2,f,m]}),g=-1}function I(t){t>90||(p=Math.max(0,p+(t>25?2:-1)),p>20&&l>b*.7&&(l*=.85,R(),p=0))}function U(t){let r=Math.min(Math.floor(t),d.length-2);r!==g&&(g=r,e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,d[r]),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,d[r+1]),e.uniform4fv(P,v[r]),e.uniform4fv(S,v[r+1]),e.uniform1f(M,r)),e.uniform1f(k,t-r),e.drawArrays(e.TRIANGLES,0,3)}return y(),{resize:y,quality:I,render:U}}export{X as createExhibit};
