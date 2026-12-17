import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const width = innerWidth, height = innerHeight;
const scene = new T.Scene();
scene.background = new T.Color('#37435a');
const camera = new T.PerspectiveCamera(37, width / height, .05, 40);
camera.position.set(.12, 2.12, 5.85);
const renderer = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setSize(width, height);
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
document.body.append(renderer.domElement);

function block(w,h,d,x,y,z,color,round=.03) {
  const geometry = round ? new RoundedBoxGeometry(w,h,d,2,round) : new T.BoxGeometry(w,h,d);
  return mesh(geometry,x,y,z,color);
}
function mesh(geometry,x,y,z,color){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.82}));
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;
}
function rod(from,to,r,color){
  const a=new T.Vector3(...from), b=new T.Vector3(...to), delta=b.clone().sub(a);
  const m=mesh(new T.CylinderGeometry(r,r,delta.length(),12),...a.clone().lerp(b,.5).toArray(),color);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;
}
function ellipsoid(x,y,z,a,b,c,color){
  const m=mesh(new T.SphereGeometry(1,24,16),x,y,z,color);m.scale.set(a,b,c);return m;
}

scene.add(new T.HemisphereLight('#dfecff','#7b6574',1.5));
const moon=new T.DirectionalLight('#93b8ff',1.8);moon.position.set(4,4,2);scene.add(moon);
const lamp=new T.SpotLight('#ffd2a0',34,13,Math.PI/3.4,.71,2);
lamp.position.set(-1.9,3.58,1.2);lamp.target.position.set(-.3,.9,.12);
lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.normalBias=.012;
scene.add(lamp,lamp.target);

block(11,4.5,.2,0,2.25,-2.48,'#646d87',0);
block(.16,4.5,8,-4.2,2.25,-.9,'#66738b',0);
block(11,.12,7,0,-.06,0,'#5e4b4c',0);
for(let i=0;i<22;i++)for(let j=0;j<6;j++){
  const color=['#917065','#98786a','#846461','#a17e6b'][(i*9+j*7)%4];
  block(.40,.015,1.05,(i-10.5)*.405,.009,(j-2)*1.055+(i%2)*.3,color,0);
}
block(8,.15,.08,0,.09,-2.33,'#404760');
for(let i=0;i<8;i++)block(.31,.067,.05,-3.4+i*.35,2.95,-2.33,'#56627d',0);
rod([-.95,4.1,-.12],[-.95,3.02,-.12],.017,'#33394d');
const lampShade=mesh(new T.CylinderGeometry(.145,.345,.29,32,1,true),-.95,2.96,-.12,'#ab7770');
lampShade.material.side=T.DoubleSide;
const lampGlow=new T.Mesh(new T.CircleGeometry(.305,32),new T.MeshBasicMaterial({color:'#ffdeaf',side:T.DoubleSide}));
lampGlow.position.set(-.95,2.819,-.12);lampGlow.rotation.x=Math.PI/2;scene.add(lampGlow);

const windowTexture=document.createElement('canvas');windowTexture.width=680;windowTexture.height=520;
const sky=windowTexture.getContext('2d'), grad=sky.createLinearGradient(0,0,0,520);
grad.addColorStop(0,'#1c3265');grad.addColorStop(1,'#6380a7');sky.fillStyle=grad;sky.fillRect(0,0,680,520);
sky.fillStyle='#f4e4be';sky.beginPath();sky.arc(486,105,31,0,Math.PI*2);sky.fill();
for(let i=0;i<26;i++){const x=(i*113+35)%658,y=(i*43+18)%305;sky.fillStyle=i%3?'#b1c3df':'#f0e3c6';sky.fillRect(x,y,i%3?2:3,i%3?2:3);}
sky.fillStyle='#20374f';sky.beginPath();sky.moveTo(0,520);for(let i=0;i<=20;i++)sky.lineTo(i*34,370+Math.sin(i*.53)*31+Math.cos(i*1.43)*18);sky.lineTo(680,520);sky.fill();
const windowMap=new T.CanvasTexture(windowTexture);windowMap.colorSpace=T.SRGBColorSpace;
const glass=new T.Mesh(new T.PlaneGeometry(2.12,1.67),new T.MeshBasicMaterial({map:windowMap}));
glass.position.set(1.34,2.35,-2.35);scene.add(glass);
for(const x of [.26,1.34,2.42])block(.085,1.80,.085,x,2.35,-2.28,'#b5a99d');
for(const y of [1.48,2.25,3.21])block(2.28,.085,.09,1.34,y,-2.28,'#b5a99d');
block(2.35,.09,.22,1.34,1.45,-2.24,'#a0938c');

