import { $, clamp, preload, ready, measure, frame, photo, drawScene, label, reels } from './film.js'
import './profile.js'
import { layoutDescription, reveal, animate, compose, printEdition, reduced, savePrint, sleep } from './edition.js'

const slots=Array.from(document.querySelectorAll('.slot'))
const lenses=Array.from(document.querySelectorAll('[data-mag]'))
const camera=$('camera'),view=$('view'),shutter=$('shutter')
const prompts=[$('request').innerHTML,'How’s<br> <em>this?</em>','One <em>more.</em>']
const sound=new Audio('media/shutter.mp3')
const say=t=>{ $('announce').textContent=t }
let shots=[], subject=frame(), timer=0, step=0, reel=0
let pause=reduced.matches, muted=false, loaded=false, mode='loading'
let design,edition,selected,zooming=0,refreshing=0
const modalUp=()=>document.querySelector('dialog[open]')
const poses=$('poses')
for(const [index,description] of label.entries()){
  poses.add(new Option((index+1)+'. '+description,index))
}
function lock(locked){
  view.inert=locked
  poses.disabled=locked
  shutter.disabled=locked
}

function icon(button,id,title){
  button.querySelector('use').setAttribute('href','#'+id)
  button.setAttribute('aria-label',title)
  button.title=title
}
function scene(){
  if(!camera.hidden)drawScene(subject)
}
function project(n){
  subject.n=n
  scene()
}
function keepTime(){
  clearTimeout(timer)
  if(!loaded || mode!=='sitting' || pause || modalUp() || document.hidden || points.size || camera.querySelector('.modes[open]'))return
  const beats=reels[reel]
  timer=setTimeout(()=>{
    step=(step+1)%beats.length
    project(beats[step][0])
    keepTime()
  },beats[step][1])
}
camera.querySelector('.modes').addEventListener('toggle',keepTime)
function describePose(){
  poses.value=pause?String(subject.n):''
  const pose=pause?'Ezra '+label[subject.n]+'.':'Poses change automatically.'
  $('current-pose').textContent=pose
  $('backdrop').setAttribute('aria-label','Black-and-white portrait of Ezra Mechaber in a dark jacket and white shirt. '+pose)
}
function setPaused(value){
  pause=value
  icon($('motion'),value?'play':'pause',value?'Play poses':'Pause poses')
  $('stepper').hidden=!value
  describePose()
  keepTime()
}
function seek(dir){
  if(!loaded||mode!=='sitting')return
  const n=(subject.n+dir+label.length)%label.length
  if(!reels[reel].some(b=>b[0]===n))reel=reels.findIndex(arr=>arr.some(b=>b[0]===n))
  step=reels[reel].findIndex(b=>b[0]===n)
  project(n)
  setPaused(true)
  say('Ezra '+label[n]+'.')
}
poses.onchange=()=>{
  if(poses.value==='')setPaused(false)
  else seek(Number(poses.value)-subject.n)
}
$('motion').onclick=()=>{
  setPaused(!pause)
  say($('current-pose').textContent)
}
$('previous').onclick=()=>seek(-1)
$('next').onclick=()=>seek(1)
$('sound').onclick=()=>{
  muted=!muted
  if(muted)sound.pause()
  icon($('sound'),muted?'mute':'audible',muted?'Enable shutter sound':'Mute shutter')
}
document.addEventListener('visibilitychange',keepTime)
reduced.addEventListener('change',()=>{if(reduced.matches)setPaused(true)})
new ResizeObserver(()=>{
  if(!camera.hidden){measure();scene()}
}).observe(view)

