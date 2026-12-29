import {$,photo,label,drawPhoto} from './film.js'

export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export const sleep=ms=>new Promise(resolve=>setTimeout(resolve,reduced.matches?0:ms))
export function animate(el,frames,options){
  if(reduced.matches)return Promise.resolve()
  return el.animate(frames,{fill:'backwards',...options}).finished.catch(()=>{})
}
const facesRight=new Set([27,28,29,30,31,32,33])
const facesLeft=new Set([9,10,11,12,13,14,25])
function focalX(n){
  if(n>=28&&n<=33)return .39
  if(n===22||n===23)return .53
  return n===14 ? .49 : .51
}
function rhythm(n){
  if(n>=18&&n<=26)return 'camera'
  if(n>=27)return 'prop'
  if(n>=9)return 'laugh'
  return 'sitting'
}
// A gaze is stronger than a slight change in framing. For a frontal pose,
// negative space and any glances from the supporting portraits break the tie.
function direction(s){
  if(facesRight.has(s.n))return 1
  if(facesLeft.has(s.n))return -1
  const point=(focalX(s.n)-s.x)*s.z+.5
  return point<.40 ? 1 : point>.60 ? -1 : 0
}
function inward(shots,lead){
  const glances=shots.map(direction)
  const d=glances[lead] || -glances.reduce((sum,v)=>sum+v,0)
  return d>0?'left':'right'
}
export function compose(shots){
  const groups=shots.map(s=>rhythm(s.n))
  const distance=Math.max(...shots.map(s=>s.z))-Math.min(...shots.map(s=>s.z))
  // A sequence gets equal weight. In a mixed sitting the third photograph
  // leads, unless the photographer singled out one close-up.
  const close=shots.map(s=>s.z>=1.48)
  const hero=close.filter(Boolean).length===1 ? close.indexOf(true) : 2
  const synchronized=shots.every(s=>direction(s)===direction(shots[0]))
  const sequence=new Set(groups).size===1 || (synchronized && groups.every(group=>group!=='camera'))
  const side=sequence && distance<.34?'band':inward(shots,hero)
  return {side,lead:hero}
}
const $layout=$('layout')
const by=()=> $('signature').value.trim()||'you'
export function layoutDescription(design){
  return design.side==='band'?'Three equal portraits in a row.':'Photo '+(design.lead+1)+' is featured on the '+design.side+'.'
}
function setRows(shots,design,prints){
  $layout.dataset.side=design.side
  const band=design.side==='band'
  const main=$layout.querySelector('.lead')
  const small=$layout.querySelector('.pair')
  const seq=$layout.querySelector('.strip')
  for(const container of [main,small,seq])container.replaceChildren()
  prints.forEach((el,i)=>{
    const big=!band&&design.lead===i
    const destination=band?seq:big?main:small
    destination.append(el)
    const alt='Photo '+(i+1)+', Ezra '+label[shots[i].n]+'. '
    el.setAttribute('aria-label',alt+(big?'View as a triptych':'Feature this portrait'))
    el.dataset.action=big?'Show triptych':'Feature'
  })
}
const ease='cubic-bezier(.22,.74,.16,1)'
const move='cubic-bezier(.63,.005,.18,1)'
const rect=el=>el.getBoundingClientRect()
const offset=(a,b)=>'translate3d('+(a.x-b.x)+'px,'+(a.y-b.y)+'px,0) scale('+(a.width/b.width)+')'
function fly(el,origin,duration,delay,entry){
  const dest=rect(el)
  return animate(el,[
    {transform:offset(origin,dest),transformOrigin:'0 0',borderRadius:entry?'3px':'0px'},
    {transform:'translate3d(0,0,0) scale(1)',transformOrigin:'0 0',borderRadius:'0px'}
  ],{duration,delay,easing:move})
}
const site=$('site')
const camera=$('camera')
export function reveal(shots,design,onChange){
  const prints=shots.map(s=>photo(s,true))
  let moving=false
  function change(next,focus){
    if(moving)return
    moving=true
    const start=prints.map(rect)
    const words=[$('name'),site.querySelector('.bio')]
    const old=words.map(rect)
    Object.assign(design,next)
    setRows(shots,design,prints)
    const shifts=prints.map((el,i)=>fly(el,start[i],790,0,false))
    words.forEach((el,i)=>{
      const d=rect(el)
      const newLine=Math.abs(d.height-old[i].height)>d.height*.5
      const start={transform:'translate('+(old[i].x-d.x)+'px,'+(old[i].y-d.y)+'px)',opacity:1}
      shifts.push(animate(el,newLine?[{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}]:[start,{transform:'none',opacity:1}],{duration:newLine?450:790,delay:newLine?275:0,easing:newLine?ease:move}))
    })
    if(focus)focus.focus({preventScroll:true})
    onChange()
    Promise.all(shifts).then(()=>moving=false)
  }
  for(const [i,el] of prints.entries()){
    el.onclick=()=>change({lead:i,side:design.lead===i&&design.side!=='band'?'band':inward(shots,i)},el)
  }
  $('compose').onclick=()=>change({side:({right:'band',band:'left',left:'right'})[design.side]})
  setRows(shots,design,prints)
  let transitioning=false
  async function start(fromCamera=true,instant=false){
    if(transitioning)return
    transitioning=true
    window.scrollTo(0,0)
    const origins=Array.from(document.querySelectorAll('.slot'),rect)
    origins[2]=rect($('view'))
    site.hidden=false
    site.inert=true
    camera.inert=true
    document.body.classList.add('busy')
    document.querySelector('meta[name=theme-color]').content='#ffffff'
    if(!instant && !reduced.matches){
      // Hold the exact negative when the finder disappears. The prints stay
      // visible throughout, until they're sitting on the finished page.
      const parts=[...site.querySelectorAll('.mast,.end,.bio,#name span')]
      const jobs=parts.map((el,i)=>{
        const isTitle=el.parentElement===$('name')
        const d=isTitle?760+i*95:el.classList.contains('bio')?1190:1380
        return animate(el,[{transform:'translateY('+(isTitle?'.19em':'13px')+')',opacity:0,clipPath:'inset(0 0 65% 0)'},{transform:'translateY(0)',opacity:1,clipPath:'inset(-20% -12% -30% -8%)'}],{duration:800,easing:ease,delay:d})
      })
      const position=getComputedStyle($layout).position
      $layout.style.position='relative'
      $layout.style.zIndex=3
      for(const [i,el] of prints.entries()){
        el.style.zIndex=i===2?2:1
        if(i===2)jobs.push(animate(el,[{opacity:0},{opacity:1}],{duration:210}))
        jobs.push(fly(el,origins[i],i===2?1150:1030,[260,385,135][i],true))
      }
      jobs.push(animate(camera,[{opacity:1},{opacity:0}],{duration:565,easing:'ease-out'}).then(()=>camera.hidden=true))
      await Promise.all(jobs)
      $layout.style.position=position
      $layout.style.zIndex=''
      prints.forEach(el=>el.style.zIndex='')
    }
    camera.hidden=true
    site.inert=false
    document.body.classList.remove('busy')
    transitioning=false
    if(fromCamera)$('name').focus({preventScroll:true})
  }
  return {start}
}

