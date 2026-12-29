const asset = path => new URL(path, import.meta.url).href
const photoPage = !!document.getElementById('camera')
const dialog = document.createElement('dialog')
dialog.id = 'making'
dialog.setAttribute('aria-labelledby', 'making-title')
const credit = 'Made with AI'
const story = photoPage ? 'Take my photo' : 'Profile'
const graphic = d => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const closeIcon = graphic('M5 5l14 14M5 19 19 5')
const nextIcon = graphic('M4 12h16M13 5l7 7-7 7')
const prevIcon = graphic('M20 12H4m7-7-7 7 7 7')
const playIcon = graphic('M6 4l13 8-13 8Z')
const pauseIcon = graphic('M8 5v14m8-14v14')
const original = asset('assets/ezra.png')
const halftone = asset('assets/ezra-halftone.png')
const photoStory = `
  <h2 id="making-title" tabindex="-1" autofocus>One portrait,<br> 36 poses.</h2>
  <div class="making-copy">
    <p>I gave GPT Image one headshot and asked for nine poses. I used that first contact sheet as a reference for three more sheets.</p>
    <p>I built the camera with GPT‑6.3 Astra in Codex. It plays the stills like a flipbook, then lays out the page around the three you catch.</p>
  </div>
  <div class="studies">
    <div class="study-label">
      <span>Contact sheets</span>
      <button id="play-studies">${playIcon} Play</button>
    </div>
    <div id="frames" role="group" aria-label="36 poses. Use the arrow keys to browse."></div>
    <button id="read-prompt" aria-expanded="false" aria-controls="prompt"><span>Read the prompt</span> ${nextIcon}</button>
  </div>`
const profileStory = `
  <h2 id="making-title" tabindex="-1" autofocus>The dots in<br> my headshot.</h2>
  <div class="making-copy">
    <p>That little picture next to my name is a halftone. Look closely. Where the dots crowd together, you see the shadows in my jacket. Where they thin out, you see my shirt.</p>
    <p>I used Codex to build the Versions menu. The photo shoot pulls my résumé and links from this page, so I only edit them once.</p>
  </div>
  <div class="profile-study">
    <button id="magnify">Look closer ${nextIcon}</button>
    <a href="${asset('photo/?how')}">How I made Take my photo ${nextIcon}</a>
  </div>`

dialog.innerHTML = `
  <div class="making-bar">
    <div><span class="red-dot"></span>${credit} <span class="slash">/</span> <span class="which">${story}</span></div>
    <button id="close-making" aria-label="Close how it works">${closeIcon}</button>
  </div>
  <div class="making-body">
    <figure class="viewer">
      <div class="still">
        <img id="sample" src="${photoPage?original:halftone}" alt="${photoPage?'Original':'Halftone'} headshot of Ezra Mechaber in a dark jacket">
        <img id="reference" hidden src="${original}" alt="The original black-and-white portrait of Ezra, smiling in a dark suit jacket and an open white shirt">
      </div>
      <figcaption>
        <button id="compare" aria-pressed="false"><img src="${original}" alt="">Original</button>
        ${photoPage?`<div class="frame-nav"><button id="prev-study" aria-label="Previous pose">${prevIcon}</button>
          <span id="frame-number"></span><button id="next-study" aria-label="Next pose">${nextIcon}</button></div>`:''}
      </figcaption>
    </figure>
    ${photoPage?photoStory:profileStory}
    <div id="prompt" hidden>
      <div class="prompt-bar"><button id="go-back">${prevIcon} Contact sheets</button><button id="copy-prompt">Copy prompt</button></div>
      <h3 id="prompt-title" tabindex="-1"></h3>
      <div class="prompt-scroll"><div id="prompt-text" role="region" aria-labelledby="prompt-title" tabindex="0"></div></div>
    </div>
    <span class="making-status" role="status"></span>
  </div>`
document.body.append(dialog)
const find = selector => dialog.querySelector(selector)
const announce = message => { find('.making-status').textContent = message }
const compare = find('#compare')
let timer
let originalShown = false
function showOriginal(value) {
  originalShown = value
  compare.setAttribute('aria-pressed', String(value))
  find('#reference').hidden = !value
  find('#sample').hidden = value
  compare.setAttribute('title', value ? 'Return to the study' : 'Compare with the original headshot')
  if (photoPage) find('#frame-number').textContent = value ? 'Source' : count(index)
}
compare.onclick = () => {
  stop()
  showOriginal(!originalShown)
  announce(originalShown ? 'Original headshot.' : find('#sample').alt)
}
if (!photoPage) {
  find('#magnify').onclick = () => {
    showOriginal(false)
    const close = find('.still').classList.toggle('enlarged')
    find('#magnify').innerHTML = close ? 'Zoom out '+prevIcon : 'Look closer '+nextIcon
    find('#sample').alt = close ? 'A close-up of the dot pattern around Ezra’s eye and cheek.' : 'Halftone headshot of Ezra Mechaber in a dark jacket.'
    announce(find('#sample').alt)
  }
}