function lensState(){
  const z=subject.z
  const pick=z<1.15?1:z<1.5?1.3:1.7
  view.dataset.crop=String(z>1)
  lenses.forEach(btn=>{
    const selected=+btn.dataset.mag===pick
    btn.setAttribute('aria-pressed',String(selected))
    btn.textContent=selected?Number(z.toFixed(1))+'×':btn.dataset.mag
  })
}
function zoom(value,x=.50,y=.39,smooth=false){
  if(mode!=='sitting')return
  cancelAnimationFrame(zooming)
  const z=clamp(value,1,1.9)
  const from=subject
  const goal=frame(subject.n,z,from.x+(x-.5)*(1/from.z-1/z),from.y+(y-.5)*(1/from.z-1/z))
  if(smooth&&!reduced.matches){
    const t0=performance.now()
    const run=now=>{
      const t=1-(1-clamp((now-t0)/285,0,1))**3
      subject=frame(subject.n,from.z+(z-from.z)*t,from.x+(goal.x-from.x)*t,from.y+(goal.y-from.y)*t)
      lensState();scene()
      if(t<1)zooming=requestAnimationFrame(run)
    }
    zooming=requestAnimationFrame(run)
  }else{subject=goal;lensState();scene()}
}
// Mouse or touch users can switch lenses, then press Space to shoot.
// Keep native button behavior and focus for keyboard users.
camera.addEventListener('click',event=>{
  if(event.detail>0 && event.target.closest('button')===document.activeElement)
    document.activeElement.blur()
})
for (const b of lenses)b.onclick=()=>zoom(+b.dataset.mag,.5,.38,true)
const points=new Map()
let drag,moved=false
function measurePinch(){
  const [a,b]=points.values()
  return {d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
}
view.onpointerdown=e=>{
  if(e.button!==0||points.size>=2||mode!=='sitting')return
  cancelAnimationFrame(zooming)
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  view.setPointerCapture(e.pointerId)
  keepTime()
  if(points.size===1){
    moved=false
    drag={x:e.clientX,y:e.clientY,s:{...subject}}
  }else{moved=true;drag={...measurePinch(),s:{...subject}}}
}
view.onpointermove=e=>{
  if(!points.has(e.pointerId)||mode!=='sitting')return
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const s=drag.s
  const b=view.getBoundingClientRect()
  if(points.size===2){
    const p=measurePinch()
    const z=clamp(p.d/drag.d*s.z,1,1.9)
    subject=frame(s.n,z,s.x+((drag.x-b.left)/b.width-.5)/s.z-((p.x-b.left)/b.width-.5)/z,s.y+((drag.y-b.top)/b.height-.5)/s.z-((p.y-b.top)/b.height-.5)/z)
  }else{
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)<7&&!moved)return
    moved=true
    if(s.z===1){
      const next=(s.n-Math.round(dx/Math.max(19,b.width/18))+36)%36
      if(next!==subject.n && next>=0 && ready(next)){
        reel=reels.findIndex(arr=>arr.some(beat=>beat[0]===next))
        step=reels[reel].findIndex(beat=>beat[0]===next)
        project(next)
        setPaused(true)
      }
    }else subject=frame(s.n,s.z,s.x-dx/b.width/s.z,s.y-dy/b.width/s.z)
  }
  lensState();scene()
}
function release(e){
  if(!points.delete(e.pointerId))return
  if(points.size)drag={...points.values().next().value,s:{...subject}}
  else keepTime()
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,release)
view.onwheel=e=>{
  if(!e.ctrlKey&&!e.metaKey)return
  e.preventDefault()
  const b=view.getBoundingClientRect()
  zoom(subject.z*Math.exp(-e.deltaY*.015),(e.clientX-b.x)/b.width,(e.clientY-b.y)/b.height)
}
view.onclick=e=>{if(!moved||e.detail===0)take()}
shutter.onclick=take

