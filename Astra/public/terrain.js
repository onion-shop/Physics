// Рельеф и рассеяние света. Выполняется в Worker без загрузки изображений.
function paint(type,W,H) {
 let seed=147331
 function rand(){return (seed=seed*16807%2147483647)/2147483647}
 const a=new Float32Array(512*512)
 for(let i=0;i<a.length;i++)a[i]=rand()*2-1
 function noise(x,y){
  let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  let r=(j&511)*512,s=((j+1)&511)*512,t=(i+1)&511
  i&=511
  return (a[r+i]*(1-u)+a[r+t]*u)*(1-v)+(a[s+i]*(1-u)+a[s+t]*u)*v
 }
 const pixels=new Uint8ClampedArray(W*H*4)
 const sat=x=>x<0?0:x>1?1:x
 if(type==='moon'){
  const basins=[[-.39,-.47,.347],[-.65,-.17,.304],[-.76,.11,.21],[-.47,.19,.205],[-.18,.27,.12],[.168,-.42,.235],[.383,-.19,.259],[.58,.054,.184],[.74,-.326,.115],[.084,.13,.14],[.276,.12,.099]]
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k+=4){
   let x=(2*i+1)/W-1,y=(2*j+1)/W-1,z2=1-x*x-y*y
   if(z2<=0)continue
   let z=Math.sqrt(z2),u=x*2.7+.55*z,v=y*2.7+.19*z
   let rock=0,g=.57
   for(let f=1;f<1250;f*=2.07){rock+=g*noise(u*f+11,v*f+43);g*=.72}
   let nx=x+rock*.14,ny=y+.083*noise(9*v,9*u)+rock*.056,b=3
   for(let h=0;h<basins.length;h++){
    let m=basins[h],xx=(nx-m[0]),yy=(ny-m[1])
    b=Math.min(b,(xx*xx+yy*yy)/(m[2]*m[2]))
   }
   let sea=sat((1.5-b)*1.3+rock*.72)
   let gray=(175-73*sea+rock*43+noise(u*240,v*240)*13+(rand()-.5)*24)*(.47+.57*Math.pow(z,.48)-.07*x-.035*y)
   pixels[k]=gray*1.013;pixels[k+1]=gray;pixels[k+2]=gray*.99;pixels[k+3]=255*sat(z2*W*.35)
  }
  function crater(cx,cy,r,strength){
   const b=Math.ceil(r*1.35)
   for(let y=-b;y<=b;y++)for(let x=-b;x<=b;x++){
    let f=(x*x+y*y)/(r*r)
    if(f>1.8||cx+x<0||cx+x>=W||cy+y<0||cy+y>=H)continue
    let k=((cy+y)*W+(cx+x))*4
    if(!pixels[k+3])continue
    let shade=((x*.53+y*.85)/r*(f<.82?72:-48)+12)*(f<1?1:1-(f-1)*1.25)
    let add=strength*(shade+(f>.74&&f<1.17?39:f<.74?-16:0))
    for(let d=0;d<3;d++)pixels[k+d]+=add
   }
  }
  for(const [x,y,r] of [[.42,.742,.018],[.35,.405,.016],[.25,.447,.011],[.69,.583,.013]]){
   for(let t=0;t<130;t++){
    const angle=rand()*6.283,len=W*rand()*.45,dx=Math.sin(angle),dy=Math.cos(angle)
    for(let j=1;j<len;j++){
     let spread=Math.max(1,j*.024),alpha=(1-j/len)*.13
     for(let i=0;i<spread;i++){
      let m=(rand()-.5)*spread,k=((Math.round(y*H+j*dy-m*dx))*W+Math.round(x*W+j*dx+m*dy))*4
      if(pixels[k+3])for(let d=0;d<3;d++)pixels[k+d]+=alpha*(255-pixels[k+d])
     }
    }
   }
   crater(Math.round(x*W),Math.round(y*H),r*W,1.15)
  }
  for(let i=0;i<Math.min(26500,W*14);i++){
   const x=rand(),y=rand(),z=1-4*((x-.5)**2+(y-.5)**2)
   if(z<.005)continue
   let r=W*(.00032+.007*Math.pow(rand(),23))*Math.sqrt(z)
   if(r>.57)crater(Math.floor(x*W),Math.floor(y*H),r,.19+.52*rand())
  }
 }else{
  // Three banks of cumulus. Each lobe has a curved surface, edge scattering
  // and a light direction pointing back toward the centre of the composition.
  const aspect=W/H
  const portrait=aspect<1
  const banks=portrait?[
    [0,1,.95,[[0,.03,.24],[.04,.205,.168],[.19,.13,.106],[.265,.08,.105],[.375,.027,.077],[.075,.292,.106]]],
    [1,1,.79,[[.015,.15,.142],[.15,.048,.127],[.25,.014,.078]]],
    [1,0,.68,[[.13,.052,.143],[.27,.011,.09],[.026,.156,.095]]]
  ]:[
    [0,1,1,[[-.04,.25,.225],[.13,.182,.145],[.214,.106,.12],[.295,.10,.079],[.37,.036,.08],[.456,-.01,.058],[.035,.022,.182]]],
    [1,1,.88,[[-.03,.168,.17],[.083,.112,.105],[.156,.04,.087],[.262,-.008,.065]]],
    [1,0,.76,[[0,.145,.198],[.16,.116,.136],[.27,.052,.137],[.412,-.045,.102]]]
  ]
  for(const [side,top,power,roots] of banks){
   const lobes=[]
   function grow(x,y,r,z,tier){
    lobes.push([x,y,r,z])
    if(tier===0)return
    for(let i=0;i<7;i++){
     const a=(i+rand())*.898,dist=(.54+.38*rand())*r
     grow(x+Math.cos(a)*dist,y+Math.sin(a)*dist,r*(.23+rand()*.24),z+r*(.46+rand()*.39),tier-1)
    }
   }
   for(let [x,y,r] of roots)grow(x,y,r,0,3)
   const dim=Math.min(W,H)*(portrait?1.18:1),L=Math.min(W,Math.ceil(dim*.64)),T=Math.min(H,Math.ceil(dim*.63))
   const stride=Math.ceil(L/16),grid=Array.from({length:stride*Math.ceil(T/16)},()=>[])
   for(const [x,y,r,z] of lobes){
    const from=v=>Math.max(0,Math.floor((v-r-.047)*dim/16)),to=v=>Math.floor((v+r+.047)*dim/16)
    for(let j=from(y);j<=to(y)&&j*16<T;j++)for(let i=from(x);i<=to(x)&&i*16<L;i++)grid[j*stride+i].push(x,y,r,z)
   }
   for(let j=0;j<T;j++)for(let i=0;i<L;i++){
    const list=grid[(j>>4)*stride+(i>>4)]
    if(!list.length)continue
    let x=i/dim,y=j/dim,wx=0,wy=0,m=0
    for(let f=16,g=.012;f<2500;f*=2.09,g*=.54){
     const u=(x+wx*.28)*f+side*7,v=(y+wy*.28)*f+top*31
     const n=noise(u,v),b=noise(v+17,u+3)
     wx+=g*n;wy+=g*b;m+=g*(.45-Math.abs(n))
    }
    x+=wx;y+=wy
    let height=-2,edge=-1,lit=0
    for(let t=0;t<list.length;t+=4){
     const dx=x-list[t],dy=y-list[t+1],r=list[t+2],z=list[t+3],dist=dx*dx+dy*dy
     const d=(r*r-dist)/(2*r)+m*.36
     if(d>edge)edge=d
     if(d<0)continue
     const h=Math.sqrt(2*r*d)
     if(z+h>height){height=z+h;lit=sat((.42*dx+.79*dy-.32*h)/r+.25)}
    }
    if(edge<-.003)continue
    const k=4*((top?H-j-1:j)*W+(side?W-i-1:i))
    x=i/dim+wx*.22;y=j/dim+wy*.22
    const grain=.46*noise(x*46,y*46)+.34*noise(x*98,y*98)+.24*noise(x*226,y*226)+.16*noise(x*510,y*510)+.1*noise(x*1120,y*1120)
    const rim=Math.exp(-Math.max(0,edge)*65)
    const ambient=15+11*sat(y*3)+grain*12
    const value=power*(ambient+(1+grain*.83)*(rim*(78+63*lit)+lit*lit*87*Math.exp(-Math.max(0,edge)*16)))
    pixels[k]=value*.92;pixels[k+1]=value*.97+5;pixels[k+2]=value+15;pixels[k+3]=255*sat(.5+edge*285)
   }
  }
 }
 return pixels
}
onmessage=({data:[type,w,h]})=>{const p=paint(type,w,h);postMessage({type,w,h,p},[p.buffer])}