for(const y of [.82,1.49,2.13])block(1.7,.07,.38,-2.12,y,-2.17,'#a77e62');
for(const x of [-3,-1.24])block(.09,1.50,.31,x,1.49,-2.16,'#806759');
for(let i=0;i<9;i++){
  const row=i<4?0:1, color=['#ada58a','#7f9991','#c38b74','#7e94ab'][i%4];
  block(.12+(i%3)*.026,.26+(i%4)*.019,.21,-2.78+(i-row*4)*.29,1.66+row*.66,-2.09,color);
}
for(const x of [-2.58,-2.22]){
  mesh(new T.CylinderGeometry(.12,.105,.22,22),x,.975,-2.04,'#859b93');
  for(let i=0;i<5;i++)ellipsoid(x+Math.sin(i*2.4)*.07,1.08+i*.055,-2.04,.11,.04,.075,'#7fa390');
}
block(3.44,.14,1.5,.04,1.02,.29,'#bd8e6a',.045);
block(3.25,.24,1.34,.04,.86,.29,'#6f8a8c');
for(const x of [-1.5,1.58])for(const z of [-.32,.91])block(.12,.86,.12,x,.43,z,'#667c81');
for(const x of [-1.12,-.38,.37,1.12])block(.57,.03,.02,x,.89,1.045,'#4e6571');
for(const x of [-1.1,-.36,.39,1.14])block(.19,.038,.041,x,.89,1.07,'#c7b995');
block(.55,.035,.38,.85,1.115,.52,'#a4aead').rotation.y=.30;

const pot=mesh(new T.CylinderGeometry(.25,.17,.32,32),.06,1.25,.38,'#e08a65');
mesh(new T.TorusGeometry(.236,.035,14,36),.06,1.412,.38,'#e7a27c').rotation.x=Math.PI/2;
mesh(new T.CylinderGeometry(.21,.21,.021,28),.06,1.408,.38,'#56463d');
rod([.06,1.41,.38],[.13,1.99,.36],.020,'#527f66');
for(const [x,y,tilt] of [[-.10,1.66,.44],[.29,1.74,-.55],[-.034,1.82,.70]])ellipsoid(x,y,.37,.16,.057,.046,'#7cab86').rotation.z=tilt;
for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7, m=ellipsoid(.13+Math.cos(a)*.11,2.04+Math.sin(a)*.11,.38,.15,.076,.06,'#f3ad77');
  m.rotation.z=a;
}
ellipsoid(.13,2.04,.448,.091,.091,.045,'#f5e2a6');
const shine=new T.PointLight('#ffae72',2.4,3.2,2);shine.position.set(.13,2.06,.61);scene.add(shine);