function refreshRoll(){
  slots.forEach((slot,i)=>{
    slot.querySelector('.picture')?.remove()
    const used=!!shots[i]
    slot.disabled=!used
    slot.setAttribute('aria-hidden',String(!used))
    slot.classList.toggle('filled',used)
    slot.setAttribute('aria-label',used?'Review photo '+(i+1)+', Ezra '+label[shots[i].n]:'Empty slot '+(i+1))
    if(used)slot.append(photo(shots[i]))
  })
  shutter.setAttribute('aria-label','Take photo '+Math.min(3,shots.length+1)+' of 3')
  $('request').innerHTML=prompts[Math.min(shots.length,2)]
}
function startBeat(idx){
  reel=Math.min(idx,2)
  step=0
  const beats=reels[reel]
  // Even with reduced motion, advance to a new pose when the shutter fires.
  while(step<beats.length-1&&beats[step][0]===shots.at(-1)?.n&&idx>0)step++
  const n=beats[step][0]
  subject=idx===0?frame(n):frame(n,subject.z,subject.x,subject.y)
  mode='sitting'
  lock(false);describePose();lensState();scene();keepTime()
}
function toRoll(s,i){
  const start=view.getBoundingClientRect()
  const finish=slots[i].getBoundingClientRect()
  const floating=photo(s)
  $('flights').append(floating)
  Object.assign(floating.style,{left:start.x+'px',top:start.y+'px',width:start.width+'px'})
  return animate(floating,[
    {transform:'translate(0,0) scale(1)',opacity:.98},
    {transform:'translate('+(finish.x-start.x)+'px,'+(finish.y-start.y)+'px) scale('+finish.width/start.width+')',opacity:1}
  ],{duration:545,easing:'cubic-bezier(.56,.02,.12,.99)'}).then(()=>floating.remove())
}
async function take(){
  if(camera.querySelector('.modes[open]')){
    camera.querySelector('.modes').open=false
    return
  }
  if(mode!=='sitting'||shots.length===3||modalUp()||!loaded||points.size>1)return
  const returnFocus=document.activeElement===shutter
  mode='exposing'
  cancelAnimationFrame(zooming);keepTime()
  const s={...subject}
  // Quantize once so a reloaded edition reproduces the exact captured crop.
  const recorded=frame(s.n,...[s.z,s.x,s.y].map(t=>Math.round(t*1000)/1000))
  shots.push(recorded)
  camera.inert=true
  shutter.classList.add('fired')
  if(!muted){
    sound.currentTime=0
    sound.play().catch(()=>{})
  }
  const flash=animate($('flash'),[{opacity:.83},{opacity:.22,offset:.27},{opacity:0}],{duration:260,easing:'ease-out'})
  say('Photo '+shots.length+' of 3. Ezra '+label[s.n]+'.')
  await sleep(130)
  if(shots.length<3){
    const landing=toRoll(recorded,shots.length-1)
    await sleep(196)
    const idx=shots.length
    const n=reels[idx].find(([n])=>n!==s.n)[0]
    project(n)
    await landing
    refreshRoll()
    animate(slots[idx-1],[{transform:'scale(1.13)'},{transform:'scale(1)'}],{duration:320,easing:'ease-out'})
    animate($('request'),[{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:340})
    camera.inert=false
    shutter.classList.remove('fired')
    startBeat(idx)
    if(returnFocus)shutter.focus({preventScroll:true})
    return
  }
  await flash
  await sleep(210)
  shutter.classList.remove('fired')
  design=compose(shots)
  await showSite(false,true)
}
function showDialog(dialog){
  if(mode==='exposing'||mode==='revealing')return
  dialog.showModal()
  dialog.scrollTop=0
  keepTime()
}
document.addEventListener('close',keepTime,true)
for(const d of document.querySelectorAll('dialog')){
  d.querySelectorAll('.exit').forEach(x=>x.onclick=()=>d.close())
  d.onclick=e=>{
    if(e.target!==d)return
    const r=d.getBoundingClientRect()
    if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)d.close()
  }
}
for(const b of document.querySelectorAll('.open-about'))b.onclick=()=>showDialog($('about'))
for(const [i,slot] of slots.entries())slot.onclick=()=>{
  selected=i
  $('review-title').textContent='Photo '+(i+1)
  $('selected').replaceChildren(photo(shots[i]))
  showDialog($('review'))
}
$('keep').onclick=()=>$('review').close()
$('remove-shot').onclick=()=>{
  shots.splice(selected,1)
  refreshRoll();$('review').close()
  startBeat(shots.length)
  say('Photo removed. '+(3-shots.length)+' remaining.')
  shutter.focus()
}
$('print').onclick=()=>{
  printEdition(shots,design)
  showDialog($('proof'))
}
$('signature').oninput=()=>printEdition(shots,design)
$('save').onclick=savePrint

