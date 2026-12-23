import * as THREE from "three";

type Chapter = { name:string; question:string; science:string; thought:string; power:string; world:string };
const chapters:Chapter[] = [
 {name:"THE QUESTION",question:"Why am I here?",science:"THE OBSERVABLE UNIVERSE",thought:"I have read about distant galaxies, ancient stars and the beginning of time. But I have never understood the person looking at them.",power:"MOMENTUM",world:"THE FIRST LIGHT"},
 {name:"THE BEGINNING",question:"What came before the beginning?",science:"COSMIC EXPANSION",thought:"The universe was once hotter and denser. But what does 'before' mean when time itself is part of the question?",power:"GRAVITY SHIFT",world:"THE EARLY UNIVERSE"},
 {name:"THE UNKNOWN",question:"What happens to time near the edge?",science:"SPACETIME",thought:"Gravity is not simply a force pulling things down. It changes the shape of the road beneath everything.",power:"TIME CONTROL",world:"THE EVENT HORIZON"},
 {name:"THE OBSERVER",question:"Can I understand the universe without understanding myself?",science:"LIGHT & OBSERVATION",thought:"Every observation is a meeting between the universe and the one who looks.",power:"SPACE FOLD",world:"THE MIRROR REALM"},
 {name:"THE LIMIT",question:"Can one lifetime contain infinity?",science:"COSMIC DISTANCE",thought:"The farther I look, the further into the past I see. My eyes are windows through time, but they cannot see everything.",power:"ECHO",world:"THE FAR HORIZON"},
 {name:"THE INFINITE",question:"What if there is no edge?",science:"THE SHAPE OF SPACE",thought:"Every apparent ending has become another question. Perhaps the map was never the territory.",power:"RESONANCE",world:"THE INFINITE LOOP"},
 {name:"THE REALIZATION",question:"What was I really searching for?",science:"THE OBSERVABLE HORIZON",thought:"I wanted to hold the whole universe in my hands. I finally understand that I was allowed to be part of it.",power:"ALL ABILITIES",world:"THE RETURN"}
];

const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const smooth=(a:number,b:number,t:number)=>a+(b-a)*t;
const curvePoint=(t:number)=> {
 const d=1+Math.sin(t)*Math.sin(t), a=13;
 return new THREE.Vector3(a*Math.cos(t)/d,0,a*Math.sin(t)*Math.cos(t)/d);
};
const tangentAt=(t:number)=>curvePoint(t+0.002).sub(curvePoint(t-0.002)).normalize();
const laneNormal=(t:number)=>new THREE.Vector3(-tangentAt(t).z,0,tangentAt(t).x).normalize();

class AmbientScore {
 private ctx:AudioContext|null=null; private master:GainNode|null=null; private index=0; private timer=0;
 start(){if(this.ctx){void this.ctx.resume();return;} const C=window.AudioContext;if(!C)return;this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=.085;this.master.connect(this.ctx.destination);const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type="sine";o.frequency.value=55;g.gain.value=.22;o.connect(g);g.connect(this.master);o.start();}
 update(dt:number){if(!this.ctx||!this.master)return;this.timer+=dt;if(this.timer<3.4)return;this.timer=0;const notes=[110,146.83,164.81,220,164.81,146.83];const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type="sine";o.frequency.value=notes[this.index++%notes.length]??110;g.gain.setValueAtTime(.0001,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.12,this.ctx.currentTime+.25);g.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+3);o.connect(g);g.connect(this.master);o.start();o.stop(this.ctx.currentTime+3.1);}
}