const outline='#292044';
function art(isLeft) {
  const clothes=isLeft?'#438d83':'#c26c59';
  const shade=isLeft?'#2f6867':'#8f4d53';
  const bright=isLeft?'#76c2a3':'#e69a70';
  const face=isLeft?'#e9b88b':'#fad2ae';
  const hair=isLeft?'#51394f':'#435270';
  const haircut=isLeft
    ? '<path d="M95 109Q88 60 133 45Q143 22 166 35Q214 17 242 52Q274 62 264 117L248 140L239 106L218 91Q188 118 161 107L145 124L127 104L114 147L98 133Z"/><path d="M112 81Q131 60 158 58M133 88Q152 67 178 63M183 91Q214 81 232 63" fill="none" stroke="#a87385" stroke-width="4"/>'
    : '<path d="M95 124Q91 71 117 48Q145 23 188 34Q226 21 251 52Q277 73 269 120L253 145L240 113L228 87Q194 105 165 94Q139 113 121 104L109 139Z"/><path d="M119 80Q136 58 162 54M151 80Q177 64 203 57M204 86Q222 75 234 60" fill="none" stroke="#8190af" stroke-width="4"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="500" viewBox="0 0 360 460">
  <g stroke="${outline}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
  <path d="M116 356L182 357L176 422L120 422Z M186 355L236 350L248 420L195 420Z" fill="#424965"/>
  <path d="M117 417Q146 410 172 418L176 440Q145 449 100 440Q96 432 117 417Z M196 415Q226 411 246 417Q271 426 268 442L192 443Q186 436 196 415Z" fill="#d3cdc9"/>
  <path d="M90 273Q103 231 148 218L218 220Q262 232 269 276L249 367Q181 390 110 369Z" fill="${clothes}"/>
  <path d="M111 337Q180 354 251 330L249 366Q178 388 111 367Z" fill="${shade}" stroke="none"/>
  <path d="M128 238L147 347M227 238L215 346" stroke="${bright}" stroke-width="12"/>
  <path d="M150 284Q175 294 207 284L205 321Q177 328 151 319Z" fill="${shade}" stroke-width="4"/>
  <path d="M96 272Q71 284 63 317L81 339Q105 332 115 300M252 262Q276 264 283 280L301 272L318 294Q296 323 272 321L246 300" fill="${clothes}"/>
  <path d="M291 274Q298 263 311 266L320 254Q331 248 335 256L330 268Q347 265 348 275Q352 289 334 295L310 300Q302 294 291 274Z M68 310Q52 313 53 327Q55 341 69 347Q87 354 91 341Q87 317 68 310Z" fill="${face}"/>
  <path d="M107 121Q86 105 80 129Q77 152 102 164M254 120Q278 103 284 127Q289 148 263 163" fill="${face}"/>
  <path d="M100 126Q98 66 176 62Q251 60 264 126Q278 194 226 221Q182 249 127 222Q93 199 100 126Z" fill="${face}"/>
  <path d="M101 161Q124 217 180 218Q236 217 263 169Q260 212 226 225Q181 247 127 222Q102 207 101 161Z" fill="${isLeft?'#ca927d':'#d99d91'}" stroke="none" opacity=".78"/>
  <g fill="${hair}">${haircut}</g>
  <path d="M135 135Q145 127 158 133M193 130Q205 122 220 127" fill="none" stroke-width="7"/>
  <path d="M136 152Q146 147 161 151M193 147Q205 141 221 146" fill="none" stroke-width="6"/>
  <ellipse cx="157" cy="161" rx="9" ry="13" fill="${outline}" stroke="none"/>
  <ellipse cx="214" cy="156" rx="9" ry="13" fill="${outline}" stroke="none"/>
  <g fill="#fff4e2" stroke="none"><circle cx="160" cy="156" r="2.2"/><circle cx="217" cy="151" r="2.2"/></g>
  <path d="${isLeft?'M167 190Q181 203 199 188':'M168 190Q184 185 198 195'}" fill="none" stroke-width="6"/>
  <path d="M126 181L128 185M135 179L137 184M226 176L228 181M235 174L236 179" stroke="#b26f77" stroke-width="3.5"/>
  </g></svg>`;
}

async function figure(left,x,z,scale){
  const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art(left));await image.decode();
  const stage=document.createElement('canvas');stage.width=image.width;stage.height=image.height;
  stage.getContext('2d').drawImage(image,0,0);
  const texture=new T.CanvasTexture(stage);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  const surface=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.015,side:T.DoubleSide,depthWrite:true,toneMapped:false});
  const panel=new T.Mesh(new T.PlaneGeometry(1.68*scale,2.27*scale),surface);
  panel.position.set(x,1.130*scale,z);scene.add(panel);
  panel.scale.x=left?1:-1;
  const contact=document.createElement('canvas');contact.width=contact.height=64;
  const g=contact.getContext('2d'), shade=g.createRadialGradient(32,32,3,32,32,31);
  shade.addColorStop(0,'#2d2036a3');shade.addColorStop(1,'#2d203600');g.fillStyle=shade;g.fillRect(0,0,64,64);
  const shadow=new T.Mesh(new T.PlaneGeometry(.93,.61),new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.022,z);scene.add(shadow);
}

await Promise.all([figure(true,-1.40,1.10,1.03),figure(false,1.52,1.21,.91)]);
window.DUR=1;
window.render=()=>{
  camera.lookAt(0,1.46,-.22);
  renderer.render(scene,camera);
};
window.render();
window.READY=true;
