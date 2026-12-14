'use strict'
;(()=>{
const el=id=>document.getElementById(id),sky=el('sky'),stage=el('titleScene'),intro=el('intro'),film=el('portal'),arrival=el('arrival'),skip=el('skip')
const pet=document.querySelector('#brand img'),root=document.documentElement
let width,height,stars,frame,last=0,playing=false,started,callback,portalStart,failed
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>x*x*(3-2*x)
function fit(canvas,w,h){
 const res=Math.min(devicePixelRatio,2)
 canvas.width=w*res;canvas.height=h*res;canvas.getContext('2d').scale(res,res)
}
function size(){
 width=innerWidth;height=innerHeight;fit(sky,width,height);fit(stage,width,height)
 let seed=127
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 stars=Array.from({length:Math.round(width*height/1550)},(_,i)=>[random()*width,random()*height,random()*.85+.18,random()*7,i%38===0])
 window.motion()
}
function glint(c,x,y,r){
 c.save()
 const glow=c.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,c.fillStyle);glow.addColorStop(1,'transparent')
 c.fillStyle=glow;c.globalAlpha*=.4;c.fillRect(x-r,y-r,2*r,2*r)
 c.globalAlpha/=.4;c.fillRect(x-r,y-.45,r*2,.9);c.fillRect(x-.45,y-r,.9,r*2)
 c.restore()
}
function night(c,t,light=false){
 c.clearRect(0,0,width,height);c.fillStyle=light?'#536eac':'#f1f5ff'
 for(const [x,y,r,p,cross] of stars){
  c.globalAlpha=(.28+.18*Math.sin(t*.0012+p))*(light?.54:1)
  if(cross){c.globalAlpha+=.22;glint(c,x,y,r*9+4)}
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 c.globalAlpha=1
}
function animate(t){
 if(t-last>65||!last){night(sky.getContext('2d'),t,root.classList.contains('light'));last=t}
 if(!root.classList.contains('still')&&!document.hidden)frame=requestAnimationFrame(animate)
}
window.motion=()=>{cancelAnimationFrame(frame);last=0;animate(performance.now())}
addEventListener('resize',size);document.addEventListener('visibilitychange',window.motion);size()
const phrases=['Здравствуйте!','Я Quenty, ваш помощник по физике']
function write(c,t){
 const font=Math.min(width*(width<650?.073:.043),height*.077,64),y=height/2
 const lines=phrases.map((msg,i)=>{
  c.font='510 '+font+'px Inter, Arial'
  const px=Math.min(font,width*.87*font/c.measureText(msg).width)
  c.font='510 '+px+'px Inter, Arial'
  const w=c.measureText(msg).width
  return {msg,px,w,x:(width-w)/2}
 })
 const dot=Math.max(15,Math.min(font*.58,width*.047)),gap=dot*1.6
 // Frame anchors in the reference at 30 fps. Allow extra reading time for Russian.
 const beats=[[0,17,37,76,89,101],[101,103,135,187,209,210]]
 function pos(f){
  const i=f<101?0:1,{x,w}=lines[i],r=x+w,[a,b,d,e,g]=beats[i]
  let X,Y=y+dot*.2,angle=0
  if(f<b){
   const u=clamp((f-a)/(b-a))
   X=i?x-gap*(1-u):width*.13+(x-width*.13)*u
   Y-=i?0:height*.2*(1-smooth(u))
  }else if(f<d) X=x+w*(f-b)/(d-b)
  else if(f<e){
   const u=(f-d)/(e-d)
   X=r-w*smooth(u)+gap*Math.sin(2*Math.PI*u)
   Y-=Math.min(height*.22,width*.17)*Math.sin(Math.PI*u)
   angle=-Math.PI*2*smooth(u)
  }else if(f<g)X=x+w*(f-e)/(g-e)
  else if(i===1){const u=clamp((f-g)/12);X=r+(width*.565-r)*smooth(u);Y-=Math.sin(Math.PI*u)*height*.09;angle=-Math.PI*2*u}
  else{
   const u=clamp((f-g)/12)
   X=r+(lines[1].x-gap-r)*smooth(u)+dot*Math.sin(u*2*Math.PI)
   Y-=Math.sin(Math.PI*u)*height*.115;angle=-Math.PI*2*u
  }
  return [X,Y,angle]
 }
 let f=t*.03,i=f<101?0:1,{x,w,msg,px}=lines[i],[a,b,d,e,g]=beats[i]
 const [xx,yy,rot]=pos(f)
 c.textAlign='center';c.textBaseline='middle';c.font='510 '+px+'px Inter, Arial';c.fillStyle='white'
 const begin=clamp((f-e)/(g-e)),end=clamp((f-b)/(d-b))
 c.save();c.beginPath();c.rect(x+begin*w,y-px,(end-begin)*w,px*2);c.clip();c.fillText(msg,width/2,y+2);c.restore()
 for(let n=2;n>0;n--){const [tx,ty]=pos(f-n*1.9),s=dot*(n===1?.44:.25);c.fillRect(tx-s/2,ty-s/2,s,s)}
 c.save();c.translate(xx,yy);c.rotate(rot)
 if(pet.naturalWidth)c.drawImage(pet,-dot/2,-dot/2,dot,dot)
 else c.fillRect(-dot/2,-dot/2,dot,dot)
 c.restore()
}
function warp(c,t){
 const zoom=1+Math.pow(clamp((t-1950)/1150),5)*18
 c.save();c.translate(width/2,height/2);c.fillStyle='white'
 for(let i=1;i<2000;i++){
  const p=i/2000,r=p*height*.44*zoom,a=p*6.8+i%4*1.571-t*.002+Math.sin(i*28)*.2
  c.globalAlpha=clamp(t/750)*(.5+.43*Math.cos(i))
  c.fillRect(Math.cos(a)*r,Math.sin(a)*r,zoom,zoom)
 }
 c.restore()
}
function tick(now){
 if(!playing)return
 const c=stage.getContext('2d'),t=now-started
 if(t<7366){night(c,t);write(c,t)}
 else{
  if(!portalStart){portalStart=now;film.play().catch(()=>failed=true)}
  let elapsed=now-portalStart
  if(elapsed>900&&film.currentTime<.02||elapsed>4400&&!film.ended)failed=true
  let v=failed?elapsed:film.currentTime*1000
  if(failed){night(c,t);warp(c,v)}
  film.style.opacity=failed?0:clamp(v/115)
  if(v>2890||film.ended){
   if(!arrival.dataset.start)arrival.dataset.start=String(now)
   const age=now-Number(arrival.dataset.start),u=clamp(age/450)
   arrival.style.opacity=u;arrival.style.transform='scale('+(1+.11*clamp(age/2900))+')'
   arrival.style.filter='brightness('+(1+3*(1-u))+')'
   arrival.lastElementChild.style.clipPath='inset(0 '+(100-100*clamp((age-450)/670))+'% 0 '+clamp((age-2100)/480)*100+'%)'
   if(age>2650)return end()
  }
 }
 requestAnimationFrame(tick)
}
function end(skipped=false){
 if(!playing)return
 playing=false;film.pause();intro.hidden=true
 for(const part of document.querySelectorAll('header,main')){part.inert=false;if(!root.classList.contains('still'))part.animate([{opacity:0,transform:'translateY(12px)',filter:'blur(8px)'},{opacity:1,transform:'none',filter:'none'}],{duration:540,easing:'ease-out'})}
 callback?.(skipped)
}
window.welcome=done=>{
 if(playing)return
 playing=true;started=performance.now();callback=done;portalStart=0;failed=false
 arrival.removeAttribute('data-start');arrival.style.opacity=film.style.opacity=0
 intro.hidden=false;film.muted=true;film.load()
 for(const part of document.querySelectorAll('header,main'))part.inert=true
 skip.focus({preventScroll:true});requestAnimationFrame(tick)
}
skip.onclick=()=>end(true);document.addEventListener('keydown',e=>{if(playing&&e.key==='Escape')end(true)})
window.drawPath=()=>{
 const graph=el('trail');if(!graph)return
 fit(graph,640,220)
 const c=graph.getContext('2d'),start=performance.now()
 function draw(now){
  if(!graph.isConnected)return
  const p=root.classList.contains('still')?1:clamp((now-start)/4000)
  c.clearRect(0,0,640,220);c.fillStyle=getComputedStyle(root).getPropertyValue('--ink')
  for(let i=0;i<2300*p;i++){let x=i/2300;c.globalAlpha=.5+.4*Math.sin(i);c.fillRect(22+x*588+5*Math.sin(i*29),195-167*x*x+5*Math.cos(i*13),1.6,1.6)}
  c.globalAlpha=1;c.shadowBlur=12;c.shadowColor=c.fillStyle
  for(const x of [.1,.45,.8,p])if(x<=p)glint(c,22+x*588,195-167*x*x,x===p?16:9)
  c.shadowBlur=0;if(p<1)requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}
})()