export class InfinityExperience {
 private scene=new THREE.Scene();
 private camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,400);
 private renderer:THREE.WebGLRenderer;
 private clock=new THREE.Clock();
 private score=new AmbientScore();
 private root:HTMLDivElement;
 private player=new THREE.Group();
 private leftLeg=new THREE.Group(); private rightLeg=new THREE.Group(); private leftArm=new THREE.Group(); private rightArm=new THREE.Group();
 private core!:THREE.PointLight;
 private fragments:Array<{mesh:THREE.Mesh,t:number,lane:number,got:boolean}>=[];
 private hazards:Array<{mesh:THREE.Mesh,t:number,lane:number,hit:boolean}>=[];
 private stars!:THREE.Points;
 private planets:THREE.Group=new THREE.Group(); private chapterEffects:THREE.Group=new THREE.Group();
 private keys=new Set<string>();
 private hud!:HTMLDivElement; private overlay!:HTMLDivElement; private prompt!:HTMLDivElement;
 private t=0.02; private jumpQueued=false; private lane=0; private laneTarget=0; private jump=0; private jumpVelocity=0;
 private speed=.19; private dash=0; private slow=0; private elapsed=0; private gravityInverted=false;
 private chapter=0; private memories=0; private falls=0; private started=false; private paused=false; private complete=false;
 private lastMilestone=-1;
 private readonly resize=()=>{this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));};

 constructor(canvas:HTMLCanvasElement,root:HTMLDivElement){
  this.root=root;this.scene.background=new THREE.Color(0x000000);this.scene.fog=new THREE.FogExp2(0x000000,.008);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));this.renderer.setSize(innerWidth,innerHeight);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;
  this.camera.position.set(0,15,36);this.camera.lookAt(0,0,0);this.scene.add(new THREE.AmbientLight(0xffffff,.55));const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(-8,14,8);this.scene.add(key);
  this.scene.add(this.planets,this.chapterEffects);this.buildStars();const path=this.makeRibbon(1.18);const pathGlow=this.makePath(1.05,0xffffff,.13);const edgeGlow=this.makePath(.045,0xffffff,.9);this.scene.add(pathGlow,path,edgeGlow);
  this.buildCharacter();this.buildWorldObjects();this.buildChapterWorld(0);this.makeChapter();
  this.hud=document.createElement("div");this.hud.className="infinity-hud";root.append(this.hud);
  this.overlay=document.createElement("div");this.overlay.className="infinity-overlay";root.append(this.overlay);
  this.prompt=document.createElement("div");this.prompt.className="infinity-prompt";root.append(this.prompt);
  this.bind();this.showTitle();window.addEventListener("resize",this.resize);this.renderer.setAnimationLoop(this.frame);
 }
 private makeRibbon(halfWidth:number){
  const segments=700,positions=new Float32Array((segments+1)*2*3),indices:number[]=[];
  for(let i=0;i<=segments;i++){
   const t=i/segments*Math.PI*2,p=curvePoint(t),n=laneNormal(t),base=i*6;
   positions[base]=p.x+n.x*halfWidth;positions[base+1]=.035;positions[base+2]=p.z+n.z*halfWidth;
   positions[base+3]=p.x-n.x*halfWidth;positions[base+4]=.035;positions[base+5]=p.z-n.z*halfWidth;
   if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,b,c,b,d,c);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
 }
 private makePath(radius:number,color:number,opacity=1){
  const pts:THREE.Vector3[]=[];for(let i=0;i<=700;i++)pts.push(curvePoint(i/700*Math.PI*2));
  const curve=new THREE.CatmullRomCurve3(pts,true,"centripetal");
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,900,radius,12,true),new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity}));
  return mesh;
 }
 private buildStars(){
  const p=new Float32Array(5200*3);for(let i=0;i<5200;i++){p[i*3]=(Math.random()-.5)*190;p[i*3+1]=(Math.random()-.5)*100;p[i*3+2]=-Math.random()*150-25;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));this.stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.045,transparent:true,opacity:.72}));this.scene.add(this.stars);
 }
 private buildCharacter(){
  const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,metalness:.05,emissive:0xffffff,emissiveIntensity:.08});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.34,5,12),white);body.position.y=.72;
  const head=new THREE.Mesh(new THREE.SphereGeometry(.17,24,20),white);head.position.y=1.12;
  const legGeo=new THREE.CapsuleGeometry(.058,.28,4,9),armGeo=new THREE.CapsuleGeometry(.045,.24,4,9);
  this.leftLeg.position.set(-.1,.48,0);this.rightLeg.position.set(.1,.48,0);this.leftArm.position.set(-.2,.91,0);this.rightArm.position.set(.2,.91,0);
  const ll=new THREE.Mesh(legGeo,white),rr=new THREE.Mesh(legGeo,white),la=new THREE.Mesh(armGeo,white),ra=new THREE.Mesh(armGeo,white);
  ll.position.y=-.17;rr.position.y=-.17;la.position.y=-.13;ra.position.y=-.13;
  this.leftLeg.add(ll);this.rightLeg.add(rr);this.leftArm.add(la);this.rightArm.add(ra);
  this.player.add(body,head,this.leftLeg,this.rightLeg,this.leftArm,this.rightArm);
  this.core=new THREE.PointLight(0xffffff,2.2,5);this.core.position.set(0,.85,.12);this.player.add(this.core);this.scene.add(this.player);
 }
 private buildChapterWorld(index:number){
  this.chapterEffects.clear();
  const white=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,wireframe:true});
  if(index===0){
   for(let i=0;i<7;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.2+i*.62,.012,4,120),white);ring.position.set(0,1.2-i*.18,-18-i*2);ring.rotation.x=.3;this.chapterEffects.add(ring);}
  }else if(index===1){
   for(let i=0;i<9;i++){const shell=new THREE.Mesh(new THREE.SphereGeometry(1+i*.85,24,16),white);shell.position.set(0,2,-20);this.chapterEffects.add(shell);}
  }else if(index===2){
   const hole=new THREE.Mesh(new THREE.SphereGeometry(3.8,48,36),new THREE.MeshBasicMaterial({color:0x000000}));hole.position.set(0,3,-20);this.chapterEffects.add(hole);
   for(let i=0;i<4;i++){const disk=new THREE.Mesh(new THREE.TorusGeometry(4.8+i*.38,.045,6,160),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.72-i*.12}));disk.position.copy(hole.position);disk.rotation.set(1.15,.2+i*.22,.1);this.chapterEffects.add(disk);}
  }else if(index===3){
   for(let i=0;i<3;i++){const mirror=this.makePath(.055,0xffffff,.42);mirror.scale.setScalar(1.1+i*.28);mirror.position.set(0,4+i*2,-24-i*3);this.chapterEffects.add(mirror);}
  }else if(index===4){
   for(let i=0;i<13;i++){const arc=new THREE.Mesh(new THREE.TorusGeometry(3+i*1.2,.018,4,160),white);arc.position.set(0,2,-25-i*1.6);arc.rotation.y=i*.17;this.chapterEffects.add(arc);}
  }else if(index===5){
   for(let i=0;i<5;i++){const loop=this.makePath(.045,0xffffff,.65);loop.scale.setScalar(.35+i*.22);loop.position.set((i-2)*3,3+(i%2)*2,-22-i*2);this.chapterEffects.add(loop);}
  }else{
   const halo=new THREE.Mesh(new THREE.TorusGeometry(12,.08,8,220),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.82}));halo.position.set(0,4,-26);halo.rotation.x=1.15;this.chapterEffects.add(halo);
   const infinity=this.makePath(.09,0xffffff,.85);infinity.scale.setScalar(1.45);infinity.position.set(0,5,-30);this.chapterEffects.add(infinity);
  }
 }
 private buildWorldObjects(){
  const ringMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.38});
  const worlds=[{p:new THREE.Vector3(-22,10,-42),r:5},{p:new THREE.Vector3(20,16,-65),r:7},{p:new THREE.Vector3(34,-8,-40),r:3.8},{p:new THREE.Vector3(-38,-13,-72),r:5.5}];
  worlds.forEach((w,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(w.r,40,32),new THREE.MeshStandardMaterial({color:0x777777,roughness:.96,metalness:.02,emissive:0x333333,emissiveIntensity:.15}));m.position.copy(w.p);this.planets.add(m);const ring=new THREE.Mesh(new THREE.TorusGeometry(w.r*1.5,.025,6,100),ringMat);ring.position.copy(w.p);ring.rotation.set(.8+i*.3,.2,.4);this.planets.add(ring);});
  const black=new THREE.Mesh(new THREE.SphereGeometry(4,48,40),new THREE.MeshBasicMaterial({color:0x000000}));black.position.set(0,5,-28);this.planets.add(black);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(5.7,.055,8,160),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));halo.position.copy(black.position);halo.rotation.x=1.25;this.planets.add(halo);
 }
 private bind(){
  window.addEventListener("keydown",e=>{this.keys.add(e.code);if(["Space","ArrowLeft","ArrowRight","ArrowUp"].includes(e.code))e.preventDefault();if(e.code==="Escape"||e.code==="KeyP")this.pause();if(e.code==="Enter"&&!this.started)this.start();if(e.code==="KeyE")this.openArchive();if(e.code==="Space"||e.code==="ArrowUp"||e.code==="KeyW")this.jumpQueued=true;if(e.code==="KeyG"&&this.chapter>=1){this.gravityInverted=!this.gravityInverted;this.say(this.gravityInverted?"GRAVITY REVERSED":"GRAVITY RESTORED");}if(e.code==="KeyF"&&this.chapter>=3){this.t+=.38;this.say("SPACE FOLDED — DISTANCE IS NO LONGER FIXED.");}if(e.code==="ShiftLeft"||e.code==="ShiftRight")this.dash=.55;if(e.code==="KeyQ")this.slow=1.6;});
  window.addEventListener("keyup",e=>this.keys.delete(e.code));
  this.overlay.addEventListener("click",e=>{const el=e.target as HTMLElement;if(el.closest("[data-start]"))this.start();if(el.closest("[data-resume]"))this.pause(false);if(el.closest("[data-archive]"))this.openArchive();if(el.closest("[data-close]"))this.closeArchive();if(el.closest("[data-restart]"))this.restart();});
  const addTouch=(name:string,action:()=>void)=>{const b=document.createElement("button");b.className="touch-action";b.textContent=name;b.addEventListener("pointerdown",e=>{e.preventDefault();action();});this.root.append(b);};
  addTouch("◀",()=>this.laneTarget=clamp(this.laneTarget-1,-1,1));addTouch("▶",()=>this.laneTarget=clamp(this.laneTarget+1,-1,1));addTouch("JUMP",()=>{if(this.jump<=.02)this.jumpVelocity=6.5;});addTouch("DASH",()=>this.dash=.55);
 }
 private showTitle(){
  this.overlay.innerHTML='<section class="title-panel"><div class="overline">A COSMIC JOURNEY THROUGH EXISTENCE</div><div class="title-infinity">∞</div><h1>INFINITY</h1><div class="tagline">THE JOURNEY HAS NO END</div><p class="intro">One small life. One impossible question.<br>Where does the universe end — and what is my purpose?</p><button data-start class="light-button">BEGIN THE JOURNEY <span>→</span></button><div class="controls-note">MOVE A / D OR ← → &nbsp; · &nbsp; JUMP SPACE &nbsp; · &nbsp; DASH SHIFT &nbsp; · &nbsp; GRAVITY G &nbsp; · &nbsp; TIME Q &nbsp; · &nbsp; FOLD F &nbsp; · &nbsp; ARCHIVE E</div></section>';
  this.overlay.classList.remove("is-hidden");this.renderHud();
 }
 private start(){if(this.started)return;this.started=true;this.score.start();this.overlay.classList.add("is-hidden");this.say("The path is not a destination. It is a question.");}
 private say(s:string){this.prompt.textContent=s;this.prompt.classList.add("visible");window.setTimeout(()=>this.prompt.classList.remove("visible"),3200);}
 private renderHud(){
  const c=chapters[this.chapter]!;
  this.hud.innerHTML='<div class="hud-top"><span>0'+(this.chapter+1)+' / 07 &nbsp; '+c.name+'</span><span class="hud-stats">◇ '+this.memories+' / 3 &nbsp; <i>FALLS '+this.falls+'</i> &nbsp; <button data-pause>Ⅱ</button></span></div><div class="hud-bottom"><span>'+c.world+'</span><span>MEMORY ARCHIVE&nbsp; <button data-archive>OPEN [E]</button></span></div><div class="chapter-progress"><i style="width:'+Math.round(this.t/(Math.PI*2)*100)+'%"></i></div>';
  this.hud.querySelector("[data-pause]")?.addEventListener("click",()=>this.pause());
  this.hud.querySelector("[data-archive]")?.addEventListener("click",()=>this.openArchive());
 }
 private pause(force?:boolean){if(!this.started||this.complete)return;this.paused=force??!this.paused;if(this.paused){this.overlay.innerHTML='<section class="dialog-panel"><div class="overline">THE VOID IS WAITING</div><h2>PAUSED</h2><button class="light-button" data-resume>CONTINUE</button><p>Take your time. The universe will wait.</p></section>';this.overlay.classList.remove("is-hidden");}else this.overlay.classList.add("is-hidden");}
 private openArchive(){
  if(!this.started)return;this.paused=true;
  const c=chapters[this.chapter]!;
  this.overlay.innerHTML='<section class="archive-panel"><div class="overline">FIELD NOTES / '+String(this.chapter+1).padStart(2,"0")+'</div><h2>'+c.science+'</h2><p>'+c.thought+'</p><div class="archive-question">'+c.question+'</div><p class="archive-small">DISCOVERIES: '+this.memories+' / 3 &nbsp; · &nbsp; ABILITY: '+c.power+'</p><button class="light-button" data-close>RETURN TO THE JOURNEY</button></section>';
  this.overlay.classList.remove("is-hidden");
 }
 private closeArchive(){this.paused=false;this.overlay.classList.add("is-hidden");}
 private restart(){this.chapter=0;this.t=.02;this.lastMilestone=-1;this.gravityInverted=false;this.buildChapterWorld(0);this.memories=0;this.falls=0;this.makeChapter();this.started=true;this.paused=false;this.complete=false;this.overlay.classList.add("is-hidden");}
 private makeChapter(){
  this.fragments.forEach(f=>this.scene.remove(f.mesh));this.hazards.forEach(h=>this.scene.remove(h.mesh));this.fragments.forEach(f=>this.scene.remove(f.mesh));this.hazards.forEach(h=>this.scene.remove(h.mesh));this.fragments=[];this.hazards=[];
  const mat=new THREE.MeshBasicMaterial({color:0xffffff});
  const hazardMat=new THREE.MeshStandardMaterial({color:0x777777,emissive:0xffffff,emissiveIntensity:.12,roughness:.7});
  for(let i=0;i<3;i++){const t=.42+i*1.82;const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.24,1),mat);this.scene.add(gem);this.fragments.push({mesh:gem,t,lane:(i%2===0?-.65:.65),got:false});}
  for(let i=0;i<5;i++){const t=.9+i*1.12;const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),hazardMat);this.scene.add(rock);this.hazards.push({mesh:rock,t,lane:(i%2===0?.72:-.72),hit:false});}
 }
 private positionOnPath(t:number,lane:number,height=0){
  const p=curvePoint(t),n=laneNormal(t);p.addScaledVector(n,lane);p.y+=height;return p;
 }
 private nextChapter(){
  if(this.chapter>=6){this.finish();return;}
  this.chapter++;this.t=.02;this.gravityInverted=false;this.buildChapterWorld(this.chapter);this.lastMilestone=this.chapter-1;this.lane=0;this.laneTarget=0;this.memories=0;this.makeChapter();this.renderHud();
  const c=chapters[this.chapter]!;this.say("ABILITY DISCOVERED: "+c.power);this.overlay.innerHTML='<section class="dialog-panel"><div class="overline">CHAPTER 0'+(this.chapter+1)+'</div><h2>'+c.name+'</h2><p>'+c.question+'</p><button class="light-button" data-resume>CONTINUE</button></section>';this.overlay.classList.remove("is-hidden");this.paused=true;
 }
 private finish(){
  this.complete=true;this.paused=true;
  this.overlay.innerHTML='<section class="ending-panel"><div class="overline">THE LAST DISCOVERY</div><div class="title-infinity">∞</div><h2>THERE WAS<br>NEVER AN END.</h2><p>I wanted to know where everything ended.<br><br>Perhaps the purpose was never to reach the end.<br>Perhaps it was to keep discovering.</p><div class="tagline">THE JOURNEY HAS NO END</div><button class="light-button" data-restart>BEGIN AGAIN</button></section>';
  this.overlay.classList.remove("is-hidden");
 }
 private frame=()=>{
  const dt=Math.min(this.clock.getDelta(),.04);this.elapsed+=dt;
  if(this.started&&!this.paused&&!this.complete)this.update(dt);
  this.score.update(dt);this.renderer.render(this.scene,this.camera);
 };
 private update(dt:number){
  const left=this.keys.has("KeyA")||this.keys.has("ArrowLeft"),right=this.keys.has("KeyD")||this.keys.has("ArrowRight");
  if(left)this.laneTarget=clamp(this.laneTarget-dt*2.6*(this.gravityInverted?-1:1),-1.05,1.05);
  if(right)this.laneTarget=clamp(this.laneTarget+dt*2.6*(this.gravityInverted?-1:1),-1.05,1.05);
  this.lane=smooth(this.lane,this.laneTarget,1-Math.exp(-7*dt));
  if(this.jumpQueued&&this.jump<=.02){this.jumpVelocity=6.5;this.jumpQueued=false;}
  const timeScale=this.keys.has("KeyQ")||this.slow>0?.48:1;if(this.slow>0)this.slow-=dt;
  const speed=this.speed*(this.dash>0?2.4:1);if(this.dash>0)this.dash-=dt;
  this.t+=dt*speed*timeScale;
  this.jump= Math.max(0,this.jump+this.jumpVelocity*dt);this.jumpVelocity-=15*dt;if(this.jump===0&&this.jumpVelocity<0)this.jumpVelocity=0;
  const p=this.positionOnPath(this.t,this.lane,this.jump);
  const tangent=tangentAt(this.t);this.player.position.copy(p);this.player.position.y+=.08;
  this.player.rotation.y=Math.atan2(tangent.x,tangent.z);
  const running=Math.sin(this.elapsed*17);this.leftLeg.rotation.x=running*.72;this.rightLeg.rotation.x=-running*.72;this.leftArm.rotation.x=-running*.58;this.rightArm.rotation.x=running*.58;this.player.position.y+=Math.abs(running)*.025;
  this.core.intensity=2+Math.sin(this.elapsed*2)*.35;
  this.fragments.forEach(f=>{if(f.got)return;const q=this.positionOnPath(f.t,f.lane,.7+Math.sin(this.elapsed*2+f.t)*.1);f.mesh.position.copy(q);f.mesh.rotation.y+=dt;f.mesh.rotation.x+=dt*.6;if(Math.abs(this.t-f.t)<.13&&Math.abs(this.lane-f.lane)<.48&&this.jump<1.5){f.got=true;f.mesh.visible=false;this.memories++;this.say("Cosmic memory recovered.");this.renderHud();}});
  this.hazards.forEach(h=>{const q=this.positionOnPath(h.t,h.lane,.48);h.mesh.position.copy(q);h.mesh.rotation.x+=dt*.7;h.mesh.rotation.y+=dt;if(!h.hit&&Math.abs(this.t-h.t)<.09&&Math.abs(this.lane-h.lane)<.45&&this.jump<.55){h.hit=true;this.falls++;this.t+=.22;this.jumpVelocity=2.4;this.say("The universe does not punish curiosity. Try another path.");this.renderHud();}});
  this.stars.rotation.y=this.elapsed*.003;this.planets.rotation.y=Math.sin(this.elapsed*.04)*.025;
  const camPos=p.clone().addScaledVector(tangent,-7).add(new THREE.Vector3(0,4.4,0));this.camera.position.lerp(camPos,1-Math.exp(-3.5*dt));const look=p.clone().addScaledVector(tangent,4).add(new THREE.Vector3(0,1.1,0));this.camera.lookAt(look);
  const progress=this.t%(Math.PI*2);if(progress>.93*Math.PI*2&&this.lastMilestone!==this.chapter){if(this.memories>=2)this.nextChapter();else{this.say("Two memories are needed. The loop gives you another chance.");this.t=.02;this.lastMilestone=this.chapter-1;}}
  if(this.t>Math.PI*2*(this.chapter+1)){this.t=.02;this.lane=0;}
  if(this.hud.querySelector(".chapter-progress i"))(this.hud.querySelector(".chapter-progress i") as HTMLElement).style.width=Math.round(progress/(Math.PI*2)*100)+"%";
 };
}
