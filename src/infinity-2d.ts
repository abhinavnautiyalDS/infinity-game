type Section = { id:string; name:string; x:number; width:number; ground:number; sky:string; accent:string };
type Landmark = { id:string; x:number; y:number; w:number; h:number; kind:string; label:string; detail:string };
type JournalEntry = { title:string; text:string; status:"KNOWN"|"PROPOSED"|"IMAGINED" };

const GRAVITY=1700;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

export class Infinity2D {
 private ctx:CanvasRenderingContext2D; private width=innerWidth; private height=innerHeight; private dpr=1;
 private last=0; private time=0; private started=false; private paused=false; private ended=false;
 private keys=new Set<string>(); private camera=0; private player={x:90,y:536,vx:0,vy:0,w:27,h:54,onGround:true,facing:1};
 private left=false; private right=false; private jumpQueued=false; private interactQueued=false;
 private overlay:HTMLDivElement; private hud:HTMLDivElement; private prompt:HTMLDivElement; private toast:HTMLDivElement; private root:HTMLDivElement;
 private canvas:HTMLCanvasElement; private audio:AudioContext|null=null; private journal:JournalEntry[]=[];
 private objective=0; private lastHudSection=-1; private discoveries=0; private air=100; private glow=100; private checkpoint=90; private damageCooldown=0; private hazards:{x:number;y:number;r:number;speed:number;phase:number;kind:string}[]=[];
 private landmarks:Landmark[]=[]; private platforms:{x:number;y:number;w:number;h:number}[]=[]; private particles:{x:number;y:number;r:number;alpha:number;speed:number}[]=[];
 private sections:Section[]=[
  {id:"roof",name:"THE ROOF",x:0,width:1150,ground:590,sky:"#05060a",accent:"#ffb347"},
  {id:"village",name:"THE NIGHT VILLAGE",x:1150,width:1300,ground:590,sky:"#07080d",accent:"#f7f8fc"},
  {id:"hill",name:"THE LISTENING HILL",x:2450,width:1450,ground:590,sky:"#05060a",accent:"#5aa9ff"},
  {id:"observatory",name:"THE SLEEPING OBSERVATORY",x:3900,width:1450,ground:590,sky:"#07080d",accent:"#9b7bff"},
  {id:"promise",name:"THE PROMISE",x:5350,width:950,ground:590,sky:"#05060a",accent:"#ffb347"},
  {id:"moon",name:"FIRST STEPS ON THE MOON",x:6300,width:1750,ground:590,sky:"#030408",accent:"#d9dde5"},
  {id:"shadow",name:"SHADOW LINE",x:8050,width:1500,ground:590,sky:"#020307",accent:"#5aa9ff"},
  {id:"relay",name:"THE SILENT RELAY",x:9550,width:1900,ground:590,sky:"#020307",accent:"#5aa9ff"}
 ];
 private objectives=[
  ["Look through Ama's telescope","Use the telescope and take a closer look at the night sky."],
  ["Find the lost lens","Explore the sleeping village and recover Ama's missing telescope lens."],
  ["Align the sighting posts","Scan the Moon, a planet and a distant star. Notice that their light is old."],
  ["Wake the observatory","Turn the mirrors and guide moonlight into the sealed archive."],
  ["Test the Shell","Enter the breathing room and learn why a sealed suit matters."],
  ["Make the promise","Speak with Ama and choose one keepsake to carry."],
  ["First steps on the Moon","Cross the lunar rille and feel how low gravity changes every jump."],
  ["Find water ice","Explore the shadow line and recover water ice."],
  ["Restore the lunar beacon","Split water to replenish oxygen and power."],
  ["Restore the orbital relay","Use thrust, counter-thrust and the tether to align the antenna arms."],
  ["Tune the signal","Match the repeating pulse and open the Wayfold."]
 ];
 constructor(canvas:HTMLCanvasElement,root:HTMLDivElement){
  this.canvas=canvas;this.root=root;const c=canvas.getContext("2d");if(!c)throw new Error("Canvas 2D is unavailable.");this.ctx=c;
  this.overlay=document.createElement("div");this.overlay.className="infinity-overlay";root.append(this.overlay);
  this.hud=document.createElement("div");this.hud.className="infinity-hud";root.append(this.hud);
  this.prompt=document.createElement("div");this.prompt.className="infinity-prompt";root.append(this.prompt);
  this.toast=document.createElement("div");this.toast.className="infinity-toast";root.append(this.toast);
  this.buildWorld();this.bind();this.resize();addEventListener("resize",this.resize);addEventListener("blur",()=>this.keys.clear());this.showTitle();this.draw();requestAnimationFrame(this.frame);
 }
 private resize=()=>{this.width=innerWidth;this.height=innerHeight;this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.floor(this.width*this.dpr);this.canvas.height=Math.floor(this.height*this.dpr);this.canvas.style.width=this.width+"px";this.canvas.style.height=this.height+"px";this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);};
 private buildWorld(){
  const add=(id:string,x:number,y:number,w:number,h:number,kind:string,label:string,detail:string)=>this.landmarks.push({id,x,y,w,h,kind,label,detail});
  add("telescope",480,488,90,100,"telescope","AMA'S TELESCOPE","Press E to look through the telescope.");
  add("lens",1780,500,34,34,"lens","LOST LENS","A small silver lens glints beneath the old cart.");
  add("posts",3050,500,70,90,"posts","SIGHTING POSTS","Align the three stone posts with celestial objects.");
  add("mirrors",4510,485,100,100,"mirrors","OBSERVATORY MIRRORS","Rotate the mirrors to guide moonlight to the lock.");
  add("airtest",5100,500,82,90,"airtest","THE BREATHING ROOM","Test the Shell in a sealed chamber.");
  add("shell",5700,500,64,70,"shell","THE SHELL","Ama's old exploration suit is waiting.");
  add("ama",5930,490,48,95,"ama","AMA","Press E to speak with Ama.");
  add("moonwalk",7140,490,76,90,"moonwalk","THE FIRST FOOTPRINTS","Try a long, slow jump in lunar gravity.");
  add("ice",8820,500,80,90,"ice","WATER ICE","Scan and collect the ice, then power the splitter.");
  add("beacon",9240,500,70,90,"beacon","LUNAR BEACON","Restore air and Glow here.");
  add("relay",10800,450,120,130,"relay","ORBITAL RELAY","Align the three antenna arms.");
  add("signal",11200,430,60,70,"signal","THE SIGNAL","Tune the repeating pulse.");
  for(let i=0;i<150;i++)this.particles.push({x:Math.random()*12000,y:Math.random()*480,r:.4+Math.random()*1.5,alpha:.12+Math.random()*.65,speed:2+Math.random()*9});
  this.hazards=[
   {x:2580,y:520,r:23,speed:1.5,phase:0,kind:"drone"},{x:6960,y:515,r:28,speed:1.9,phase:1,kind:"asteroid"},
   {x:7770,y:500,r:20,speed:2.4,phase:2,kind:"asteroid"},{x:8390,y:520,r:34,speed:1.3,phase:3,kind:"asteroid"},
   {x:9760,y:510,r:25,speed:2.1,phase:4,kind:"debris"},{x:10520,y:515,r:31,speed:1.7,phase:5,kind:"debris"}
  ];
  this.platforms=[
   {x:0,y:590,w:1150,h:160},{x:1180,y:590,w:1270,h:160},{x:2480,y:590,w:1400,h:160},{x:3930,y:590,w:1400,h:160},{x:5380,y:590,w:920,h:160},
   {x:6320,y:590,w:430,h:160},{x:6810,y:545,w:180,h:28},{x:7040,y:500,w:190,h:28},{x:7290,y:550,w:190,h:28},{x:7540,y:590,w:500,h:160},
   {x:8070,y:590,w:380,h:160},{x:8500,y:535,w:180,h:28},{x:8750,y:490,w:180,h:28},{x:9020,y:545,w:180,h:28},{x:9270,y:590,w:260,h:160},
   {x:9580,y:590,w:350,h:160},{x:9980,y:540,w:190,h:28},{x:10230,y:490,w:180,h:28},{x:10470,y:540,w:200,h:28},{x:10720,y:590,w:730,h:160}
  ];
 }
 private bind(){
  addEventListener("keydown",e=>{this.keys.add(e.code);if(["Space","ArrowLeft","ArrowRight","ArrowUp"].includes(e.code))e.preventDefault();if(e.code==="Space"||e.code==="ArrowUp"||e.code==="KeyW")this.jumpQueued=true;if(e.code==="KeyE")this.interactQueued=true;if(e.code==="KeyQ"&&this.started&&!this.paused&&this.currentSection()>=5&&this.glow>5){this.player.vy-=210;this.player.vx+=this.player.facing*75;this.glow-=5;this.playTone(260,.08);}if(e.code==="KeyF"&&this.started&&!this.paused&&this.currentSection()>=5&&this.glow>3){this.player.vx*=.55;this.player.vy*=.55;this.glow-=3;this.playTone(180,.08);}if(e.code==="KeyJ"||e.code==="Tab"){e.preventDefault();if(this.started)this.showJournal();}if(e.code==="Escape")this.togglePause();if(e.code==="Enter"&&!this.started)this.start();});
  addEventListener("keyup",e=>this.keys.delete(e.code));
  this.overlay.addEventListener("click",e=>{const t=e.target as HTMLElement;if(t.closest("[data-start]"))this.start();if(t.closest("[data-resume]"))this.togglePause(false);if(t.closest("[data-close]"))this.closeOverlay();if(t.closest("[data-next]"))this.closeOverlay();});
  const touch=(text:string,cls:string,down:()=>void,up?:()=>void)=>{const b=document.createElement("button");b.className="touch-pad "+cls;b.textContent=text;b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down();});b.addEventListener("pointerup",()=>up?.());b.addEventListener("pointercancel",()=>up?.());this.root.append(b);};
  touch("←","left",()=>this.left=true,()=>this.left=false);touch("→","right",()=>this.right=true,()=>this.right=false);touch("↑","jump",()=>this.jumpQueued=true);touch("E","interact",()=>this.interactQueued=true);
 }
 private showTitle(){
  this.overlay.innerHTML='<div class="title-screen"><div class="title-window"><span></span></div><div class="title-kicker">A 2D COSMIC EXPLORATION ADVENTURE</div><h1>INFINITY</h1><div class="title-tag">THE JOURNEY HAS NO END</div><p>One tiny life. An immeasurable universe.<br>One question that refuses to fade.</p><blockquote>“Where does everything end?”</blockquote><button data-start>BEGIN THE JOURNEY <span>→</span></button><small>A/D OR ARROWS MOVE · SPACE JUMP · Q THRUST · F BRAKE · E INTERACT · J JOURNAL</small></div>';
 }
 private start(){if(this.started)return;this.started=true;this.overlay.innerHTML='<div class="cinematic"><div class="cinematic-window"></div><div class="cinematic-line">SOMEWHERE, UNDER AN ENDLESS SKY…</div></div>';this.overlay.classList.remove("is-hidden");this.playTone(110,1.8);setTimeout(()=>{if(!this.started)return;this.showStory("THE QUESTION","The night sky has followed Mote for as long as memory. Every star seems to hold a story. Every galaxy raises another question.","“If the universe began… where does it end?”","Ama is waiting beside the telescope.");},2200);this.updateHud();}
 private showStory(title:string,body:string,quote:string,foot:string){this.paused=true;this.overlay.innerHTML='<section class="story-panel"><div class="story-eyebrow">FIELD NOTE 001 · EARTH OBSERVATORY</div><div class="story-rule"></div><h2>'+title+'</h2><p>'+body+'</p><blockquote>'+quote+'</blockquote><small>'+foot+'</small><button data-next>CONTINUE <span>→</span></button></section>';this.overlay.classList.remove("is-hidden");}
 private closeOverlay(){this.paused=false;this.overlay.classList.add("is-hidden");this.playTone(330,.25);}
 private togglePause(force?:boolean){if(!this.started)return;this.paused=force??!this.paused;if(this.paused){this.overlay.innerHTML='<section class="story-panel"><div class="story-eyebrow">EXPEDITION PAUSED</div><h2>THE UNIVERSE CAN WAIT.</h2><button data-resume>RESUME <span>→</span></button></section>';this.overlay.classList.remove("is-hidden");}else this.overlay.classList.add("is-hidden");}
 private showJournal(){this.paused=true;const rows=this.journal.map(j=>'<article><small>'+j.status+'</small><b>'+j.title+'</b><p>'+j.text+'</p></article>').join("");this.overlay.innerHTML='<section class="journal-panel"><div class="story-eyebrow">MOTE’S FIELD JOURNAL</div><h2>THINGS THE SKY HAS TAUGHT ME</h2>'+rows+'<button data-resume>BACK TO THE JOURNEY</button></section>';this.overlay.classList.remove("is-hidden");}
 private playTone(freq:number,duration:number){try{this.audio??=new AudioContext();const o=this.audio.createOscillator(),g=this.audio.createGain();o.type="sine";o.frequency.value=freq;g.gain.setValueAtTime(.0001,this.audio.currentTime);g.gain.exponentialRampToValueAtTime(.07,this.audio.currentTime+.04);g.gain.exponentialRampToValueAtTime(.0001,this.audio.currentTime+duration);o.connect(g);g.connect(this.audio.destination);o.start();o.stop(this.audio.currentTime+duration+.05);}catch{}}
 private notify(text:string){this.toast.textContent=text;this.toast.classList.add("visible");setTimeout(()=>this.toast.classList.remove("visible"),2400);}
 private currentSection(){return this.sections.findIndex(s=>this.player.x>=s.x&&this.player.x<s.x+s.width);}
 private updateHud(){const s=this.sections[Math.max(0,this.currentSection())]??this.sections[0]!;const o=this.objectives[Math.min(this.objective,this.objectives.length-1)]!;this.hud.innerHTML='<div class="hud-top"><div><span>01 / 07</span><b>THE QUESTION</b><i>'+s.name+'</i></div><button data-journal>FIELD JOURNAL <em>[J]</em></button></div><div class="hud-objective"><small>CURRENT OBJECTIVE</small><b>'+o[0]+'</b><p>'+o[1]+'</p></div><div class="hud-bottom"><span>DISCOVERIES <b>'+this.discoveries+'</b></span><span>GLOW <b>'+Math.round(this.glow)+'%</b></span><span>AIR <b>'+Math.round(this.air)+'%</b></span></div>';this.hud.querySelector("[data-journal]")?.addEventListener("click",()=>this.showJournal());}
 private landmarkNear():Landmark|null{let best:Landmark|null=null;let d=Infinity;for(const l of this.landmarks){if(this.objective===0&&l.id!=="telescope"||this.objective===1&&l.id!=="lens"||this.objective===2&&l.id!=="posts"||this.objective===3&&l.id!=="mirrors"||this.objective===4&&l.id!=="airtest"||this.objective===5&&l.id!=="ama"&&l.id!=="shell"||this.objective===6&&l.id!=="moonwalk"||this.objective===7&&l.id!=="ice"||this.objective===8&&l.id!=="beacon"||this.objective===9&&l.id!=="relay"||this.objective===10&&l.id!=="signal")continue;const dd=Math.hypot(this.player.x-(l.x+l.w/2),this.player.y-(l.y+l.h/2));if(dd<125&&dd<d){d=dd;best=l;}}return best;}
 private interact(){const l=this.landmarkNear();if(!l)return;this.checkpoint=l.x;this.playTone(520,.35);
  if(l.id==="telescope"){this.discover("LIGHT TRAVEL TIME","Moonlight takes a little over one second to reach Earth. Looking into space is also looking into the past.","KNOWN");this.objective=1;this.showStory("THE FIRST LIGHT","Through Ama’s telescope, the Moon is not the Moon as it is now. It is the Moon as it was a little over a second ago. Farther away means farther back in time.","“I am seeing then, not now.”","A new question appears in Mote’s journal.");}
  else if(l.id==="lens"){this.discover("A LENS LEFT BEHIND","The telescope lens is scratched, but still useful. Someone has been watching the sky for a very long time.","KNOWN");this.objective=2;this.checkpoint=l.x;this.notify("LENS RECOVERED · SCANNER CALIBRATED");}
  else if(l.id==="posts"){this.discover("THE OBSERVABLE SKY","Light carries information across distance. Some stars visible tonight may have changed or died before their light arrived.","KNOWN");this.objective=3;this.showStory("THE DISTANCE OF LIGHT","Three sighting posts align with the Moon, a planet and a distant star. Their light began its journey at different times. The sky is a record, not a live window.","“How much of the universe am I seeing as it used to be?”","SCANNER UNLOCKED · LIGHT DELAY OBSERVATION");}
  else if(l.id==="mirrors"){this.discover("REFLECTION","The Moon shines by reflecting sunlight. A mirror can redirect light without creating it.","KNOWN");this.objective=4;this.showStory("THE SLEEPING OBSERVATORY","The mirrors turn. A narrow beam crosses the dust and wakes a machine hidden beneath the floor. Inside rests a small suit and an old, folded star chart.","“Someone prepared for a journey they never took.”","THE SHELL HAS BEEN FOUND.");}
  else if(l.id==="airtest"){this.discover("WHY THE SHELL MATTERS","A candle goes out when oxygen is removed. In vacuum, an unprotected body cannot breathe or maintain pressure. The Shell is fictional technology built around real survival needs.","KNOWN");this.objective=5;this.air=100;this.showStory("THE BREATHING ROOM","The chamber seals. A candle gutters out as the air is drawn away. The room becomes silent. Mote watches the pressure ring on the visor settle into the safe zone.","The universe does not know I am here. I have to carry the little world that keeps me alive.","SHELL LIFE SUPPORT · OXYGEN SCRUBBER ONLINE");}
  else if(l.id==="shell"){this.notify("THE SHELL · LIFE SUPPORT ONLINE");}
  else if(l.id==="ama"){this.discover("A PROMISE","Ama built the Shell for a journey she never took. She asks Mote to share what is discovered, and promises to keep sharing the small things at home.","KNOWN");this.objective=6;this.showStory("THE PROMISE","Ama tightens the little suit and checks the oxygen ring. She does not ask Mote to stay. She asks for one thing: to tell the sky what is seen, so nobody has to feel alone in the dark.","“When you see something, tell the sky. I’ll be listening.”","A keepsake is tucked into the Shell.");}
  else if(l.id==="moonwalk"){this.discover("LUNAR GRAVITY","The Moon’s surface gravity is about one sixth of Earth’s. A jump travels farther and takes longer to return. This is why Mote’s first steps feel like floating.","KNOWN");this.objective=7;this.showStory("FIRST STEPS ON THE MOON","Mote crosses the Wayfold. The ground is grey dust, the shadows are hard and Earth hangs above the horizon. The first jump rises too high, then comes down slowly.","I thought I was jumping. I think I was learning how to fall.","LUNAR GRAVITY · THRUSTER PUFF AVAILABLE");}
  else if(l.id==="ice"){this.discover("WATER IN SHADOW","Water ice can remain trapped in permanently shadowed lunar regions. With energy, water can be split into oxygen and hydrogen.","KNOWN");this.objective=8;this.air=100;this.glow=100;this.notify("ICE COLLECTED · OXYGEN RESERVES RESTORED");}
  else if(l.id==="beacon"){this.air=100;this.glow=100;this.objective=9;this.checkpoint=l.x;this.notify("LUNAR BEACON ONLINE · CHECKPOINT SAVED");}
  else if(l.id==="relay"){this.discover("NEWTON’S FIRST LAW","In a near-vacuum, motion continues unless a force changes it. A thruster starts movement; an opposite puff helps stop it.","KNOWN");this.objective=10;this.notify("RELAY ARM 1 ALIGNED · USE OPPOSITE THRUST TO BRAKE");}
  else if(l.id==="signal"){this.discover("THE SIGNAL","A repeating pattern appears in the noise. Its source is unknown. A signal is a clue, not yet an explanation.","IMAGINED");this.objective=11;this.ended=true;this.showStory("ONE PALE HOME","The relay turns. Earth hangs small and blue-black in the distance. One amber point glows on its night side. The signal is only a fragment, but it is enough to begin the journey beyond the Moon.","“I came looking for the edge of everything. I found the first direction.”","CHAPTER 01 COMPLETE · NEXT: THE BEGINNING");}
  this.updateHud();
 }
 private discover(title:string,text:string,status:"KNOWN"|"PROPOSED"|"IMAGINED"){if(this.journal.some(j=>j.title===title))return;this.journal.push({title,text,status});this.discoveries++;this.updateHud();}
 private update(dt:number){
  this.time+=dt;this.damageCooldown=Math.max(0,this.damageCooldown-dt);if(!this.started||this.paused||this.ended)return;
  const left=this.keys.has("ArrowLeft")||this.keys.has("KeyA")||this.left,right=this.keys.has("ArrowRight")||this.keys.has("KeyD")||this.right;
  const dir=(right?1:0)-(left?1:0);if(dir)this.player.facing=dir;
  const sec=this.currentSection();if(sec!==this.lastHudSection){this.lastHudSection=sec;this.updateHud();}const lowGravity=sec>=5;const accel=lowGravity?520:1800;const max=lowGravity?220:300;
  this.player.vx=mix(this.player.vx,dir*max,1-Math.exp(-accel/450*dt));if(!dir)this.player.vx*=Math.exp(-5*dt);
  if(this.jumpQueued){if(this.player.onGround){this.player.vy=lowGravity?-570:-690;this.player.onGround=false;this.playTone(210,.12);}else if(lowGravity&&this.glow>5){this.player.vy-=210;this.glow-=4;}}
  this.jumpQueued=false;
  this.player.vy+= (lowGravity?420:GRAVITY)*dt;this.player.x+=this.player.vx*dt;this.player.y+=this.player.vy*dt;
  this.player.x=clamp(this.player.x,0,11420);this.player.onGround=false;
  for(const p of this.platforms){if(this.player.x+this.player.w>p.x&&this.player.x<p.x+p.w&&this.player.y+this.player.h>=p.y&&this.player.y+this.player.h<=p.y+35&&this.player.vy>=0){this.player.y=p.y-this.player.h;this.player.vy=0;this.player.onGround=true;}}
  if(this.player.y>900){this.player.x=this.checkpoint;this.player.y=480;this.player.vx=0;this.player.vy=0;this.air=100;this.notify("RECALLED TO LAST BEACON");}
  for(const hazard of this.hazards){
   hazard.y+=Math.sin(this.time*hazard.speed+hazard.phase)*.45;
   const hx=hazard.x,hy=hazard.y+Math.sin(this.time*hazard.speed+hazard.phase)*34;
   if(this.damageCooldown<=0&&Math.abs(this.player.x+this.player.w/2-hx)<hazard.r+13&&Math.abs(this.player.y+this.player.h/2-hy)<hazard.r+20){
    this.damageCooldown=1.25;this.player.vx=-this.player.facing*210;this.player.vy=-360;this.glow=Math.max(0,this.glow-12);this.notify("IMPACT · STABILISE YOUR TRAJECTORY");this.playTone(95,.2);
   }
  }
  if(sec>=5){this.air-=dt*.65;this.glow-=dt*.28;if(this.air<0||this.glow<0){this.player.x=this.checkpoint;this.player.y=480;this.air=100;this.glow=100;this.notify("SHELL EMERGENCY RECALL");}}
  const target=clamp(this.player.x-this.width*.34,0,11420-this.width);this.camera=mix(this.camera,target,1-Math.exp(-4*dt));
  if(this.interactQueued){this.interact();this.interactQueued=false;}
  const near=this.landmarkNear();if(near){this.prompt.innerHTML='<span>E</span><div><b>'+near.label+'</b><small>'+near.detail+'</small></div>';this.prompt.classList.add("visible");}else this.prompt.classList.remove("visible");
  if(Math.floor(this.time*2)%2===0)this.updateHud();
 }
 private draw(){
  const c=this.ctx,w=this.width,h=this.height;const groundY=h*.82;
  c.clearRect(0,0,w,h);c.fillStyle="#05060a";c.fillRect(0,0,w,h);
  const sec=this.sections[Math.max(0,this.currentSection())]??this.sections[0]!;const sx=this.camera;
  const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#020307");grad.addColorStop(.68,sec.sky);grad.addColorStop(1,"#090b12");c.fillStyle=grad;c.fillRect(0,0,w,h);
  // Deep parallax star field.
  for(const p of this.particles){const x=((p.x-sx*.08)%12000+12000)%12000/w* w;const px=(x-sx*.08%w+w)%w;const py=p.y/h* h*.74;c.globalAlpha=p.alpha*(.75+.25*Math.sin(this.time*p.speed*.15+p.x));c.fillStyle="#e9edf5";c.beginPath();c.arc(px,py,p.r,0,Math.PI*2);c.fill();}c.globalAlpha=1;
  this.drawCelestial(c,sec,w,h);
  this.drawParallax(c,sx,groundY);
  this.drawLandmarks(c,sx,groundY);
  this.drawPlatforms(c,sx,groundY);
  this.drawHazards(c,sx,groundY);
  this.drawMote(c,this.player.x-sx,this.player.y,groundY);
  this.drawForeground(c,sx,groundY,w);
 }
 private drawCelestial(c:CanvasRenderingContext2D,s:Section,w:number,h:number){
  const cx=w*.76,cy=h*.25;
  if(s.id==="roof"||s.id==="village"||s.id==="hill"){
   // A distant spiral galaxy: the first impossible scale Mote tries to understand.
   c.save();c.translate(cx,cy);c.rotate(-.24);c.scale(1,.48);
   const halo=c.createRadialGradient(0,0,8,0,0,Math.min(w,h)*.34);halo.addColorStop(0,"rgba(210,224,255,.24)");halo.addColorStop(.22,"rgba(105,142,205,.12)");halo.addColorStop(1,"rgba(5,8,18,0)");
   c.fillStyle=halo;c.beginPath();c.arc(0,0,Math.min(w,h)*.34,0,Math.PI*2);c.fill();
   for(let arm=0;arm<3;arm++){c.save();c.rotate(arm*Math.PI*2/3);c.strokeStyle=arm===1?"rgba(175,205,255,.28)":"rgba(220,230,255,.18)";c.lineWidth=3;c.shadowColor="#9bc8ff";c.shadowBlur=18;c.beginPath();for(let t=.12;t<5.4;t+=.035){const r=7+t*12;const x=Math.cos(t)*r,y=Math.sin(t)*r;if(t===.12)c.moveTo(x,y);else c.lineTo(x,y);}c.stroke();c.restore();}
   const core=c.createRadialGradient(0,0,1,0,0,58);core.addColorStop(0,"#f3f6ff");core.addColorStop(.12,"rgba(190,215,255,.92)");core.addColorStop(.38,"rgba(120,160,220,.4)");core.addColorStop(1,"rgba(120,160,220,0)");
   c.fillStyle=core;c.shadowColor="#d8e7ff";c.shadowBlur=26;c.beginPath();c.arc(0,0,58,0,Math.PI*2);c.fill();c.restore();
   // Nearby pale moon and a tiny orbiting world.
   c.save();c.fillStyle="#cbd3e2";c.shadowColor="#dce8ff";c.shadowBlur=20;c.beginPath();c.arc(w*.18,h*.25,Math.min(w,h)*.045,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle="rgba(80,94,118,.28)";c.beginPath();c.arc(w*.165,h*.23,8,0,Math.PI*2);c.arc(w*.195,h*.27,5,0,Math.PI*2);c.fill();c.restore();
  }else if(s.id==="observatory"){
   c.save();c.translate(w*.76,h*.25);for(let i=0;i<8;i++){c.strokeStyle="rgba(155,123,255,.24)";c.lineWidth=1;c.beginPath();c.ellipse(0,0,70+i*18,24+i*9,-.35,0,Math.PI*2);c.stroke();}
   const g=c.createRadialGradient(-18,-18,3,0,0,62);g.addColorStop(0,"#c8c8e8");g.addColorStop(.35,"#565a7a");g.addColorStop(1,"#111421");c.fillStyle=g;c.beginPath();c.arc(0,0,42,0,Math.PI*2);c.fill();c.restore();
  }else{
   // Earth hangs above the lunar horizon; rings of faint orbital dust.
   c.save();c.translate(w*.77,h*.24);c.fillStyle="#9bbbd5";c.shadowColor="#83caff";c.shadowBlur=34;c.beginPath();c.arc(0,0,Math.min(w,h)*.105,0,Math.PI*2);c.fill();c.shadowBlur=0;
   c.fillStyle="#263c54";c.beginPath();c.arc(-12,-9,Math.min(w,h)*.09,0,Math.PI*2);c.fill();c.globalAlpha=.5;c.strokeStyle="#d7eaff";c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.ellipse(0,0,Math.min(w,h)*(.13+i*.025),Math.min(w,h)*(.035+i*.009),-.18,0,Math.PI*2);c.stroke();}c.restore();
  }
 }
 private drawParallax(c:CanvasRenderingContext2D,sx:number,gy:number){
  c.save();c.translate(-sx*.22,0);c.fillStyle="#10131b";c.beginPath();c.moveTo(sx*.22,gy);for(let x=0;x<14000;x+=140)c.lineTo(x,gy-70-Math.sin(x*.002)*35-Math.cos(x*.006)*22);c.lineTo(14000,gy);c.closePath();c.fill();
  // village silhouettes only in the home sections
  const s=this.sections[Math.max(0,this.currentSection())]!;
  if(s.x<6300){c.translate(-sx*.35,0);for(let i=0;i<34;i++){const x=i*155+25;const bw=90+(i%3)*22,bh=70+(i*17%75),y=gy-bh;c.fillStyle=i%4===0?"#171923":"#11141d";c.fillRect(x,y,bw,bh);c.beginPath();c.moveTo(x-10,y);c.lineTo(x+bw/2,y-36);c.lineTo(x+bw+10,y);c.fill();if(i%3===0){c.fillStyle="rgba(255,179,71,.55)";c.fillRect(x+bw*.65,y+28,7,10);}}}
  c.restore();
 }
 private drawLandmarks(c:CanvasRenderingContext2D,sx:number,gy:number){
  for(const l of this.landmarks){const x=l.x-sx;if(x<-180||x>this.width+180)continue;c.save();c.translate(x,0);
   if(l.kind==="telescope"){c.fillStyle="#303541";c.fillRect(18,gy-55,54,55);c.strokeStyle="#a9b0bf";c.lineWidth=8;c.beginPath();c.moveTo(38,gy-55);c.lineTo(70,gy-115);c.stroke();c.fillStyle="#d9dde5";c.beginPath();c.arc(70,gy-115,9,0,7);c.fill();c.strokeStyle="#ffb347";c.shadowColor="#ffb347";c.shadowBlur=16;c.beginPath();c.arc(70,gy-115,17,0,7);c.stroke();}
   if(l.kind==="lens"){c.strokeStyle="#d9dde5";c.lineWidth=4;c.shadowColor="#fff";c.shadowBlur=12;c.beginPath();c.arc(17,gy-20,14,0,7);c.stroke();}
   if(l.kind==="posts"){for(let i=0;i<3;i++){c.fillStyle="#777d89";c.fillRect(i*24,gy-70-(i===1?12:0),13,70);c.strokeStyle="#5aa9ff";c.beginPath();c.arc(i*24+6,gy-75-(i===1?12:0),4,0,7);c.stroke();}}
   if(l.kind==="mirrors"){c.fillStyle="#202633";c.fillRect(0,gy-100,100,100);for(let i=0;i<2;i++){c.save();c.translate(25+i*50,gy-65);c.rotate(-.4+i*.8);c.fillStyle="#d9dde5";c.fillRect(-5,-28,10,56);c.restore();}c.strokeStyle="#9b7bff";c.shadowColor="#9b7bff";c.shadowBlur=15;c.beginPath();c.moveTo(25,gy-80);c.lineTo(80,gy-25);c.stroke();}
   if(l.kind==="airtest"){c.fillStyle="#1b2029";c.fillRect(0,gy-100,82,100);c.strokeStyle="#a9b0bf";c.strokeRect(8,gy-92,66,84);c.fillStyle="#ffb347";c.shadowColor="#ffb347";c.shadowBlur=16;c.beginPath();c.arc(42,gy-54,5+Math.sin(this.time*3)*2,0,7);c.fill();c.shadowBlur=0;c.strokeStyle="#d9dde5";c.beginPath();c.arc(41,gy-110,16,0,7);c.stroke();}
    if(l.kind==="moonwalk"){c.fillStyle="#a9b0bf";c.beginPath();c.ellipse(38,gy-3,40,6,0,0,7);c.fill();for(let i=0;i<3;i++){c.fillStyle="rgba(247,248,252,.7)";c.beginPath();c.ellipse(18+i*20,gy-8,5,2,0,0,7);c.fill();}}
    if(l.kind==="shell"){c.fillStyle="#161b25";c.fillRect(0,gy-70,64,70);c.strokeStyle="#d9dde5";c.lineWidth=2;c.strokeRect(8,gy-62,48,54);c.fillStyle="#f7f8fc";c.beginPath();c.arc(32,gy-42,12,0,7);c.fill();}
   if(l.kind==="ama"){this.drawAma(c,12,gy-96);}
   if(l.kind==="ice"){c.fillStyle="#5aa9ff";c.shadowColor="#5aa9ff";c.shadowBlur=22;c.beginPath();c.moveTo(5,gy);c.lineTo(20,gy-55);c.lineTo(36,gy-15);c.lineTo(56,gy-65);c.lineTo(76,gy);c.fill();}
   if(l.kind==="beacon"){c.fillStyle="#202735";c.fillRect(20,gy-80,28,80);c.fillStyle="#5aa9ff";c.shadowColor="#5aa9ff";c.shadowBlur=20;c.beginPath();c.arc(34,gy-84,8,0,7);c.fill();}
   if(l.kind==="relay"){c.strokeStyle="#9da6b5";c.lineWidth=5;c.beginPath();c.arc(60,gy-85,52,Math.PI,Math.PI*2);c.stroke();for(let i=0;i<3;i++){const a=Math.PI+i*Math.PI/2;c.beginPath();c.moveTo(60,gy-85);c.lineTo(60+Math.cos(a)*62,gy-85+Math.sin(a)*62);c.stroke();}c.fillStyle="#5aa9ff";c.shadowColor="#5aa9ff";c.shadowBlur=20;c.beginPath();c.arc(60,gy-85,8,0,7);c.fill();}
   if(l.kind==="signal"){c.strokeStyle="#ffb347";c.lineWidth=2;c.shadowColor="#ffb347";c.shadowBlur=18;for(let i=0;i<3;i++){c.beginPath();c.arc(30,gy-40,15+i*12,-1.2,1.2);c.stroke();}}
   c.restore();
  }
 }
 private drawPlatforms(c:CanvasRenderingContext2D,sx:number,gy:number){for(const p of this.platforms){const x=p.x-sx;if(x+p.w<0||x>this.width)continue;const y=gy+(p.y-590);c.fillStyle=this.currentSection()>=5?"#262a35":"#161a23";c.fillRect(x,y,p.w,p.h);c.fillStyle="#d9dde5";c.fillRect(x,y,p.w,3);c.fillStyle="rgba(255,255,255,.08)";c.fillRect(x,y+3,p.w,1);}}
 private drawHazards(c:CanvasRenderingContext2D,sx:number,gy:number){
  for(const h of this.hazards){const x=h.x-sx,y=gy+(h.y-590)+Math.sin(this.time*h.speed+h.phase)*34;if(x<-80||x>this.width+80)continue;c.save();c.translate(x,y);c.rotate(this.time*.35+h.phase);
   c.shadowColor=h.kind==="drone"?"#5aa9ff":"#aab6ca";c.shadowBlur=18;c.fillStyle=h.kind==="drone"?"#202b3e":"#687181";c.strokeStyle="#c7d0df";c.lineWidth=1.5;c.beginPath();
   for(let i=0;i<8;i++){const a=i*Math.PI/4,r=h.r*(i%2?.82:1.08);const px=Math.cos(a)*r,py=Math.sin(a)*r;if(i===0)c.moveTo(px,py);else c.lineTo(px,py);}c.closePath();c.fill();c.stroke();c.shadowBlur=0;
   if(h.kind==="drone"){c.fillStyle="#5aa9ff";c.shadowColor="#5aa9ff";c.shadowBlur=14;c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();c.strokeStyle="rgba(90,169,255,.55)";c.beginPath();c.arc(0,0,h.r+8,0,Math.PI*2);c.stroke();}
   else{c.fillStyle="rgba(255,255,255,.22)";c.beginPath();c.arc(-h.r*.22,-h.r*.2,h.r*.22,0,Math.PI*2);c.fill();}
   c.restore();
  }
 }
 private drawMote(c:CanvasRenderingContext2D,x:number,y:number,gy:number){
  const feet=gy+(y-590)+this.player.h;const speed=Math.abs(this.player.vx);const moving=this.player.onGround&&speed>18;const running=moving&&speed>165;
  const stride=moving?Math.sin(this.time*(running?13:8)):0;const airborne=!this.player.onGround;const facing=this.player.facing;
  c.save();c.translate(x+this.player.w/2,feet);c.scale(facing,1);
  // Ground contact and soft cyan life-support spill.
  c.fillStyle="rgba(0,0,0,.58)";c.beginPath();c.ellipse(0,3,29,7,0,0,Math.PI*2);c.fill();
  c.globalAlpha=.24;c.fillStyle="#59bfff";c.shadowColor="#55baff";c.shadowBlur=25;c.beginPath();c.ellipse(-5,-3,24,4,0,0,Math.PI*2);c.fill();c.globalAlpha=1;c.shadowBlur=0;
  // Suit legs: separate upper/lower segments with visible joints and boot soles.
  const legA=airborne?-.48:stride*.62,legB=airborne?.42:-stride*.62;
  const drawLeg=(hipX:number,angle:number,phase:number)=>{
   c.save();c.translate(hipX,-36);c.rotate(angle);
   c.strokeStyle="#252d3a";c.lineWidth=12;c.lineCap="round";c.beginPath();c.moveTo(0,0);c.lineTo(phase*5,17);c.stroke();
   c.strokeStyle="#e8edf5";c.lineWidth=8;c.beginPath();c.moveTo(0,0);c.lineTo(phase*5,17);c.stroke();
   c.fillStyle="#687487";c.beginPath();c.arc(phase*5,17,4,0,Math.PI*2);c.fill();
   c.translate(phase*5,17);c.rotate(-angle*.48+phase*.16);
   c.strokeStyle="#e9eef6";c.lineWidth=8;c.beginPath();c.moveTo(0,0);c.lineTo(phase*7,16);c.stroke();
   c.fillStyle="#1a2432";c.beginPath();c.roundRect(phase*7-5,11,17,8,3);c.fill();
   c.fillStyle="#a9b7c8";c.fillRect(phase*7+5,13,7,2);c.restore();
  };
  drawLeg(-6,legA,1);drawLeg(6,legB,-1);
  // Life-support backpack with pressure canister and blue status strip.
  c.save();c.translate(-13,-72);c.fillStyle="#202a39";c.strokeStyle="#aebdce";c.lineWidth=2;c.beginPath();c.roundRect(-12,-19,22,39,7);c.fill();c.stroke();
  c.fillStyle="#66778d";c.fillRect(-7,-13,11,22);c.fillStyle="#5bbcff";c.shadowColor="#5bbcff";c.shadowBlur=9;c.fillRect(-5,-9,3,13);c.shadowBlur=0;c.fillStyle="#dfe8f4";c.fillRect(-8,17,14,4);c.restore();
  // Body and articulated arms.
  c.save();c.translate(0,-51);c.rotate(airborne?-.1:stride*.045);
  c.fillStyle="#dfe6ef";c.strokeStyle="#65758a";c.lineWidth=2;c.beginPath();c.roundRect(-13,-24,27,43,9);c.fill();c.stroke();
  c.fillStyle="#9eacbf";c.fillRect(-11,-8,22,5);c.fillStyle="#182434";c.fillRect(-5,-20,11,11);
  c.fillStyle="#58c4ff";c.shadowColor="#58c4ff";c.shadowBlur=12;c.beginPath();c.arc(1,-14,3.5,0,Math.PI*2);c.fill();c.shadowBlur=0;
  c.strokeStyle="#f0f4fa";c.lineWidth=7;c.lineCap="round";
  const armSwing=moving?stride*.55:(airborne?-.35:.06);
  c.save();c.translate(-9,-16);c.rotate(-armSwing-.18);c.beginPath();c.moveTo(0,0);c.lineTo(-3,17);c.stroke();c.fillStyle="#b7c5d6";c.beginPath();c.arc(-3,19,4,0,Math.PI*2);c.fill();c.restore();
  c.save();c.translate(10,-16);c.rotate(armSwing+.22);c.beginPath();c.moveTo(0,0);c.lineTo(5,16);c.stroke();c.fillStyle="#b7c5d6";c.beginPath();c.arc(5,18,4,0,Math.PI*2);c.fill();c.restore();
  c.restore();
  // Helmet: side-facing silhouette, glossy dark visor, mechanical ear ring.
  c.save();c.translate(4,-105+(airborne?-3:0));c.fillStyle="#eaf0f7";c.strokeStyle="#69798e";c.lineWidth=2.4;c.beginPath();c.ellipse(0,0,22,24,-.08,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle="#111c2b";c.strokeStyle="#91a6c1";c.lineWidth=2;c.beginPath();c.ellipse(8,1,14,18,-.12,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle="rgba(90,190,255,.48)";c.beginPath();c.ellipse(12,-8,4,7,-.4,0,Math.PI*2);c.fill();
  c.fillStyle="#aab8c9";c.beginPath();c.arc(-17,1,7,0,Math.PI*2);c.fill();c.strokeStyle="#53657b";c.stroke();
  c.fillStyle="#202b3b";c.beginPath();c.arc(-17,1,3,0,Math.PI*2);c.fill();
  // Signature antenna and luminous blue tip.
  c.strokeStyle="#dce7f5";c.lineWidth=2.4;c.beginPath();c.moveTo(-1,-22);c.quadraticCurveTo(0,-34,7,-39);c.stroke();
  c.fillStyle="#5bc4ff";c.shadowColor="#5bc4ff";c.shadowBlur=17;c.beginPath();c.arc(7,-40,4,0,Math.PI*2);c.fill();c.restore();
  // Tiny boot thruster plume when the player fires in low gravity.
  if(this.keys.has("KeyQ")&&this.currentSection()>=5){c.fillStyle="#65caff";c.shadowColor="#65caff";c.shadowBlur=18;c.beginPath();c.moveTo(-22,-67);c.lineTo(-42,-62+Math.sin(this.time*45)*4);c.lineTo(-22,-57);c.fill();}
  c.restore();
 }
 private drawAma(c:CanvasRenderingContext2D,x:number,y:number){c.save();c.translate(x,y);c.fillStyle="#c8c4bd";c.beginPath();c.arc(12,0,12,0,7);c.fill();c.fillRect(2,12,20,42);c.strokeStyle="#c8c4bd";c.lineWidth=5;c.beginPath();c.moveTo(5,53);c.lineTo(3,79);c.moveTo(19,53);c.lineTo(22,79);c.stroke();c.fillStyle="#ffb347";c.shadowColor="#ffb347";c.shadowBlur=18;c.beginPath();c.arc(30,38,5,0,7);c.fill();c.restore();}
 private drawForeground(c:CanvasRenderingContext2D,sx:number,gy:number,w:number){const s=this.sections[Math.max(0,this.currentSection())]!;if(s.x<6300){c.fillStyle="#0b0d13";for(let i=0;i<50;i++){const x=((i*57-sx*1.05)%w+w)%w;c.fillRect(x,gy-5-(i*17%20),2,5+(i%3)*4);}}if(s.x>=6300){c.strokeStyle="rgba(217,221,229,.12)";for(let i=0;i<16;i++){const x=((i*110-sx*.8)%w+w)%w;c.beginPath();c.arc(x,gy+20,15+i%4*8,0,Math.PI);c.stroke();}}}
 private frame=(now:number)=>{const dt=Math.min((now-this.last)/1000||0,.033);this.last=now;this.update(dt);this.draw();requestAnimationFrame(this.frame);};
}