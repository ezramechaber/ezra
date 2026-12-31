// Cache the other edges for a single gesture. The pointer tracks a free
// position, so the attraction never accumulates against the user's motion.
function box(el){
 const r=el.getBoundingClientRect()
 return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}
}
function attract(d){
 const {t,origin,neighbors}=d
 const x=origin.x+d.freeX,y=origin.y+d.freeY
 const radius=d.touch?17:13
 let best=null
 for(const n of neighbors){
  const dx=(origin.w+n.w)/2+4,dy=(origin.h+n.h)/2+5
  if(Math.abs(n.x-x)>dx+24||Math.abs(n.y-y)>dy+24)continue
  const points=[[n.x-dx,n.y],[n.x+dx,n.y],[n.x,n.y-dy],[n.x,n.y+dy]]
  for(let i=0;i<4;i++){
   const [cx,cy]=points[i]
   const distance=Math.hypot(x-cx,y-cy)
   const held=d.snap?.n===n&&d.snap.i===i
   if(distance>radius+(held?6:0))continue
   const score=distance-(held?4:0)
   if(best&&score>=best.score)continue
   if(cx-origin.w/2<5||cx+origin.w/2>d.bounds.width-5||cy-origin.h/2<d.bounds.top+6||cy+origin.h/2>d.bounds.bottom-6)continue
   if(neighbors.some(o=>o!==n&&Math.abs(o.x-cx)<(origin.w+o.w)/2-3&&Math.abs(o.y-cy)<(origin.h+o.h)/2-3))continue
   best={n,i,score,cx,cy}
  }
 }
 d.snap=best
 const tx=best?best.cx:x,ty=best?best.cy:y
 move(t,tx-origin.x+d.initialX-t.x,ty-origin.y+d.initialY-t.y)
}
// Two close impacts with a short plastic tick and a lower door resonance.
let audioContext
function primeAudio(){
 try{
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context)return
  audioContext??=new Context()
  if(audioContext.state!=='running')audioContext.resume().catch(()=>{})
 }catch{}
}
function impact(rate,pitch){
 const data=new Float32Array(Math.ceil(rate*.135))
 for(let i=0;i<data.length;i++){
  const t=i/rate
  const ring=(hz,tau)=>Math.sin(2*Math.PI*hz*pitch*t)*Math.exp(-t/tau)
  const tap=t-.008
  const noise=Math.random()*2-1
  data[i]=.21*ring(386,.022)+.16*ring(1084,.009)+.10*ring(1760,.007)+.095*ring(164,.026)+.21*noise*Math.exp(-t/.002)
  if(tap>0)data[i]+=(.13*Math.sin(2*Math.PI*715*pitch*tap)+.07*noise)*Math.exp(-tap/.005)
 }
 return data
}
function clack(snapped){
 primeAudio()
 const ctx=audioContext
 if(!ctx)return
 const samples=impact(ctx.sampleRate,.96+Math.random()*.08+(snapped ? .09 : 0))
 const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate)
 buffer.copyToChannel(samples,0)
 const src=ctx.createBufferSource()
 src.buffer=buffer;src.connect(ctx.destination);src.start()
}
