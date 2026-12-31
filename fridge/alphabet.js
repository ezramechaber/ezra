// Centerlines of the molded letters, in a 64-unit cap height.
const alphabet={
 E:[46,'M37 8 H9 V56 H38 M10 31 H33'],
 Z:[50,'M8 8 H42 L8 56 H42'],
 R:[50,'M9 56 V8 H26 C47 8 47 34 26 34 H12 M25 34 L42 56'],
 A:[55,'M8 56 L26 9 Q27.5 5 29 9 L47 56 M16 41 H39'],
 M:[62,'M9 56 V9 L31 40 L53 9 V56'],
 C:[51,'M42 14 C31 2 8 8 8 32 S31 62 43 50'],
 H:[51,'M9 8 V56 M42 8 V56 M10 31 H41'],
 B:[49,'M9 31 H25 C44 31 44 8 25 8 H9 V56 H26 C47 56 47 31 25 31']
}
function mold(letter,color,stage=3){
 const [w,path]=alphabet[letter], canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=(w+8)*4;canvas.height=73*4
 ctx.scale(4,4);ctx.translate(2,1);ctx.lineCap=ctx.lineJoin='round'
 const shape=new Path2D(path)
 canvas.style.width=(w+8)/73+'em'
 if(stage<3){
  if(stage===2){
   ctx.save();ctx.translate(2,5);ctx.lineWidth=14
   ctx.strokeStyle='rgb('+color.map(c=>c*.5).join(',')+')'
   ctx.stroke(shape);ctx.restore()
  }
  ctx.lineWidth=stage===0?1:14
  ctx.strokeStyle=stage===0?'#26221e':'rgb('+color.join(',')+')'
  ctx.stroke(shape)
  return canvas
 }
 for(let y=5;y>=0;y-=.25){
 ctx.save();ctx.translate(y*.38,y);ctx.lineWidth=14
 ctx.strokeStyle='rgb('+color.map(c=>c*(.46+.24*(5-y)/5)).join(',')+')';ctx.stroke(shape);ctx.restore()
 }
 // Shade the rounded lip from concentric, slightly offset strokes.
 for(let i=0;i<=40;i++){
 let u=i/40
 ctx.save();ctx.translate(-u*1.4,-u*1.8);ctx.lineWidth=14-6*u
 ctx.strokeStyle='rgb('+color.map(c=>c*(.76+.24*Math.sin(u*1.571))).join(',')+')';ctx.stroke(shape);ctx.restore()
 }
 for(let i=0;i<14;i++){
 ctx.save();ctx.translate(-.55,-.95);ctx.lineWidth=12-i*.24
 ctx.strokeStyle='rgba(255,255,255,'+(.022*Math.sin(i*.224))+')';ctx.stroke(shape);ctx.restore()
 }
 ctx.globalCompositeOperation='source-atop'
 let grad=ctx.createLinearGradient(2,0,26,64)
 ;[[0,'#fff5'],[.23,'#fff0'],[.59,'#fff0'],[1,'#44100026']].forEach(([p,c])=>grad.addColorStop(p,c))
 ctx.fillStyle=grad;ctx.fillRect(-2,-1,w+8,73)
 return canvas
}
const colors=[[248,46,35],[17,99,224],[255,182,0],[0,161,96],[255,99,15]]
;[...'EZRAMECHABER'].forEach((letter,i)=>{
 let t=document.createElement('span');t.className='m letter';t.setAttribute('aria-label',letter)
 t.style.setProperty('--r',[-7,3,-4,6,-4,4,-6,2,-5,5,-3,6][i]+'deg')
 t.style.top=[0,-3,2,-1,0,3,-1,0,-2,3,0,-2][i]+'px'
 t.append(mold(letter,colors[[0,1,2,3,1,0,3,2,0,1,4,3][i]]))
 document.querySelectorAll('h1 div')[+(i>=4)].append(t)
})
