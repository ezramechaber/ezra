// Real cells in four contact sheets. Coordinates are measured on the 412px
// image inside each cell. Keep the original available for the print.
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
export const $=id=>document.getElementById(id)
const strips=['sitting','laugh','camera','duck']
const sheets=[]
const grid=418,side=grid-6
export function canvas(w,h=w){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
export async function preload(i){
  const img=new Image()
  img.src=new URL('media/'+strips[i]+'.webp',import.meta.url)
  await img.decode()
  sheets[i]=img
}
export const ready=n=>!!sheets[Math.floor(n/9)]
function source(n) {
  return [sheets[Math.floor(n/9)],grid*(n%3)+3,grid*Math.floor((n%9)/3)+3]
}
export const label=[
  'smiling at the camera', 'with a soft smile', 'with a slight closed-mouth smile',
  'looking straight ahead, serious', 'mid-blink', 'looking down at his shirt',
  'adjusting his jacket', 'straightening his collar', 'looking up over his collar',
  'facing forward with a neutral expression', 'glancing to his right', 'raising one eyebrow',
  'puffing out his cheeks', 'suppressing a grin', 'laughing to his right',
  'laughing with his head tipped back', 'laughing', 'smiling broadly',
  'with a straight face', 'looking down in surprise', 'examining a camera',
  'holding a camera at his chest', 'aiming a camera at you', 'taking your photo with a flash',
  'winking over his camera', 'smiling down at the camera', 'grinning after putting the camera away',
  'looking down to his left', 'noticing a rubber duck', 'holding up a rubber duck',
  'staring at the duck', 'leaning toward the duck', 'kissing the rubber duck',
  'glancing at you over the duck', 'lowering the duck', 'staring straight at you, deadpan'
]
// Measure framing in the coordinate system of the original negative.
// x and y are the center of the chosen crop. z is the magnification.
export function frame(n=0,z=1,x=.5,y=.5){
  const gap=.5/z
  return {n,z,x:clamp(x,gap,1-gap),y:clamp(y,gap,1-gap)}
}
export function drawPhoto(c,s,x,y,w){
  const [img,l,t]=source(s.n)
  const size=side/s.z
  c.imageSmoothingQuality='high'
  c.drawImage(img,l+s.x*side-size/2,t+s.y*side-size/2,size,size,x,y,w,w)
}
export function photo(s,interactive=false) {
  const el=document.createElement(interactive?'button':'div')
  const img=canvas(640)
  el.className='picture'
  if(interactive)img.setAttribute('aria-hidden','true')
  img.setAttribute('role','img')
  img.setAttribute('aria-label','Ezra Mechaber '+label[s.n])
  drawPhoto(img.getContext('2d'),s,0,0,img.width)
  el.append(img)
  return el
}

// Sample the empty studio paper around the sitter to continue the neutral
// background beyond the photographed square on landscape displays.
const rooms=new Map()
function room(n){
  if(rooms.has(n))return rooms.get(n)
  const card=canvas(side)
  const ctx=card.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(...source(n),side,side,0,0,side,side)
  const pixels=ctx.getImageData(0,0,side,side)
  const a=pixels.data
  let s=0, count=0
  for(let y=0;y<side*.48;y+=3){
    for(const x of [4,8,12,side-4,side-10]){
      const v=a[4*(y*side+x)]
      if(v>145){s+=v;count++}
    }
  }
  const bg=count?s/count:204
  const softness=32
  for(let y=0;y<side;y++){
    for(let x=0;x<side;x++){
      const i=(y*side+x)*4
      const edge=Math.min(x,side-1-x)
      if(edge>=softness && y>=14)continue
      // Feather just the unexposed margins. Leave the dark hair and jacket opaque.
      const fill=clamp((bg-a[i]-9)/50,0,1)
      const alpha=Math.min(1,edge/softness,y/14)
      a[i+3]=255*(fill+(1-fill)*alpha)
    }
  }
  ctx.putImageData(pixels,0,0)
  const value={card,bg,pixels}
  rooms.set(n,value)
  if(rooms.size>8)rooms.delete(rooms.keys().next().value)
  return value
}

let surface,box
export function measure(){
  surface=$('camera').getBoundingClientRect()
  box=$('view').getBoundingClientRect()
}
export function drawScene(s){
  if(!ready(s.n))return
  if(!surface||!box?.width)measure()
  const {width:w,height:h}=surface
  if(!w||!h)return
  const ratio=Math.min(devicePixelRatio,1.5,2100/Math.max(w,h))
  const target=$('backdrop')
  if(target.width!==Math.round(w*ratio)||target.height!==Math.round(h*ratio)){
    target.width=Math.round(w*ratio);target.height=Math.round(h*ratio)
  }
  const c=target.getContext('2d',{alpha:false})
  c.setTransform(ratio,0,0,ratio,0,0)
  const {card,bg,pixels}=room(s.n)
  const scale=box.width*s.z
  const x=box.x+box.width/2-scale*s.x
  const y=box.y+box.width/2-scale*s.y
  const b=Math.round(bg)
  c.fillStyle='rgb('+b+','+b+','+b+')'
  c.fillRect(0,0,w,h)
  const endsInside=y+scale<h-1
  if(endsInside){
    const fade=c.createLinearGradient(0,y+scale*.70,0,y+scale+Math.min(h*.08,80))
    fade.addColorStop(0,'#12121200');fade.addColorStop(1,'#121212')
    c.fillStyle=fade;c.fillRect(0,0,w,h)
  }
  // Only the very edges of a few jacket sleeves cross the source boundary.
  for(const sign of [-1,1]){
    const edge=sign<0?x:x+scale
    if(edge<0||edge>w)continue
    const column=sign<0?0:side-1
    let row=Math.round(side*.66)
    while(row<side && pixels.data[(row*side+column)*4]>105)row++
    if(row>side-3)continue
    const length=scale*(1-row/side)
    const top=y+scale-length
    const tint=pixels.data[((side-4)*side+column)*4]
    const ink=Math.min(tint,40)
    c.fillStyle='rgb('+ink+','+ink+','+ink+')'
    c.beginPath()
    c.moveTo(edge-sign,top)
    c.bezierCurveTo(edge+sign*length*.17,top+length*.15,edge+sign*length*.22,top+length*.51,edge+sign*length*.36,top+length)
    c.lineTo(edge-sign,top+length);c.fill()
  }
  c.imageSmoothingQuality='high'
  c.drawImage(card,x,y,scale,scale)
  if(endsInside){
    const fade=c.createLinearGradient(0,y+scale*.71,0,y+scale)
    fade.addColorStop(0,'#12121200');fade.addColorStop(.7,'#12121250');fade.addColorStop(1,'#121212')
    c.fillStyle=fade;c.fillRect(0,0,w,h)
  }
}

// A different part of the sitting follows each shutter release. The breaks
// let a visitor who takes the three photos quickly catch three different poses.
export const reels=[
 [[0,1800],[1,360],[2,390],[3,820],[4,135],[3,420],[5,240],[6,260],[7,500],[8,1450],[7,250],[6,170],[3,520],[1,170],[0,790],[2,310],[9,720],[10,1040],[11,390],[12,710],[13,340],[14,810],[15,540],[16,410],[17,1420],[1,250]],
 [[9,830],[10,870],[11,490],[12,530],[13,380],[14,1190],[15,460],[16,560],[17,910],[2,360],[3,520],[27,350],[28,295],[29,720],[30,1050],[31,510],[32,910],[33,1180],[34,330],[35,850],[4,165],[3,540],[2,410],[0,1010]],
 [[21,880],[22,1210],[23,115],[22,270],[24,810],[25,370],[26,1150],[18,630],[19,670],[20,880],[21,450],[22,950],[23,120],[22,190],[24,930],[26,990],[0,1120],[2,310],[9,630],[12,520],[14,1120],[15,460],[16,670],[17,950],[1,410],[3,760],[4,155],[3,250],[5,440],[6,290],[7,590],[8,1160],[3,440],[27,520],[28,320],[29,880],[30,660],[31,590],[32,710],[33,1070],[34,390],[35,1100],[18,610],[19,270],[20,690]]
]
