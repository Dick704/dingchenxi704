const fragment=`#version 300 es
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
`;

// The first transition only needs two photos. Upload later pairs on demand,
// so an unused or stalled background cannot disable the rest of the exhibit.
export function createExhibit(canvas,stills,pigment){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
  if(!gl)throw Error('WebGL 2 unavailable');
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
    out vec2 uv;
    void main(){
      vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      uv=vec2(p.x,1.-p.y);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`);
  attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.disable(gl.DITHER);
  const uniform=name=>gl.getUniformLocation(program,name);
  const time=uniform('t'),aspect=uniform('aspect'),cut=uniform('cut');
  const from=uniform('fromFrame'),to=uniform('toFrame');
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  function upload(image,repeat=false){
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    const set=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v);
    const wrap=repeat?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE;
    set(gl.TEXTURE_WRAP_S,wrap);set(gl.TEXTURE_WRAP_T,wrap);
    set(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    set(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    if(gl.getError()!==gl.NO_ERROR)throw Error('GPU texture upload failed');
    return texture;
  }
  gl.activeTexture(gl.TEXTURE2);upload(pigment,true);
  ['outgoing','incoming','pigment'].forEach((name,index)=>gl.uniform1i(uniform(name),index));
  const textures=new Array(stills.length);
  let width,height,scale,maxScale,pressure=0,previous=-1;
  function viewport(){
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=Math.max(1,Math.round(height*scale));
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  function resize(){
    width=canvas.clientWidth||innerWidth;height=canvas.clientHeight||innerHeight;
    maxScale=scale=Math.min(devicePixelRatio||1,2,Math.sqrt(3400000/(width*height)));
    viewport();gl.uniform1f(aspect,width/height);previous=-1;
  }
  function quality(dt){
    if(dt>90)return;
    pressure=Math.max(0,pressure+(dt>25?2:-1));
    if(pressure>20&&scale>maxScale*.7){scale*=.85;viewport();pressure=0}
  }
  function bind(index,sampler,frame){
    const {image,x,y}=stills[index];
    gl.activeTexture(sampler);
    const file=image.currentSrc||image.src;
    if(textures[index]?.file!==file){
      if(textures[index])gl.deleteTexture(textures[index].texture);
      textures[index]={file,texture:upload(image)};
    }else gl.bindTexture(gl.TEXTURE_2D,textures[index].texture);
    const ratio=width/height*image.naturalHeight/image.naturalWidth;
    const w=Math.min(1,ratio),h=Math.min(1,1/ratio);
    gl.uniform4fv(frame,[x*(1-w)+w/2,y*(1-h)+h/2,w,h]);
  }
  const ready=i=>stills[i].image.complete&&stills[i].image.naturalWidth>0;
  function render(step){
    // During a busy transition the GPU may temporarily reduce its buffer.
    // Always finish at the device's original stage resolution.
    if(Number.isInteger(step)){
      pressure=0;
      if(scale!==maxScale){scale=maxScale;viewport()}
    }
    // At an exact boundary reuse the previous pair while the next is downloading.
    let i=Math.min(Math.floor(step),stills.length-2);
    if(step===i&&i>0&&(previous===i-1||!ready(i+1))&&ready(i-1))i--;
    if(!ready(i)||!ready(i+1))return false;
    if(i!==previous){
      bind(i,gl.TEXTURE0,from);
      bind(i+1,gl.TEXTURE1,to);
      gl.uniform1f(cut,i);previous=i;
    }
    gl.uniform1f(time,step-i);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return true;
  }
  resize();
  return {resize,quality,render};
}
