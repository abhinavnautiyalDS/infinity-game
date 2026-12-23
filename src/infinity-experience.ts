import * as THREE from "three";

type Mission = { id:string; title:string; detail:string; target:string; done:boolean };
type Hotspot = { id:string; title:string; subtitle:string; position:THREE.Vector3; object:THREE.Group; radius:number };
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

class Soundscape {
 private ctx:AudioContext|null=null; private master:GainNode|null=null; private drone:OscillatorNode|null=null;
 start(){if(this.ctx){void this.ctx.resume();return;}const C=window.AudioContext;if(!C)return;this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=.12;this.master.connect(this.ctx.destination);this.drone=this.ctx.createOscillator();const g=this.ctx.createGain();this.drone.type="sine";this.drone.frequency.value=54;g.gain.value=.16;this.drone.connect(g);g.connect(this.master);this.drone.start();}
 tone(freq:number=440,duration=.5){if(!this.ctx||!this.master)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type="sine";o.frequency.value=freq;g.gain.setValueAtTime(.0001,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.18,this.ctx.currentTime+.035);g.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+duration);o.connect(g);g.connect(this.master);o.start();o.stop(this.ctx.currentTime+duration+.05);}
}

export class InfinityExperience {
 private scene=new THREE.Scene(); private camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,1200);
 private renderer:THREE.WebGLRenderer; private clock=new THREE.Clock(); private root:HTMLDivElement; private sound=new Soundscape();
 private player=new THREE.Group(); private torso!:THREE.Mesh; private helmet!:THREE.Mesh; private visor!:THREE.Mesh; private leftLeg=new THREE.Group(); private rightLeg=new THREE.Group(); private leftArm=new THREE.Group(); private rightArm=new THREE.Group(); private chestLight!:THREE.PointLight;
 private keys=new Set<string>(); private hotspots:Hotspot[]=[]; private particles:THREE.Points[]=[]; private interactTarget:Hotspot|null=null;
 private yaw=Math.PI; private pitch=.18; private cameraDistance=8; private dragging=false; private lastPointer={x:0,y:0}; private velocity=new THREE.Vector3(); private grounded=true; private jumping=false;
 private hud!:HTMLDivElement; private overlay!:HTMLDivElement; private prompt!:HTMLDivElement; private toast!:HTMLDivElement; private missionList!:HTMLDivElement;
 private missions:Mission[]=[
  {id:"telescope",title:"ALIGN THE OBSERVATORY",detail:"Use the primary telescope to inspect the Andromeda field.",target:"PRIMARY TELESCOPE",done:false},
  {id:"dish",title:"TRACE THE ANOMALOUS SIGNAL",detail:"Tune the radio array and isolate the repeating deep-space signal.",target:"RADIO ARRAY",done:false},
  {id:"archive",title:"ANALYSE THE SIGNAL",detail:"Compare the signal with the observatory's cosmic reference archive.",target:"RESEARCH TERMINAL",done:false},
  {id:"launch",title:"BEGIN THE EXPEDITION",detail:"Take the signal coordinates to the launch control.",target:"MISSION CONTROL",done:false}
 ];
 private time=0; private running=false; private paused=false; private introDone=false; private finished=false; private walking=0; private world!:THREE.Group; private stars!:THREE.Points; private signalBeam!:THREE.Mesh; private ship!:THREE.Group; private shipLight!:THREE.PointLight;
 private readonly resize=()=>{this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));};
 constructor(canvas:HTMLCanvasElement,root:HTMLDivElement){
  this.root=root;this.scene.background=new THREE.Color(0x02050b);this.scene.fog=new THREE.FogExp2(0x07101d,.0038);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));this.renderer.setSize(innerWidth,innerHeight);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.18;
  this.scene.add(new THREE.HemisphereLight(0x9bbce8,0x11131b,1.2));const moon=new THREE.DirectionalLight(0xc9dcff,2.1);moon.position.set(-35,55,25);this.scene.add(moon);const fill=new THREE.PointLight(0x3b91d9,36,90);fill.position.set(18,10,-22);this.scene.add(fill);
  this.world=new THREE.Group();this.scene.add(this.world);this.buildSky();this.buildEnvironment();this.buildCharacter();this.createInterface();this.bind();this.showTitle();window.addEventListener("resize",this.resize);this.renderer.setAnimationLoop(this.frame);
 }
 private mat(color:number,roughness=.7,metalness=0,emissive=0,emissiveIntensity=0){return new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity});}
 private box(parent:THREE.Object3D,name:string,pos:THREE.Vector3,size:THREE.Vector3,material:THREE.Material){const m=new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z),material);m.name=name;m.position.copy(pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 private buildSky(){
  const count=10000,p=new Float32Array(count*3),c=new Float32Array(count*3);
  for(let i=0;i<count;i++){const radius=180+Math.random()*550,theta=Math.random()*Math.PI*2,phi=Math.acos(2*Math.random()-1);p[i*3]=radius*Math.sin(phi)*Math.cos(theta);p[i*3+1]=radius*Math.cos(phi);p[i*3+2]=radius*Math.sin(phi)*Math.sin(theta);const tint=Math.random();c[i*3]=.65+tint*.35;c[i*3+1]=.75+tint*.2;c[i*3+2]=.9;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("color",new THREE.BufferAttribute(c,3));this.stars=new THREE.Points(g,new THREE.PointsMaterial({size:.85,vertexColors:true,transparent:true,opacity:.92,sizeAttenuation:true}));this.scene.add(this.stars);
  const galaxy=new THREE.Group();galaxy.position.set(-180,95,-430);galaxy.rotation.set(.55,-.42,.18);this.scene.add(galaxy);
  const disk=new THREE.Mesh(new THREE.RingGeometry(15,92,128),new THREE.MeshBasicMaterial({color:0x668bb9,transparent:true,opacity:.12,side:THREE.DoubleSide}));galaxy.add(disk);
  for(let i=0;i<700;i++){const a=Math.random()*Math.PI*2,r=18+Math.random()*72;const dot=new THREE.Mesh(new THREE.SphereGeometry(.35+Math.random()*.55,5,5),new THREE.MeshBasicMaterial({color:Math.random()>.5?0xb8d9ff:0x7898c2,transparent:true,opacity:.2+Math.random()*.5}));dot.position.set(Math.cos(a)*r,(Math.random()-.5)*2,Math.sin(a)*r);galaxy.add(dot);}
  const moon=new THREE.Mesh(new THREE.SphereGeometry(27,48,40),this.mat(0x6b7482,1,0,0x111827,.15));moon.position.set(145,65,-330);this.scene.add(moon);
  const moonGlow=new THREE.Mesh(new THREE.SphereGeometry(28,48,40),new THREE.MeshBasicMaterial({color:0x5b8ec8,transparent:true,opacity:.055,side:THREE.BackSide}));moon.add(moonGlow);
  this.makeStarCloud(new THREE.Vector3(0,0,0),260,900,0x6e9dcf,.42);
 }
 private makeStarCloud(center:THREE.Vector3,radius:number,count:number,color:number,opacity:number){const a=new Float32Array(count*3);for(let i=0;i<count;i++){const theta=Math.random()*Math.PI*2,r=Math.random()*radius;a[i*3]=center.x+Math.cos(theta)*r;a[i*3+1]=center.y+(Math.random()-.5)*radius*.14;a[i*3+2]=center.z+Math.sin(theta)*r;}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(a,3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color,size:.7,transparent:true,opacity}));this.scene.add(pts);this.particles.push(pts);}
 private buildEnvironment(){
  const ground=this.mat(0x111722,.96),edge=this.mat(0x283343,.65,.35),white=this.mat(0xb8c5d4,.38,.55),dark=this.mat(0x090d14,.5,.45),glass=new THREE.MeshPhysicalMaterial({color:0x23445d,metalness:.65,roughness:.12,transparent:true,opacity:.46,clearcoat:1});
  const floor=this.box(this.world,"OBSERVATORY PLATFORM",new THREE.Vector3(0,-.55,0),new THREE.Vector3(115,1,105),ground);floor.receiveShadow=true;
  this.box(this.world,"PLATFORM EDGE",new THREE.Vector3(0,-1.15,0),new THREE.Vector3(117,.35,107),edge);
  // Subtle engraved navigation grid and runway lights.
  for(let x=-54;x<=54;x+=6)this.box(this.world,"FLOOR GRID",new THREE.Vector3(x,-.035,0),new THREE.Vector3(.025,.012,100),new THREE.MeshBasicMaterial({color:0x263548,transparent:true,opacity:.32}));
  for(let z=-48;z<=48;z+=6)this.box(this.world,"FLOOR GRID",new THREE.Vector3(0,-.034,z),new THREE.Vector3(112,.012,.025),new THREE.MeshBasicMaterial({color:0x263548,transparent:true,opacity:.32}));
  // Observatory building with glass dome.
  const building=new THREE.Group();building.position.set(-25,0,-17);this.world.add(building);
  this.box(building,"OBSERVATORY BASE",new THREE.Vector3(0,3,0),new THREE.Vector3(29,6,23),dark);
  this.box(building,"OBSERVATORY LOWER TRIM",new THREE.Vector3(0,.15,0),new THREE.Vector3(30,.35,24),edge);
  for(let x=-12;x<=12;x+=6){const pane=this.box(building,"BLUE GLASS",new THREE.Vector3(x,3.1,11.57),new THREE.Vector3(4.6,4.3,.12),glass);pane.material=glass;}
  for(let x=-12;x<=12;x+=6)this.box(building,"WINDOW MULLION",new THREE.Vector3(x,3.1,11.48),new THREE.Vector3(.12,4.8,.16),white);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(12,48,32,0,Math.PI*2,0,Math.PI/2),new THREE.MeshPhysicalMaterial({color:0x23394e,metalness:.55,roughness:.25,transparent:true,opacity:.32,side:THREE.DoubleSide,wireframe:false}));dome.position.set(0,6,0);building.add(dome);
  const domeRibMat=new THREE.MeshBasicMaterial({color:0x8ab8e8,transparent:true,opacity:.3});
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const rib=new THREE.Mesh(new THREE.TorusGeometry(11.9,.045,5,80,Math.PI),domeRibMat);rib.rotation.set(Math.PI/2,0,a);rib.position.y=6;building.add(rib);}
  // Tall communications mast.
  const mast=new THREE.Group();mast.position.set(29,0,-25);this.world.add(mast);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.18,.3,19,12),white);pole.position.y=9.5;mast.add(pole);
  for(let y=4;y<17;y+=3){const ring=new THREE.Mesh(new THREE.TorusGeometry(.45,.045,6,20),white);ring.rotation.x=Math.PI/2;ring.position.y=y;mast.add(ring);}
  const dish=new THREE.Group();dish.position.set(0,18,0);mast.add(dish);
  const dishMesh=new THREE.Mesh(new THREE.SphereGeometry(4,32,20,0,Math.PI*2,0,Math.PI/2),white);dishMesh.rotation.x=Math.PI;dish.add(dishMesh);
  const dishArm=this.box(dish,"DISH SUPPORT",new THREE.Vector3(0,-2.3,0),new THREE.Vector3(.18,4.5,.18),edge);
  this.addHotspot("dish","RADIO ARRAY","Trace the repeating deep-space signal",new THREE.Vector3(29,0,-25),dish,9);
  this.signalBeam=new THREE.Mesh(new THREE.ConeGeometry(1.2,34,24,1,true),new THREE.MeshBasicMaterial({color:0x65baff,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false}));this.signalBeam.position.set(29,34,-25);this.signalBeam.visible=false;this.world.add(this.signalBeam);
  // Main telescope and instrument platform.
  const telescope=new THREE.Group();telescope.position.set(-17,0,-12);this.world.add(telescope);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(2.5,3.2,1.3,32),edge);base.position.y=.25;telescope.add(base);
  const mount=new THREE.Mesh(new THREE.CylinderGeometry(.4,.8,3.2,16),white);mount.position.y=2;telescope.add(mount);
  const tube=new THREE.Group();tube.position.set(0,3.8,0);tube.rotation.x=-.62;telescope.add(tube);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.35,8,32),white);barrel.rotation.z=Math.PI/2;barrel.position.x=3.4;tube.add(barrel);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1.18,.16,10,48),new THREE.MeshBasicMaterial({color:0x9fd5ff,transparent:true,opacity:.85}));rim.rotation.y=Math.PI/2;rim.position.x=7.4;tube.add(rim);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(1.05,40),new THREE.MeshBasicMaterial({color:0x4d9bdc,transparent:true,opacity:.52,side:THREE.DoubleSide}));lens.rotation.y=Math.PI/2;lens.position.x=7.42;tube.add(lens);
  this.addHotspot("telescope","PRIMARY TELESCOPE","Align the optics and inspect the Andromeda field",new THREE.Vector3(-17,0,-12),telescope,8);
  // Research terminal / holographic star map.
  const terminal=new THREE.Group();terminal.position.set(-5,0,18);this.world.add(terminal);
  this.box(terminal,"TERMINAL PEDESTAL",new THREE.Vector3(0,1.1,0),new THREE.Vector3(3.8,2.2,2.8),dark);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.1),new THREE.MeshBasicMaterial({color:0x12395b,transparent:true,opacity:.9,side:THREE.DoubleSide}));screen.position.set(0,3.1,-.4);terminal.add(screen);
  const screenFrame=new THREE.Mesh(new THREE.BoxGeometry(3.45,2.35,.16),edge);screenFrame.position.set(0,3.1,-.5);terminal.add(screenFrame);
  const holo=new THREE.Group();holo.position.set(0,5,0);terminal.add(holo);
  const holoSphere=new THREE.Mesh(new THREE.SphereGeometry(1.2,32,24),new THREE.MeshBasicMaterial({color:0x4d9de0,wireframe:true,transparent:true,opacity:.42}));holo.add(holoSphere);
  for(let i=0;i<3;i++){const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.6+i*.3,.012,4,80),new THREE.MeshBasicMaterial({color:0x9acfff,transparent:true,opacity:.55}));orbit.rotation.set(.4+i*.5,.2,0);holo.add(orbit);}
  this.addHotspot("archive","RESEARCH TERMINAL","Compare the signal with the cosmic reference archive",new THREE.Vector3(-5,0,18),terminal,7);
  // Mission control / launch control.
  const control=new THREE.Group();control.position.set(31,0,22);this.world.add(control);
  this.box(control,"CONTROL ROOM",new THREE.Vector3(0,2.6,0),new THREE.Vector3(16,5.2,11),dark);
  this.box(control,"CONTROL ROOM ROOF",new THREE.Vector3(0,5.3,0),new THREE.Vector3(17,.35,12),edge);
  for(let x=-6;x<=6;x+=4){const pane=this.box(control,"CONTROL GLASS",new THREE.Vector3(x,2.8,5.55),new THREE.Vector3(3.5,3.8,.1),glass);pane.material=glass;}
  const controlScreen=this.box(control,"LAUNCH DISPLAY",new THREE.Vector3(0,4.2,5.5),new THREE.Vector3(4,.08,.1),new THREE.MeshBasicMaterial({color:0x54aaff}));controlScreen.rotation.z=0;
  this.addHotspot("launch","MISSION CONTROL","Confirm the coordinates and begin the expedition",new THREE.Vector3(31,0,22),control,10);
  // Small launch craft and pad.
  this.ship=new THREE.Group();this.ship.position.set(47,0,-13);this.world.add(this.ship);
  const hull=this.mat(0xbac6d4,.28,.72),black=this.mat(0x101722,.3,.5),blue=new THREE.MeshBasicMaterial({color:0x67c7ff});
  const fuselage=new THREE.Mesh(new THREE.CapsuleGeometry(1.45,8,8,16),hull);fuselage.rotation.x=Math.PI/2;fuselage.position.y=3.5;this.ship.add(fuselage);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(1.42,3,32),hull);nose.rotation.x=-Math.PI/2;nose.position.set(0,3.5,-9);this.ship.add(nose);
  for(const side of [-1,1]){const fin=this.box(this.ship,"CRAFT FIN",new THREE.Vector3(side*1.9,2.6,2.4),new THREE.Vector3(.18,2.2,3.6),black);fin.rotation.z=side*.28;}
  const windowMesh=new THREE.Mesh(new THREE.SphereGeometry(.78,24,16),new THREE.MeshPhysicalMaterial({color:0x4e9acb,metalness:.6,roughness:.1,transparent:true,opacity:.85}));windowMesh.position.set(0,4.15,-1.7);this.ship.add(windowMesh);
  this.shipLight=new THREE.PointLight(0x4faeff,0,18);this.shipLight.position.set(0,1,0);this.ship.add(this.shipLight);
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(8,9,.4,48),edge);pad.position.set(47,-.1,-13);this.world.add(pad);
  for(let i=0;i<8;i++){const light=new THREE.Mesh(new THREE.SphereGeometry(.14,8,8),new THREE.MeshBasicMaterial({color:0x67bfff}));const a=i*Math.PI/4;light.position.set(47+7*Math.cos(a),.25,-13+7*Math.sin(a));this.world.add(light);}
  // Perimeter beacons and equipment crates.
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2,x=Math.cos(a)*51,z=Math.sin(a)*46;const beacon=new THREE.Group();beacon.position.set(x,0,z);this.world.add(beacon);const post=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,1.2,8),edge);post.position.y=.6;beacon.add(post);const lamp=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),new THREE.MeshBasicMaterial({color:0x65baff}));lamp.position.y=1.25;beacon.add(lamp);const light=new THREE.PointLight(0x3b91d9,1.2,5);light.position.y=1.4;beacon.add(light);}
  for(let i=0;i<9;i++){const crate=this.box(this.world,"SUPPLY CASE",new THREE.Vector3(-45+(i%3)*3,.8,22+Math.floor(i/3)*3),new THREE.Vector3(2.2,1.6,2.2),edge);crate.rotation.y=(i%2)*.18;}
  // Distant mountain silhouettes and landing lights.
  for(let i=0;i<34;i++){const x=-170+i*10;const h=14+Math.sin(i*2.7)*8+Math.random()*14;const peak=new THREE.Mesh(new THREE.ConeGeometry(9,h,5),this.mat(0x111b29,1,0));peak.position.set(x,-h/2-1,-95-Math.random()*22);this.scene.add(peak);}
  // Searchlight cones.
  const beam=new THREE.Mesh(new THREE.ConeGeometry(9,45,24,1,true),new THREE.MeshBasicMaterial({color:0x4b94d2,transparent:true,opacity:.045,side:THREE.DoubleSide,depthWrite:false}));beam.position.set(-25,22,-17);beam.rotation.x=Math.PI;this.world.add(beam);
 }
 private addHotspot(id:string,title:string,subtitle:string,pos:THREE.Vector3,obj:THREE.Group,radius:number){const marker=new THREE.Group();marker.position.set(pos.x,4,pos.z);this.world.add(marker);const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.025,6,48),new THREE.MeshBasicMaterial({color:0x75c4ff,transparent:true,opacity:.85}));ring.rotation.x=Math.PI/2;marker.add(ring);const dot=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial({color:0xffffff}));dot.position.y=.1;marker.add(dot);this.hotspots.push({id,title,subtitle,position:pos.clone(),object:marker,radius});}
 private buildCharacter(){
  const suit=this.mat(0xdce4ed,.34,.42,0x50677f,.12),dark=this.mat(0x121a25,.35,.65),joint=this.mat(0x465363,.5,.55),visorMat=new THREE.MeshPhysicalMaterial({color:0x07121e,metalness:.82,roughness:.12,clearcoat:1,clearcoatRoughness:.05,emissive:0x061a2b,emissiveIntensity:.35});
  this.torso=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.75,8,16),suit);this.torso.position.y=1.55;this.player.add(this.torso);
  this.helmet=new THREE.Mesh(new THREE.SphereGeometry(.47,32,24),suit);this.helmet.position.set(0,2.45,0);this.player.add(this.helmet);
  this.visor=new THREE.Mesh(new THREE.SphereGeometry(.405,32,24,0,Math.PI*2,0,Math.PI),visorMat);this.visor.scale.set(1,.78,.5);this.visor.position.set(0,2.48,-.19);this.player.add(this.visor);
  const pack=this.box(this.player,"LIFE SUPPORT",new THREE.Vector3(0,1.62,.42),new THREE.Vector3(.72,.95,.42),dark);
  for(const side of [-1,1]){const can=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.7,12),joint);can.position.set(side*.34,1.62,.5);this.player.add(can);const light=new THREE.PointLight(0x5ebcff,1.2,2);light.position.set(side*.35,1.8,.7);this.player.add(light);}
  this.leftLeg.position.set(-.23,.95,0);this.rightLeg.position.set(.23,.95,0);this.leftArm.position.set(-.52,1.9,0);this.rightArm.position.set(.52,1.9,0);
  const legGeo=new THREE.CapsuleGeometry(.15,.68,5,12),armGeo=new THREE.CapsuleGeometry(.13,.65,5,12);
  const makeLimb=(group:THREE.Group,geo:THREE.BufferGeometry)=>{const m=new THREE.Mesh(geo,suit);m.position.y=-.42;group.add(m);const jointMesh=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),joint);jointMesh.position.y=-.78;group.add(jointMesh);};
  makeLimb(this.leftLeg,legGeo);makeLimb(this.rightLeg,legGeo);makeLimb(this.leftArm,armGeo);makeLimb(this.rightArm,armGeo);
  this.player.add(this.leftLeg,this.rightLeg,this.leftArm,this.rightArm);
  const chest=new THREE.Mesh(new THREE.CircleGeometry(.13,24),new THREE.MeshBasicMaterial({color:0x8bd2ff}));chest.position.set(0,1.7,-.425);this.player.add(chest);
  this.chestLight=new THREE.PointLight(0x62baff,2.4,7);this.chestLight.position.set(0,1.7,-.55);this.player.add(this.chestLight);
  const belt=this.box(this.player,"UTILITY BELT",new THREE.Vector3(0,1.05,0),new THREE.Vector3(.88,.13,.62),dark);
  const boots=this.mat(0x202b39,.48,.65);for(const side of [-1,1]){const boot=new THREE.Mesh(new THREE.BoxGeometry(.34,.2,.52),boots);boot.position.set(side*.23,.12,-.08);this.player.add(boot);}
  this.player.position.set(0,0,34);this.scene.add(this.player);
 }
 private createInterface(){
  this.hud=document.createElement("div");this.hud.className="chapter-hud";this.root.append(this.hud);
  this.overlay=document.createElement("div");this.overlay.className="chapter-overlay";this.root.append(this.overlay);
  this.prompt=document.createElement("div");this.prompt.className="interaction-prompt";this.root.append(this.prompt);
  this.toast=document.createElement("div");this.toast.className="chapter-toast";this.root.append(this.toast);
  this.missionList=document.createElement("div");this.missionList.className="mission-list";this.root.append(this.missionList);
 }
 private bind(){
  window.addEventListener("keydown",e=>{this.keys.add(e.code);if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="Enter"&&!this.running)this.start();if(e.code==="Escape"&&this.running)this.pause();if(e.code==="KeyE"&&this.running&&!this.paused)this.interact();if(e.code==="KeyJ"&&this.running&&!this.paused)this.showArchive();if(e.code==="Space"&&this.running&&!this.paused&&this.grounded){this.velocity.y=8.2;this.grounded=false;this.sound.tone(190,.16);}});
  window.addEventListener("keyup",e=>this.keys.delete(e.code));
  this.renderer.domElement.addEventListener("pointerdown",e=>{if(e.button===2||e.button===0){this.dragging=true;this.lastPointer={x:e.clientX,y:e.clientY};}});
  window.addEventListener("pointerup",()=>this.dragging=false);
  window.addEventListener("pointermove",e=>{if(!this.dragging||!this.running||this.paused)return;const dx=e.clientX-this.lastPointer.x,dy=e.clientY-this.lastPointer.y;this.lastPointer={x:e.clientX,y:e.clientY};this.yaw-=dx*.004;this.pitch=clamp(this.pitch+dy*.003,-.08,.65);});
  this.renderer.domElement.addEventListener("contextmenu",e=>e.preventDefault());
  this.renderer.domElement.addEventListener("wheel",e=>{this.cameraDistance=clamp(this.cameraDistance+e.deltaY*.008,4.5,13);});
  this.overlay.addEventListener("click",e=>{const el=e.target as HTMLElement;if(el.closest("[data-start]"))this.start();if(el.closest("[data-resume]"))this.pause();if(el.closest("[data-continue]"))this.continueStory();if(el.closest("[data-restart]"))this.restart();});
  this.root.addEventListener("click",e=>{const el=e.target as HTMLElement;if(el.closest("[data-interact]"))this.interact();if(el.closest("[data-archive]"))this.showArchive();});
  const touch=(label:string,action:()=>void)=>{const b=document.createElement("button");b.className="touch-control";b.textContent=label;b.addEventListener("pointerdown",e=>{e.preventDefault();action();});this.root.append(b);};
  touch("↑",()=>{this.keys.add("KeyW");window.setTimeout(()=>this.keys.delete("KeyW"),220);});touch("↗",()=>{this.keys.add("ShiftLeft");window.setTimeout(()=>this.keys.delete("ShiftLeft"),350);});touch("E",()=>this.interact());touch("JUMP",()=>{if(this.grounded){this.velocity.y=8.2;this.grounded=false;}});
 }
 private showTitle(){
  this.overlay.innerHTML='<section class="title-scene"><div class="title-kicker">A COSMIC EXPLORATION EXPERIENCE · CHAPTER 01 / 07</div><div class="title-orbit"><span></span><i></i></div><div class="title-mark">INFINITY</div><div class="title-sub">THE JOURNEY HAS NO END</div><p class="title-copy">One human life. An entire universe of questions.<br>How did everything begin — and where does it end?</p><button class="chapter-button" data-start>ENTER THE OBSERVATORY <span>→</span></button><div class="title-foot">WASD MOVE &nbsp; · &nbsp; MOUSE LOOK &nbsp; · &nbsp; E INTERACT &nbsp; · &nbsp; SPACE JUMP &nbsp; · &nbsp; SHIFT SPRINT</div></section>';
 }
 private start(){if(this.running)return;this.running=true;this.paused=true;this.sound.start();this.sound.tone(110,2);this.overlay.innerHTML='<div class="cosmic-burst"><div class="burst-core"></div><div class="burst-ring"></div><div class="burst-caption">13.8 BILLION YEARS OF QUESTIONS</div></div>';this.overlay.classList.remove("is-hidden");window.setTimeout(()=>{this.sound.tone(220,1.2);this.showNarrative("THE QUESTION","The night sky has followed me since childhood. I learned the names of stars, the distance between galaxies, the age of the cosmos. But knowing their names never answered the question that kept me awake.","My purpose is to find out how far existence reaches. I want to find the end of the universe.");this.renderHud();this.renderMissions();this.renderer.domElement.requestPointerLock?.();},2800);}
 private showNarrative(title:string,body:string,quote:string){this.paused=true;this.overlay.innerHTML='<section class="story-card"><div class="story-overline">FIELD RECORDING 001 · EARTH OBSERVATORY</div><div class="story-rule"></div><h2>'+title+'</h2><p>'+body+'</p><blockquote>'+quote+'</blockquote><button class="chapter-button" data-continue>CONTINUE <span>→</span></button></section>';this.overlay.classList.remove("is-hidden");}
 private continueStory(){this.paused=false;this.overlay.classList.add("is-hidden");this.sound.tone(330,.4);}
 private showArchive(){if(!this.running||this.paused)return;this.paused=true;this.overlay.innerHTML='<section class="archive-card"><div class="story-overline">EXPLORER JOURNAL · CHAPTER 01</div><h2>THE FIRST QUESTIONS</h2><p><b>THE BIG BANG</b><br>The universe evolved from an extremely hot, dense early state around 13.8 billion years ago. The Big Bang model describes this early expansion; it does not, by itself, answer what came before.</p><p><b>THE OBSERVABLE UNIVERSE</b><br>We can observe only the region from which light has had time to reach us. Its horizon is not necessarily the edge of all existence.</p><p><b>THE SIGNAL</b><br>A repeating narrow-band signal has appeared in the observatory's deep-field data. Its origin is unknown. It may be interference, an instrument artefact or a natural source.</p><button class="chapter-button" data-continue>RETURN TO THE EXPEDITION</button></section>';this.overlay.classList.remove("is-hidden");}
 private pause(){this.paused=!this.paused;if(this.paused){document.exitPointerLock?.();this.overlay.innerHTML='<section class="story-card"><div class="story-overline">EXPEDITION PAUSED</div><h2>THE UNIVERSE CAN WAIT.</h2><button class="chapter-button" data-continue>RESUME</button></section>';this.overlay.classList.remove("is-hidden");}else{this.overlay.classList.add("is-hidden");this.renderer.domElement.requestPointerLock?.();}}
 private interact(){if(!this.interactTarget)return;const id=this.interactTarget.id;const mission=this.missions.find(m=>m.id===id);if(!mission||mission.done)return;
  if(id==="telescope"){mission.done=true;this.sound.tone(520,.5);this.showNarrative("THE FIRST LIGHT","The telescope resolves the Andromeda field. Billions of stars, each with its own history. The signal is not in the image — it is hidden in the observatory's radio data.","The sky is not silent. Something is repeating.");}
  else if(id==="dish"){if(!this.missions[0]!.done){this.notify("FIRST ALIGN THE PRIMARY TELESCOPE.");return;}mission.done=true;this.signalBeam.visible=true;this.sound.tone(620,.7);this.showNarrative("A SIGNAL IN THE NOISE","The radio array isolates a faint repeating pattern. It is not a message we can understand. It is a measurement that refuses to disappear.","Unknown does not mean unknowable.");}
  else if(id==="archive"){if(!this.missions[1]!.done){this.notify("THE SIGNAL MUST BE ISOLATED FIRST.");return;}mission.done=true;this.sound.tone(740,.6);this.showNarrative("THE DISTANCE OF TIME","The archive compares the pattern against known pulsars, satellites and instrumental noise. No match is conclusive. The coordinates point beyond the local star field.","A question has become a destination.");}
  else if(id==="launch"){if(!this.missions[2]!.done){this.notify("ANALYSE THE SIGNAL BEFORE LAUNCH.");return;}mission.done=true;this.completeChapter();}
  this.renderMissions();this.renderHud();this.interactTarget=null;this.prompt.classList.remove("visible");
 }
 private completeChapter(){this.finished=true;this.paused=true;this.shipLight.intensity=8;this.showNarrative("THE JOURNEY BEGINS","Coordinates are locked. The observatory falls away behind the launch window. The signal is only the first thread in a universe of unanswered questions.","I came here to find the edge of everything. I will follow the question, wherever it leads.");const btn=this.overlay.querySelector("button");if(btn){btn.textContent="CHAPTER 01 COMPLETE";btn.addEventListener("click",()=>{this.overlay.innerHTML='<section class="story-card"><div class="story-overline">CHAPTER 01 / 07 · COMPLETE</div><h2>THE QUESTION HAS BECOME A JOURNEY.</h2><p>Next destination: THE BEGINNING</p><button class="chapter-button" data-restart>REPLAY CHAPTER ONE</button></section>';});}}
 private restart(){for(const m of this.missions)m.done=false;this.player.position.set(0,0,34);this.velocity.set(0,0,0);this.finished=false;this.paused=false;this.overlay.classList.add("is-hidden");this.renderHud();this.renderMissions();}
 private notify(s:string){this.toast.textContent=s;this.toast.classList.add("visible");window.setTimeout(()=>this.toast.classList.remove("visible"),2600);}
 private renderHud(){this.hud.innerHTML='<div class="hud-topline"><div><span class="hud-index">01 / 07</span><span class="hud-chapter">THE QUESTION</span></div><div class="hud-location">EARTH · HIGH-ALTITUDE OBSERVATORY</div><button class="hud-journal" data-archive>FIELD NOTES <span>[J]</span></button></div><div class="hud-bottomline"><span>EXPEDITION LOG <b>001</b></span><span>THE FIRST LIGHT</span></div>';this.hud.querySelector("[data-archive]")?.addEventListener("click",()=>this.showArchive());}
 private renderMissions(){const current=this.missions.find(m=>!m.done);this.missionList.innerHTML='<div class="mission-label">CURRENT OBJECTIVE</div>'+(current?'<div class="mission-title">'+current.title+'</div><div class="mission-detail">'+current.detail+'</div>':'<div class="mission-title">CHAPTER COMPLETE</div>')+'<div class="mission-steps">'+this.missions.map((m,i)=>'<span class="'+(m.done?"complete":m===current?"active":"")+'">'+(m.done?"✓":String(i+1).padStart(2,"0"))+'</span>').join("")+'</div>';}
 private updateInteraction(){let nearest:Hotspot|null=null,dist=Infinity;for(const h of this.hotspots){const d=this.player.position.distanceTo(h.position);const mission=this.missions.find(m=>m.id===h.id);if(d<h.radius&&d<dist&&mission&&!mission.done){nearest=h;dist=d;}}this.interactTarget=nearest;if(nearest){this.prompt.innerHTML='<span class="prompt-key">E</span><span><b>'+nearest.title+'</b><small>'+nearest.subtitle+'</small></span>';this.prompt.classList.add("visible");}else this.prompt.classList.remove("visible");}
 private frame=()=>{const dt=Math.min(this.clock.getDelta(),.04);this.time+=dt;if(!this.paused){this.updatePlayer(dt);this.updateCamera(dt);this.updateWorld(dt);this.updateInteraction();}this.renderer.render(this.scene,this.camera);};
 private updatePlayer(dt:number){
  const forward=(this.keys.has("KeyW")||this.keys.has("ArrowUp")?1:0)-(this.keys.has("KeyS")||this.keys.has("ArrowDown")?1:0);
  const strafe=(this.keys.has("KeyD")||this.keys.has("ArrowRight")?1:0)-(this.keys.has("KeyA")||this.keys.has("ArrowLeft")?1:0);
  const direction=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));const right=new THREE.Vector3(direction.z,0,-direction.x);const move=direction.multiplyScalar(forward).add(right.multiplyScalar(strafe));if(move.lengthSq()>1)move.normalize();
  const sprint=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight");const maxSpeed=sprint?12:6.2;const desired=move.multiplyScalar(maxSpeed);this.velocity.x=lerp(this.velocity.x,desired.x,1-Math.exp(-9*dt));this.velocity.z=lerp(this.velocity.z,desired.z,1-Math.exp(-9*dt));
  this.player.position.x=clamp(this.player.position.x+this.velocity.x*dt,-54,54);this.player.position.z=clamp(this.player.position.z+this.velocity.z*dt,-47,47);
  this.velocity.y-=19*dt;this.player.position.y+=this.velocity.y*dt;if(this.player.position.y<=0){this.player.position.y=0;this.velocity.y=0;this.grounded=true;}
  const moving=move.lengthSq()>.01;this.walking+=dt*(sprint?13:8)*(moving?1:0);const stride=moving?Math.sin(this.walking)*.62:0;this.leftLeg.rotation.x=stride;this.rightLeg.rotation.x=-stride;this.leftArm.rotation.x=-stride*.55;this.rightArm.rotation.x=stride*.55;this.player.rotation.y=moving?Math.atan2(-move.x,-move.z):this.player.rotation.y;this.player.position.y+=moving&&this.grounded?Math.abs(Math.sin(this.walking*2))*.035:0;
  this.chestLight.intensity=2.2+Math.sin(this.time*2)*.25;
 }
 private updateCamera(dt:number){const target=new THREE.Vector3(this.player.position.x,this.player.position.y+1.55,this.player.position.z);const horizontal=this.cameraDistance*Math.cos(this.pitch);const desired=new THREE.Vector3(target.x+Math.sin(this.yaw)*horizontal,target.y+this.cameraDistance*Math.sin(this.pitch)+1.3,target.z+Math.cos(this.yaw)*horizontal);this.camera.position.lerp(desired,1-Math.exp(-5*dt));this.camera.lookAt(target.x,target.y+.35,target.z);}
 private updateWorld(dt:number){this.stars.rotation.y+=dt*.0009;for(const h of this.hotspots){h.object.position.y=4+Math.sin(this.time*1.7)*.22;h.object.rotation.y=this.time*.35;}this.ship.rotation.y=Math.sin(this.time*.3)*.025;if(this.signalBeam){this.signalBeam.visible=this.missions[1]!.done;}}
}