// Signed high-resolution keepsake. Coordinates mirror the chosen page layout.
export function printEdition(shots,design){
  const sheet=$('proof-image')
  const descriptions=shots.map((s,i)=>'Photo '+(i+1)+', Ezra '+label[s.n]+'.')
  sheet.setAttribute('aria-label',['Ezra Mechaber.',layoutDescription(design),...descriptions,'Photographs by '+by()+'.'].join(' '))
  const ctx=sheet.getContext('2d',{alpha:false})
  const w=sheet.width,h=sheet.height
  const band=design.side==='band'
  const main=design.side==='left'?90:1150
  const col=design.side==='left'?1370:90
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#191919'
  ctx.save()
  const size=band?343:215
  ctx.font='600 '+size+'px Anybody, Helvetica, sans-serif'
  ctx.letterSpacing=(-.032*size)+'px'
  if(band){
    ctx.fillText('Ezra Mechaber',80,380,2220)
    shots.forEach((s,i)=>drawPhoto(ctx,s,90+i*750,505,720))
  }else{
    const rest=shots.filter((s,i)=>i!==design.lead)
    drawPhoto(ctx,shots[design.lead],main,80,1160)
    ctx.fillText('Ezra',col-7,225)
    ctx.fillText('Mechaber',col-7,425,915)
    rest.forEach((s,i)=>drawPhoto(ctx,s,col+i*460,806,434))
  }
  ctx.restore()
  ctx.fillStyle='#bbbbbb';ctx.fillRect(90,1302,2220,2)
  ctx.fillStyle='#191919';ctx.font='600 50px Anybody, Helvetica, sans-serif'
  ctx.fillText('Photographs by',90,1400)
  const pos=ctx.measureText('Photographs by ').width+93
  ctx.font='italic 600 50px Anybody, Helvetica, sans-serif'
  ctx.fillText(by(),pos,1400,1650-pos)
  ctx.font='30px monospace';ctx.textAlign='right'
  ctx.fillText('EZRA MECHABER   /   BROOKLYN, NY',2310,1395)
  ctx.textAlign='left'
}
export function savePrint(){
  $('proof-image').toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='Ezra-Mechaber-Take-my-photo.jpg'
    document.body.appendChild(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  },'image/jpeg',.96)
}
