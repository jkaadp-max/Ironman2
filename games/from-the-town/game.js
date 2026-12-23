import * as THREE from 'three';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x87918a);scene.fog=new THREE.FogExp2(0x87918a,.012);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,500);camera.position.set(0,1.7,18);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.domElement.id='view';document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xcbd8df,0x30382d,1.7));const sun=new THREE.DirectionalLight(0xffe4b7,2.1);sun.position.set(-25,45,20);sun.castShadow=true;scene.add(sun);
const mat=(c,r=1)=>new THREE.MeshStandardMaterial({color:c,roughness:r});function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
box(220,.3,220,mat(0x465342),0,-.3,0);box(220,.12,12,mat(0x55534b),0,-.08,0);box(12,.12,220,mat(0x55534b),0,-.07,0);
const buildings=[];function house(name,x,z,color=0x777365){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const base=new THREE.Mesh(new THREE.BoxGeometry(10,5.5,8),mat(color));base.position.y=2.75;base.castShadow=true;base.receiveShadow=true;g.add(base);const roof=new THREE.Mesh(new THREE.ConeGeometry(7.2,3.3,4),mat(0x393b39));roof.rotation.y=Math.PI/4;roof.position.y=7.1;g.add(roof);for(const sx of [-2.8,2.8]){const win=new THREE.Mesh(new THREE.BoxGeometry(1.35,1.5,.12),new THREE.MeshStandardMaterial({color:0x9eb4b5,emissive:0x182c31}));win.position.set(sx,3.4,4.06);g.add(win)}const door=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.6,.18),mat(0x382b21));door.position.set(0,1.3,4.1);g.add(door);box(3,.45,.2,mat(0xc3b994),x,5.7,z+4.18);buildings.push({name,x,z})}
house('THE DINER',-18,-20,0x827765);house('COLONIAL HOUSE',17,-28,0x777b73);house('GENERAL STORE',28,15,0x817b68);house('OLD CHURCH',-28,25,0x77766e);house('SAFE HOUSE',-5,43,0x777d73);
let seed=24;function rand(){seed=(seed*9301+49297)%233280;return seed/233280}for(let i=0;i<115;i++){const x=(rand()-.5)*190,z=(rand()-.5)*190;if(Math.abs(x)<10||Math.abs(z)<10||buildings.some(b=>Math.abs(x-b.x)<10&&Math.abs(z-b.z)<10))continue;const h=5+rand()*9;const t=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,h*.48,7),mat(0x4b3829));t.position.set(x,h*.24,z);t.castShadow=true;scene.add(t);const crown=new THREE.Mesh(new THREE.ConeGeometry(2.4+rand()*1.4,h*.62,7),mat(0x203b2b));crown.position.set(x,h*.72,z);crown.castShadow=true;scene.add(crown)}
// Town residents: original NPCs who walk around during the day and seek shelter at night.
const residents=[];
const residentColors=[0x8c6b52,0x526b78,0x77704b,0x765b70,0x64765b];
for(let i=0;i<5;i++){
 const person=new THREE.Group();
 const clothes=mat(residentColors[i]),skin=mat(0xb88e70),hair=mat(0x29221e);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.72,3,7),clothes);torso.position.y=1.05;person.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),skin);head.position.y=1.72;person.add(head);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.245,10,6),hair);cap.scale.y=.38;cap.position.y=1.88;person.add(cap);
 person.position.set(-35+i*17,0,8+(i%2)*8);scene.add(person);
 residents.push({mesh:person,home:buildings[(i+1)%buildings.length],phase:i*1.7,dialogue:["Have you found a safe place for tonight?","The road never seems to lead out of here.","I heard something moving beyond the trees.","Stay close to the lights after sunset.","The old church may hold something useful."][i]});
}
const player={x:0,z:18,yaw:0,pitch:0};let keys={},started=false,night=false,minutes=480,day=1,supplies=0,talisman=0;
const monster=new THREE.Group(),darkMat=mat(0x101416),eyes=new THREE.MeshBasicMaterial({color:0xe4e0bf});const body=new THREE.Mesh(new THREE.CapsuleGeometry(.65,1.4,4,8),darkMat);body.position.y=1.25;monster.add(body);for(const x of [-.23,.23]){const e=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),eyes);e.position.set(x,1.65,.58);monster.add(e)}monster.position.set(65,0,-65);scene.add(monster);monster.visible=false;
const msg=document.querySelector('#msg'),clock=document.querySelector('#clock'),bag=document.querySelector('#bag'),overlay=document.querySelector('#overlay');function say(t){msg.textContent=t}
function interact(){let best=null,d=1e9;for(const b of buildings){const q=Math.hypot(player.x-b.x,player.z-b.z);if(q<13&&q<d){best=b;d=q}}if(!best){say('Nothing nearby. Search the buildings.');return}if(best.name==='OLD CHURCH'&&!talisman){talisman=1;say('You discover a small protective charm.')}else if(best.name==='THE DINER'||best.name==='GENERAL STORE'){supplies+=2;say('You collect useful supplies.')}else say('You found shelter. The doors are secure.')}
document.querySelector('#action').onclick=interact;document.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '||e.key==='Enter')interact()});document.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let dragging=false,lx=0,ly=0;renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lx=e.clientX;ly=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(!dragging||!started)return;player.yaw-=(e.clientX-lx)*.004;player.pitch=Math.max(-.45,Math.min(.45,player.pitch-(e.clientY-ly)*.003));lx=e.clientX;ly=e.clientY});renderer.domElement.addEventListener('pointerup',()=>dragging=false);
for(const id of ['up','down','left','right']){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();keys[id]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>keys[id]=false))}
function start(){overlay.style.display='none';started=true;requestAnimationFrame(loop)}document.querySelector('#start').onclick=start;let last=performance.now();
function loop(now){if(!started)return;const dt=Math.min((now-last)/16.67,2);last=now;const f=(keys.w||keys.arrowup||keys.up?1:0)-(keys.s||keys.arrowdown||keys.down?1:0),s=(keys.d||keys.arrowright||keys.right?1:0)-(keys.a||keys.arrowleft||keys.left?1:0),v=keys.shift?.22:.13;player.x+=(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*v*dt;player.z+=(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*s)*v*dt;camera.position.set(player.x,1.7,player.z);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
minutes+=.16*dt;if(minutes>=1440){minutes=0;day++}const dark=minutes>=1140||minutes<360;if(dark!==night){night=dark;scene.background.set(night?0x090f19:0x87918a);scene.fog.color.set(night?0x090f19:0x87918a);sun.intensity=night?.15:2.1;monster.visible=night;say(night?'Night has fallen. Find shelter!':'Morning. The town is quiet again.')}
// Residents stroll through town in daylight; when darkness falls, they disappear into shelter.
for(const npc of residents){
 if(night){npc.mesh.visible=false;continue}
 npc.mesh.visible=true;
 const tx=npc.home.x+Math.sin(now*.00018+npc.phase)*8;
 const tz=npc.home.z+Math.cos(now*.00015+npc.phase)*8;
 npc.mesh.position.x+=(tx-npc.mesh.position.x)*.003*dt;
 npc.mesh.position.z+=(tz-npc.mesh.position.z)*.003*dt;
 npc.mesh.rotation.y=Math.atan2(tx-npc.mesh.position.x,tz-npc.mesh.position.z);
}
const nearbyResident=residents.find(n=>!night&&Math.hypot(player.x-n.mesh.position.x,player.z-n.mesh.position.z)<3.2);
if(nearbyResident&&Math.floor(now/5000)!==window.lastNpcTalk){window.lastNpcTalk=Math.floor(now/5000);say(nearbyResident.dialogue)}
if(night){const a=Math.atan2(player.x-monster.position.x,player.z-monster.position.z);monster.position.x+=Math.sin(a)*.035*dt;monster.position.z+=Math.cos(a)*.035*dt;monster.lookAt(player.x,1,player.z);if(Math.hypot(player.x-monster.position.x,player.z-monster.position.z)<2.2){if(talisman){talisman=0;monster.position.x-=Math.sin(a)*24;monster.position.z-=Math.cos(a)*24;say('Your charm gave you time to escape.')}else say('A presence is close. Reach a safe building!')}}
clock.textContent='DAY '+day+' · '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(Math.floor(minutes%60)).padStart(2,'0');bag.textContent='Charm: '+talisman+' · Supplies: '+supplies;renderer.render(scene,camera);requestAnimationFrame(loop)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
