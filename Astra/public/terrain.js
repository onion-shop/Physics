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
  // Layered density, domain distortion and self-shadow along the lunar light vector
  function density(x,y){
   const u=x*10,v=y*7
   let n=.78*noise(u,v)+.4*noise(u*2.3,v*2.3)
   let w=u+.22*n,h=v-.19*noise(u+7,v+1)
   for(let f=4,g=.32;f<1350;f*=2.07,g*=.58)n+=g*noise(w*f,h*f)
   return Math.max(.41-y-.96*x,.34-(1-x)*1.14-y,.29-(1-x)-1.2*(1-y))+.116*n
  }
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k+=4){
   let x=i/W,y=1-j/H
   if(Math.min(y+x,y+1-x,2-x-y)>.67)continue
   let d=density(x,y)
   if(d<-.025)continue
   let dx=x<.5?.002:-.002,dy=y>.5?-.004:.004
   let shade=sat((d-density(x+dx,y+dy))*18+.36)
   let l=12+(40+104*shade)*Math.exp(-Math.max(0,d)*10)+shade*13+noise(x*60,y*32)*7
   pixels[k]=l*.83;pixels[k+1]=l*.9+4;pixels[k+2]=l+17;pixels[k+3]=sat(d*62+.55)*244
  }
 }
 return pixels
}
onmessage=({data:[type,w,h]})=>{const p=paint(type,w,h);postMessage({type,w,h,p},[p.buffer])}
