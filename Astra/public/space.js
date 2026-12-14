(()=>{
const $=s=>document.getElementById(s),sky=$('sky'),p=$('planet'),intro=$('intro'),ctx=sky.getContext('2d'),pen=p.getContext('2d'),ic=intro.getContext('2d')
const {PI,sin,cos,sqrt,abs,min,max,floor,pow}=Math,tau=PI*2
let seed=93
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const noise=Float32Array.from({length:65536},rand)
function n(x,y){
 let a=floor(x),b=floor(y),u=x-a,v=y-b,j=(a+b*256)&65535
 u*=u*(3-2*u);v*=v*(3-2*v)
 return (noise[j]*(1-u)+noise[j+1&65535]*u)*(1-v)+(noise[j+256&65535]*(1-u)+noise[j+257&65535]*u)*v
}
function moon(){
 const c=document.createElement('canvas'),r=200;c.width=c.height=r*2
 let x=c.getContext('2d'),im=x.createImageData(400,400)
 for(let i=0;i<160000;i++){
 let u=(i%400-r+.5)/r,v=(floor(i/400)-r+.5)/r,z=1-u*u-v*v
 if(z<0)continue
 z=sqrt(z)
 let a=u*4+z*2+9,b=v*4+z+10,k=0
 for(let f=1;f<=128;f*=2)k+=(n(a*f,b*f)-.5)/pow(f,.43)
 let light=max(0,z*.52-u*.72-v*.46),maria=max(0,min(1,k*4+.52))
 let l=12+(135+maria*62+55*k+67*(rand()-.5))*pow(light,.62)+30*pow(1-z,6)
 im.data.set([l,l,l+1,255],i*4)
 }
 x.putImageData(im,0,0)
 x.globalCompositeOperation='source-atop'
 for(let i=0;i<2900;i++){
 let u=rand()*2-1,v=rand()*2-1,z=sqrt(1-u*u-v*v)
 if(!z)continue
 let s=1+rand()**7*12,alpha=max(0,z*.52-u*.72-v*.46)
 x.save();x.translate(r+u*r,r+v*r);x.rotate(Math.atan2(v,u));x.scale(z,1);x.rotate(-Math.atan2(v,u))
 let g=x.createLinearGradient(-s,-s,s,s);g.addColorStop(0,'white');g.addColorStop(.24,'black');g.addColorStop(.7,'white');g.addColorStop(1,'#444')
 x.fillStyle=g;x.globalAlpha=alpha*.33;x.beginPath();x.arc(0,0,s,0,tau);x.fill();x.restore()
 }
 return c
}
const texture=moon()
let w,h,d,dx=0,dy=0,mx=0,my=0,frame=0,dark=true,still=false,started=performance.now()
const stars=Array.from({length:1250},()=>[rand(),rand(),rand(),rand()])
const dust=Array.from({length:3200},()=>[rand(),(rand()+rand()+rand()-1.5)*rand()**2,rand()])
function size(){
 w=innerWidth;h=innerHeight;d=min(devicePixelRatio,2)
 for(let el of [sky,intro]){el.width=w*d;el.height=h*d;el.getContext('2d').scale(d,d)}
 draw(performance.now())
}
function flare(c,x,y,r){
 c.save();c.translate(x,y);let g=c.createRadialGradient(0,0,0,0,0,r*1.6)
 g.addColorStop(0,dark?'#fffd':'#0008');g.addColorStop(.13,dark?'#fff5':'#0002');g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(-2*r,-2*r,r*4,r*4)
 c.fillStyle=dark?'white':'black';c.beginPath()
 for(let i=0;i<8;i++){let a=i*PI/4,s=i%2?r*.098:r;c.lineTo(cos(a)*s,sin(a)*s)}
 c.fill();c.restore()
}
const logo=[]
for(let i=0;i<700;i++){
 let a=rand()*tau,x=cos(a)*(i<360?55:88),y=sin(a)*(i<360?55:21)
 logo.push([x*.809+y*.588,y*.809-x*.588,a,rand()])
}
function draw(now){
 let t=still?0:now/1000
 dark=!document.documentElement.classList.contains('light')
 dx+=(mx-dx)*.045;dy+=(my-dy)*.045
 ctx.clearRect(0,0,w,h);ctx.fillStyle=dark?'white':'black'
 for(let i=0;i<min(stars.length,260+w*h/950);i++){
 let [a,b,z,f]=stars[i],x=a*w+dx*z*18,y=b*h+dy*z*16,r=.45+1.25*z**4
 ctx.globalAlpha=(.15+f*.64+.12*sin(t+a*65))*(dark?1:.64)
 if(i%42===0)flare(ctx,x,y,3+6*z);else ctx.fillRect(x,y,r,r)
 }
 // Perspective arc with a travelling knot of stardust
 let start=.86,end=w<650?.18:.46
 for(let i=0;i<dust.length;i++){
 let [a,b,s]=dust[i],u=(a+t*.003)%1,x=u*w,y=h*(start-end*(u**4)+b*.14)+dy*9
 let v=abs(u-((t*.028+.88)%1))
 ctx.globalAlpha=min(1,(.22+max(0,.82-v*11))*(.4+s)*(.7+u*.3))*(dark?1:.65)
 if(i%397===0)flare(ctx,x,y,5+s*12);else ctx.fillRect(x,y,.4+s,.4+s)
 }
 ctx.globalAlpha=1
 pen.clearRect(0,0,780,450);pen.save();pen.translate(390+dx*10,225+dy*8+sin(t*.72)*5)
 pen.rotate(-.37);pen.lineWidth=1.6;pen.strokeStyle=dark?'#ffffff99':'#0008'
 function arc(a){pen.beginPath();pen.ellipse(0,0,331,71,0,a,a+PI);pen.stroke()}
 arc(PI)
 let a=(t*.24+.42)%tau
 function sat(){pen.fillStyle=dark?'white':'black';pen.beginPath();pen.arc(cos(a)*331,sin(a)*71,8,0,tau);pen.fill();flare(pen,cos(a)*331,sin(a)*71,32)}
 if(a>PI)sat()
 pen.save();pen.rotate(.37+dx*.045);pen.drawImage(texture,-158,-158,316,316);pen.restore()
 arc(0);if(a<=PI)sat();pen.restore()
 if(!intro.hidden){
 let f=min(1,(now-started)/1250)
 if(still||f>=1){intro.hidden=true;return}
 ic.clearRect(0,0,w,h);ic.fillStyle='white'
 for(let [x,y,a,l] of logo){
 let q=max(0,1-f*1.7)**2,r=q*l*w
 ic.fillRect(w/2+x+r*cos(a+5*q),h/2+y+r*sin(a+5*q),2+l*2,2+l*2)
 }
 intro.style.opacity=min(1,(1-f)*5)
 }
}
function tick(t){if(!still&&t-frame>32){draw(t);frame=t}requestAnimationFrame(tick)}
window.motion=()=>{still=document.documentElement.classList.contains('still');draw(performance.now())}
addEventListener('pointermove',e=>{mx=e.clientX/w-.5;my=e.clientY/h-.5})
addEventListener('resize',size);intro.onclick=()=>intro.hidden=true
setTimeout(()=>{intro.hidden=true},1450)
size();requestAnimationFrame(tick)
})()
