const $=s=>document.querySelector(s)
const en=document.documentElement.lang==='en'
const t=(ja,eng)=>en?eng:ja
const chat=$('[data-llm-main]'), input=$('#query'), more=$('#moreTools'), panel=$('#tools'), tabs=$('.tabs')
const home=en?'/en/':'/'
const faqPath=home+'faq/'
const link=$('.ask-link')
if(chat&&location.hash==='#faq')location.replace(faqPath+location.search+'#faq')
const node=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[?。!]/g,'').trim()
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('#theme').setAttribute('aria-checked',String(dark))
}
try{theme((localStorage.getItem('theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark')}catch{}
$('#theme').onclick=()=>{const dark=!document.documentElement.classList.contains('dark');theme(dark);try{localStorage.setItem('theme',dark?'dark':'light')}catch{}}
$('#up').onclick=()=>scrollTo(0,0)
const menu=$('#menu')
const find=()=>{
 if(!input){location.assign($('#find').href);return}
 $('#faq').scrollIntoView()
 input.focus({preventScroll:true})
}
if(input)$('#find').onclick=e=>{e.preventDefault();find()}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();find()}
})
const closeMenu=()=>menu.setAttribute('aria-expanded','false')
menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus()}})
$('#down').onclick=()=>scrollTo(0,document.documentElement.scrollHeight)
function expand(open){
 panel.hidden=!open
 more.setAttribute('aria-expanded',String(open))
}
async function setup(){
 more.onclick=()=>expand(panel.hidden)
 panel.onkeydown=e=>{if(e.key==='Escape'){expand(false);more.focus()}}
 const response=await fetch(home+'faq.json')
 if(!response.ok)throw Error('faq')
 const {labels,rows,datasets}=await response.json()
 const dataset=$('#dataset select')
 for(const [id,name] of Object.entries(datasets).sort((a,b)=>a[1].localeCompare(b[1],en?'en':'ja')))dataset.add(new Option(name,id))
 dataset.onchange=()=>{
  const u=new URL(location.href)
  if(dataset.value)u.searchParams.set('dataset',dataset.value)
  else u.searchParams.delete('dataset')
  history.replaceState(null,'',u);$('#locale').search=u.search
  input.value='';filter()
 }
 const keys=Object.keys(labels),primary=keys.slice(0,6)
 const short={all:t('全体','All'),ai:'AI',micromagnetics:'LLG','domain-wall':t('磁壁幅','Wall'),demag:t('反磁場','Demag'),'skin-depth':t('表皮深さ','Skin')}
 const compact=matchMedia('(max-width:767px)')
 const toggleLabel=()=>{more.firstChild.textContent=compact.matches?t('一覧 ','Tools '):t('ツール一覧 ','All tools ')}
 more.setAttribute('aria-label',t('ツール一覧','All tools'))
 toggleLabel();compact.addEventListener('change',toggleLabel)
 const initial=new URLSearchParams(location.search).get('topic')
 let topic=keys.includes(initial)?initial:'all',shown=0,matched=[]
 const titles={micromagnetics:t('マイクロ磁気（LLG）','Micromagnetics (LLG)'),'domain-wall':t('磁壁幅・交換長','Domain wall'),demag:t('反磁場係数','Demagnetization'),'skin-depth':t('表皮深さ','Skin depth')}
 for(const r of rows)for(const a of r.answers)a.terms=norm([r.q,...a.aliases,a.text,labels[a.tool],a.tool].join(' '))
 labels.ai='AI'
 function append(){
  const part=matched.slice(shown,shown+25)
  for(const {q,answers} of part){
   const item=node('details',''),summary=node('summary','')
   summary.append(node('span',q))
   if(topic==='all'){
     const ids=[...new Set(answers.map(a=>a.tool))]
     summary.append(node('small',ids.length===1?labels[ids[0]]:ids.length+t('ツール',' tools')))
   }
   if(topic==='ai'&&answers[0].dataset)summary.append(node('small',datasets[answers[0].dataset]))
   item.append(summary)
   item.addEventListener('toggle',()=>{
    if(!item.open||item.children.length>1)return
    for(const a of answers){
     const section=node('article','')
     const title=node('b',datasets[a.dataset]||labels[a.tool])
     const link=node('a',t('出典を開く','Open source')+' ↗')
     link.href=a.href;link.target='_blank';link.rel='noopener'
     section.append(title,node('p',a.text))
     if(topic==='all'&&a.tool!=='all'){
      const btn=node('button',t('この対象で絞る','Filter by topic'))
      btn.onclick=()=>select(a.tool,true)
      section.append(btn)
     }
     if(a.href!=='https://llm.bussei.jp/'+(en?'en/':''))section.append(link)
     item.append(section)
    }
   })
   $('#rows').append(item)
  }
  shown+=part.length
  $('#more').hidden=shown>=matched.length
 }
 function filter(){
  const query=norm(input.value).split(/\s+/).filter(Boolean)
  matched=[]
  for(const r of rows){
   const answers=r.answers.filter(a=>(topic==='all'||a.tool===topic)&&(!dataset.value||a.dataset===dataset.value)&&query.every(s=>a.terms.includes(s)))
   if(answers.length)matched.push({q:r.q,answers})
  }
  $('#subject').textContent=labels[topic]
  $('output').textContent=matched.length.toLocaleString()+t(' 件',' questions')
  $('#rows').replaceChildren()
  if(!matched.length)$('#rows').append(node('p',t('一致する質問がありません。キーワードを短くするか、対象を変更してください。','No matches. Try a shorter search or another topic.')))
  shown=0;append()
 }
 function select(id,focus=false){
  if(!keys.includes(id))return
  topic=id
  const link=new URL(location.href)
  $('#dataset').hidden=id!=='ai'
  if(id!=='ai'||!Object.hasOwn(datasets,link.searchParams.get('dataset')))link.searchParams.delete('dataset')
  dataset.value=link.searchParams.get('dataset')||''
  if(topic==='all')link.searchParams.delete('topic')
  else link.searchParams.set('topic',id)
  history.replaceState(null,'',link)
  $('#locale').search=link.search
  $('.ask-link').search=topic==='all'?'':'?topic='+encodeURIComponent(id)
  tabs.replaceChildren()
  for(const key of primary.includes(id)?primary:[...primary,id]){
   const title=key==='ai'?'AI':titles[key]||labels[key]
   const tab=node('button','','')
   tab.append(node('span',title,'full'),node('span',short[key]||title,'short'))
   tab.setAttribute('aria-label',labels[key]);tab.title=labels[key]
   if(!primary.includes(key))tab.classList.add('extra')
   tab.id='tab-'+key;tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(key===id));tab.setAttribute('aria-controls','questions')
   tab.tabIndex=key===id?0:-1
   tab.onclick=()=>{if(key!==topic)select(key,true)}
   tabs.append(tab)
  }
  more.classList.toggle('on',!primary.includes(id))
  $('#questions').setAttribute('aria-labelledby','tab-'+id)
  for(const btn of panel.children)btn.setAttribute('aria-pressed',String(btn.dataset.id===id))
  expand(false)
  input.value='';filter()
  if(focus){
   const selected=$('#tab-'+topic)
   selected.focus({preventScroll:true});selected.scrollIntoView({block:'nearest',inline:'nearest'})
   $('#faq').scrollIntoView()
  }
 }
 tabs.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const ids=[...tabs.children].filter(b=>b.offsetWidth).map(b=>b.id.slice(4))
  const i=e.key==='Home'?0:e.key==='End'?ids.length-1:(ids.indexOf(topic)+(e.key==='ArrowLeft'?-1:1)+ids.length)%ids.length
  select(ids[i],true)
 }
 for(const id of keys.slice(2)){
  const btn=node('button',labels[id]);btn.dataset.id=id;btn.onclick=()=>select(id,true);panel.append(btn)
 }
 input.oninput=filter
 $('#more').onclick=append
 select(topic)
 if(location.hash==='#query')find()
}
async function openChat(){
 const module=await import(en?'/llm/assistant/en-widget.js':'/llm/assistant/widget.js')
 module.mount()
 const scope=chat.querySelector('#bussei-chat').shadowRoot.querySelector('#scope')
 function sync(){
  const search=scope.value?'?topic='+encodeURIComponent(scope.value):''
  link.search=$('#find').search=$('#locale').search=search
  history.replaceState(null,'',home+search+location.hash)
 }
 scope.addEventListener('change',sync)
 sync()
 if(location.hash==='#ask')$('#ask').scrollIntoView()
}
if(input)setup().catch(error=>{
 console.error(error)
 $('#rows').textContent=t('質問集を読み込めませんでした。再読み込みしてください。','Question list unavailable. Please reload.')
})
else if(location.hash!=='#faq')openChat().catch(error=>{
 console.error(error)
 chat.textContent=t('質問欄を開けません。再読み込みしてください。','Chat unavailable. Please reload.')
})