let film, prompts, frames, index = 22
const pad = n => String(n).padStart(2, '0')
const count = n => pad(n+1)+' / 36'
const sheets = ['The sitting', 'The laugh', 'The camera', 'The duck']
function stop() {
  clearTimeout(timer)
  timer = null
  if (photoPage && find('#play-studies')) find('#play-studies').innerHTML = playIcon+' Play'
}
function select(n, speak=true) {
  if (!frames) return
  frames[index].tabIndex = -1
  frames[index].setAttribute('aria-pressed','false')
  index = (n+36)%36
  frames[index].tabIndex = 0
  frames[index].setAttribute('aria-pressed','true')
  showOriginal(false)
  const image = find('#sample')
  const description = 'Pose '+(index+1)+', Ezra '+film.label[index]+'.'
  image.alt = description
  image.setAttribute('aria-label', description)
  film.drawPhoto(image.getContext('2d'),film.frame(index),0,0,image.width)
  const row = Math.floor(index/9)
  find('#read-prompt span').textContent = 'Read the '+['portrait','laughter','camera','duck'][row]+' prompt'
  find('#prompt-title').textContent = sheets[row]
  find('#prompt-text').textContent = prompts[row].replace(/ (Make an ULTRA|In each cell|All nine photos|Each panel is|IMAGE 1|Image 1|Top row:|TOP ROW|TOP row:|Second row:|MIDDLE ROW|MIDDLE row:|Last row:|BOTTOM ROW|BOTTOM row:)/g,'\n\n$1')
  find('#prompt-text').scrollTop = 0
  if (speak) announce(description)
}
function move(delta) {
  stop()
  select(index+delta)
}
function promptView(open) {
  stop()
  find('#prompt').hidden = !open
  find('#read-prompt').setAttribute('aria-expanded',String(open))
  dialog.classList.toggle('reading',open)
  dialog.scrollTop = 0
  dialog.setAttribute('aria-labelledby',open?'prompt-title':'making-title')
  if (open) find('#prompt-title').focus({preventScroll:true})
  else if (dialog.open) find('#read-prompt').focus()
}
async function buildStudies() {
  film = await import('./photo/film.js')
  const result = await fetch(asset('prompts.json'))
  prompts = await result.json()
  await Promise.all([0,1,2,3].map(i=>film.ready(i*9) || film.preload(i)))
  const large = film.canvas(640)
  large.id='sample'
  large.setAttribute('role','img')
  find('#sample').replaceWith(large)
  frames = film.label.map((description,n)=>{
    const button = document.createElement('button')
    button.type='button'
    button.setAttribute('aria-label','Pose '+(n+1)+', Ezra '+description)
    button.setAttribute('aria-pressed','false')
    button.tabIndex=-1
    const tiny = film.canvas(112)
    tiny.setAttribute('aria-hidden','true')
    film.drawPhoto(tiny.getContext('2d'),film.frame(n),0,0,tiny.width)
    button.append(tiny)
    button.onclick=()=>move(n-index)
    find('#frames').append(button)
    return button
  })
  find('#frames').onkeydown = e => {
    const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9,Home:-index,End:35-index}[e.key]
    if (delta===undefined) return
    e.preventDefault()
    move(delta)
    frames[index].focus({preventScroll:true})
  }
  find('#next-study').onclick=()=>move(1)
  find('#prev-study').onclick=()=>move(-1)
  find('#read-prompt').onclick=()=>promptView(true)
  find('#go-back').onclick=()=>promptView(false)
  find('#copy-prompt').onclick=async event=>{
    const button = event.currentTarget
    try {
      await navigator.clipboard.writeText(prompts[Math.floor(index/9)])
      button.textContent='Copied'
      setTimeout(()=>button.textContent='Copy prompt',1500)
    } catch {
      window.getSelection().selectAllChildren(find('#prompt-text'))
      button.textContent='Text selected'
    }
  }
  find('#play-studies').onclick = () => {
    if (timer) return stop()
    find('#play-studies').innerHTML=pauseIcon+' Pause'
    const play = () => {
      select(index+1,false)
      timer=setTimeout(play,480)
    }
    play()
  }
  select(index,false)
}
let loader
function openMaking(trigger) {
  const menu = trigger?.closest('details')
  if (menu) {
    menu.open=false
    menu.querySelector('summary').focus({preventScroll:true})
  }
  dialog.showModal()
  dialog.scrollTop=0
  if (photoPage && !loader) {
    loader=buildStudies().catch(()=>{
      find('.studies').textContent='The contact sheets didn’t load. Refresh the page to try again.'
    })
  }
}
for(const menu of document.querySelectorAll('.modes nav')){
  const button=document.createElement('button')
  button.className='open-making'
  button.innerHTML='Made with AI <span>How it works '+nextIcon+'</span>'
  menu.append(button)
}
for(const button of document.querySelectorAll('.open-making')){
  button.hidden=false
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>openMaking(button)
}
find('#close-making').onclick=()=>dialog.close()
dialog.onclose=()=>{
  stop()
  if (dialog.classList.contains('reading')) promptView(false)
  const url = new URL(location.href)
  if (url.searchParams.has('how')) {
    url.searchParams.delete('how')
    history.replaceState(history.state,'',url)
  }
}
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}
if(new URLSearchParams(location.search).has('how'))openMaking()