// The URL is the edition. It contains only three frame indices, crop coordinates
// and layout. No names, browser data, image uploads, or remote state are needed.
function link(){
  const shot=s=>[s.n,Math.round(s.z*1000),Math.round(s.x*1000),Math.round(s.y*1000)].join('.')
  const frames=shots.map(shot).join('/')
  if(shots.length<3)return '#sitting/'+frames
  return '#prints/'+frames+'/'+design.side+'/'+design.lead
}
function decode(hash){
  const [prefix,...parts]=hash.split('/')
  let layout
  if(prefix==='#prints'&&parts.length===5){
    const [side,hero]=parts.splice(3)
    if(!['left','right','band'].includes(side)||!['0','1','2'].includes(hero))return
    layout={side,lead:Number(hero)}
  }else if(prefix!=='#sitting'||parts.length<1||parts.length>2)return
  const result=[]
  for(const item of parts){
    const values=item.split('.').map(Number)
    if(values.length!==4 || !values.every(Number.isInteger))return
    const [n,z,x,y]=values
    if(n<0||n>=36||z<1000||z>1900||x<0||x>1000||y<0||y>1000)return
    result.push(frame(n,z/1000,x/1000,y/1000))
  }
  return {shots:result,design:layout}
}

// Keep the roll when the picker takes a visitor to Profile. An explicit
// print URL always wins. The photographer’s name stays on this page.
const rollKey='photo:roll'
for(const profile of document.querySelectorAll('.modes a, .skip-profile')){
  profile.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    try{
      if(shots.length)sessionStorage.setItem(rollKey,link())
      else sessionStorage.removeItem(rollKey)
    }catch{} // Still allow ordinary navigation with storage disabled.
  })
}
function returnRoll(){
  try{
    const roll=sessionStorage.getItem(rollKey)
    sessionStorage.removeItem(rollKey)
    if(roll&&!location.hash&&document.referrer===new URL('../',location.href).href)return decode(roll)
  }catch{}
}
async function showSite(instant,push=false){
  mode='revealing'
  clearTimeout(timer)
  edition=reveal(shots,design,()=>{
    history.replaceState(null,'',link())
    say(layoutDescription(design))
  })
  await edition.start(!instant,instant)
  mode='page'
  if(push)history.pushState(null,'',link())
  say('Your three photographs are now Ezra’s website. '+layoutDescription(design))
}
function reset(roll=[]){
  document.querySelector('meta[name=theme-color]').content='#181816'
  $('site').hidden=true
  camera.hidden=false;camera.inert=false
  document.querySelectorAll('.modes').forEach(menu=>menu.open=false)
  shots=roll
  refreshRoll()
  measure();startBeat(shots.length)
  window.scrollTo(0,0)
}
function reshoot(){
  history.pushState(null,'',location.pathname+location.search)
  reset()
  shutter.focus({preventScroll:true})
}
$('restart').onclick=reshoot
$('replay').onclick=async()=>{
  $('proof').close()
  mode='revealing'
  subject={...shots[2]}
  refreshRoll()
  slots[2].querySelector('.picture')?.remove()
  slots[2].classList.remove('filled')
  $('site').hidden=true
  camera.hidden=false;camera.inert=true
  window.scrollTo(0,0)
  measure();scene();lensState()
  await sleep(600)
  await showSite(false)
}
function enter(saved){
  if(!loaded)return
  const target=decode(location.hash) || saved
  if(target?.design){
    shots=target.shots;design=target.design
    if(saved)history.replaceState(null,'',link())
    showSite(true)
  }else reset(target?.shots)
}
addEventListener('popstate',()=>{
  if(modalUp())modalUp().close()
  if(['exposing','revealing'].includes(mode)){
    clearInterval(refreshing)
    refreshing=setInterval(()=>{
      if(['sitting','page'].includes(mode)){clearInterval(refreshing);enter()}
    },120)
  }else enter()
})
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||modalUp()||mode!=='sitting'||e.target.closest('select,summary,a')||camera.querySelector('.modes[open]'))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    seek(e.key==='ArrowLeft'?-1:1)
  }else if(e.code==='Space'&&!e.target.closest('a,button')){
    e.preventDefault()
    if(!e.repeat)take()
  }else if(['1','2','3'].includes(e.key)){
    zoom([1,1.3,1.7][+e.key-1],.5,.38,true)
  }
})
setPaused(pause)
measure()
Promise.all([0,1,2,3].map(n=>preload(n).then(()=>{if(!n)scene()}))).then(()=>{
  loaded=true
  enter(returnRoll())
}).catch(err=>{
  console.error(err)
  $('problem').hidden=false
})
