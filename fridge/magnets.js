// During a drag only the pointer controls position. Resolve the closest
// unoccupied slot once, against the actual positions at release.
function box(el){
 const r=el.getBoundingClientRect()
 return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}
}
function snapTarget(t,touch){
 const origin=box(t), bounds=board.getBoundingClientRect()
 const neighbors=pieces.filter(p=>p!==t).map(box)
 let best=null, radius=touch?16:12
 for(const n of neighbors){
  const dx=(origin.w+n.w)/2+4,dy=(origin.h+n.h)/2+5
  for(const [x,y] of [[n.x-dx,n.y],[n.x+dx,n.y],[n.x,n.y-dy],[n.x,n.y+dy]]){
   const distance=Math.hypot(origin.x-x,origin.y-y)
   if(distance>radius)continue
   if(x-origin.w/2<bounds.left+5||x+origin.w/2>bounds.right-5||
      y-origin.h/2<bounds.top+6||y+origin.h/2>bounds.bottom-6)continue
   if(neighbors.some(o=>o!==n&&Math.abs(o.x-x)<(origin.w+o.w)/2-3&&Math.abs(o.y-y)<(origin.h+o.h)/2-3))continue
   best={x:x-origin.x,y:y-origin.y}
   radius=distance
  }
 }
 return best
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
