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
function jump(down){
 scrollTo({top:down?document.documentElement.scrollHeight:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
$('#up').onclick=()=>jump(false)
const menu=$('#menu')
const find=()=>{
 if(!input){location.assign(link.href+'#query');return}
 $('#faq').scrollIntoView()
 input.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();find()}
})
const closeMenu=()=>menu.setAttribute('aria-expanded','false')
menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus()}})
$('#down').onclick=()=>jump(true)
function expand(open){
 panel.hidden=!open
 more.setAttribute('aria-expanded',String(open))
}
async function setup(){
 more.onclick=()=>expand(panel.hidden)
 panel.onkeydown=e=>{if(e.key==='Escape'){expand(false);more.focus()}}
 const response=await fetch(home+'faq.json?v=11')
 if(!response.ok)throw Error('faq')
 const {labels,rows,datasets,categories:groups}=await response.json()
 const guide=(q,text,path)=>({q,kind:'common',answers:[{tool:'all',text,href:'https://bussei.jp/'+(en?'en/':'')+path,aliases:['Bussei LLM']}]})
 rows.splice(en?0:6,0,
  guide(t('Bussei LLM には何を質問できますか？','What can I ask Bussei LLM?'),
   t('計算ツールの選び方、入力値の単位、結果の読み方を質問できます。例えば「Fe の磁気異方性を調べたい。磁化方向はどう選ぶ？」のように、材料名と調べたい量を添えてください。','Ask which tool to use, which units to enter or how to interpret a result. Include the material and quantity of interest. For example, “Which magnetization directions should I use to study anisotropy in Fe?”'),'about#llm'),
  guide(t('質問やモデルはどこで処理・保存されますか？','Where are my questions processed and models stored?'),
   t('質問はブラウザ内で処理します。モデルの追加は任意です。保存した索引やモデルは「モデル設定」から削除できます。','Questions are processed in your browser. Models are optional. You can remove downloaded indexes and models in the model settings.'),'privacy#llm'),
  guide(t('回答の数値や出典を確認するには？','How can I verify an answer?'),
   t('回答のリンク先で式の前提、単位、適用範囲を確認し、同じ入力条件で計算してください。誤りを見つけた場合は、該当ページと回答の該当箇所をお知らせください。','Check assumptions, units and limits in the linked source. Repeat the calculation with the same inputs. To report an error, include the page and the relevant part of the answer.'),'contact')
 )
 const dataset=$('#dataset select')
 const view=node('select','')
 view.id='faq-kind'
 view.setAttribute('aria-label','質問の種類')
 if(!en)$('#dataset').after(view)
 view.onchange=filter
 function categories(){
  if(en)return
  view.replaceChildren()
  view.add(new Option('よくある質問',''))
  for(const [key,label] of [['common','共通の質問'],['practice','結果の読み方・検証'],['input','入力範囲・選択肢'],['example','計算例・単位換算'],['reference','解説資料']]){
   if(rows.some(r=>r.kind===key&&(topic==='all'||r.answers.some(a=>a.tool===topic))))view.add(new Option(label,key))
  }
  view.hidden=view.length<2
 }
 for(const [id,name] of Object.entries(datasets).sort((a,b)=>a[1].localeCompare(b[1],en?'en':'ja')))dataset.add(new Option(name,id))
 dataset.onchange=()=>{
  const u=new URL(location.href)
  if(dataset.value)u.searchParams.set('dataset',dataset.value)
  else u.searchParams.delete('dataset')
  history.replaceState(null,'',u);$('#locale').search=u.search
  input.value='';filter()
 }
 const keys=Object.keys(labels),primary=['all','ai','micromagnetics','crystal-ai','dft','phase-field']
 const short={all:t('全体','All'),ai:'AI',micromagnetics:'LLG','crystal-ai':t('生成AI','GenAI'),dft:'DFT','phase-field':t('フェーズフィールド','Phase field')}
 const compact=matchMedia('(max-width:767px)')
 more.setAttribute('aria-label',t('ツール一覧','All tools'))
 const initial=new URLSearchParams(location.search).get('topic')
 let topic=keys.includes(initial)?initial:'all',shown=0,matched=[]
 const titles={...short,micromagnetics:t('マイクロ磁気（LLG）','Micromagnetics (LLG)'),dft:t('DFT計算','DFT calculations'),'crystal-ai':t('生成AI','Generative AI')}
 for(const r of rows)for(const a of r.answers){
  a.terms=norm([r.q,...a.aliases,a.text,labels[a.tool],titles[a.tool]||'',a.tool,datasets[a.dataset]||''].join(' '))
  a.questions=[r.q,...a.aliases].map(text=>norm(text).replace(/\s+/g,''))
 }
 labels.ai='AI'
 function append(){
  const part=matched.slice(shown,shown+25)
  for(const {q,answers} of part){
   const item=node('details',''),summary=node('summary','')
   summary.append(node('span',q))
   if(topic==='all'){
     const ids=[...new Set(answers.map(a=>a.tool))]
     summary.append(node('small',ids.length===1?(datasets[answers[0].dataset]||labels[ids[0]]):ids.length+t('ツール',' tools')))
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
     for(const ref of a.links||[]){
      const related=node('a',ref.title+' ↗')
      related.href=ref.url;related.target='_blank';related.rel='noopener'
      section.append(related)
     }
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
  const full=query.join('')
  matched=[]
  for(const r of rows){
   if(!en && (view.value ? r.kind!==view.value : !query.length && ['example','reference'].includes(r.kind)))continue
   const answers=r.answers.filter(a=>(topic==='all'||a.tool===topic)&&(!dataset.value||a.dataset===dataset.value)&&(!full||a.questions.includes(full)||query.every(s=>a.terms.includes(s))))
   if(answers.length){
    const title=norm(r.q)
    const rank=answers.some(a=>a.questions.includes(full))?0:query.every(s=>title.includes(s))?1:2
    matched.push({q:r.q,answers,rank})
   }
  }
  if(query.length)matched.sort((a,b)=>a.rank-b.rank)
  $('#subject').textContent=labels[topic]
  $('output').textContent=matched.length.toLocaleString()+t(' 件',' questions')
  $('#rows').replaceChildren()
  if(!matched.length)$('#rows').append(node('p',t('一致する質問がありません。キーワードを短くするか、対象を変更してください。','No matches. Try a shorter search or another topic.')))
  shown=0;append()
 }
 function select(id,focus=false){
  if(!keys.includes(id))return
  topic=id
  categories()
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
  for(const btn of panel.querySelectorAll('button')){
   const selected=btn.dataset.id===id
   btn.setAttribute('aria-pressed',String(selected))
   if(selected)btn.closest('details').open=true
  }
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
 for(const {title,ids} of groups){
  const group=node('details',''),summary=node('summary',''),list=node('div','')
  const resetGroup=()=>{group.open=!compact.matches||ids.includes(topic)}
  compact.addEventListener('change',resetGroup)
  resetGroup()
  summary.append(node('span',title),node('small',String(ids.length)))
  for(const id of ids){
   const btn=node('button',labels[id])
   btn.dataset.id=id
   btn.onclick=()=>select(id,true)
   list.append(btn)
  }
  group.append(summary,list)
  panel.append(group)
 }
 input.oninput=filter
 $('#more').onclick=append
 select(topic)
 if(location.hash==='#query')find()
}
// Show simulations first, retaining the topic IDs used by the chat and FAQ.
function groupTopics(scope){
 const fields=[
  ['材料シミュレーション','Materials simulations','crystal-ai dft md particles monte-carlo nano micromagnetics phase-field fem fdtd plasma electromagnetics'],
  ['磁性・電磁気','Magnetism and electromagnetism','magnetic-units fmr mae magnetostriction demag domain-wall skin-depth'],
  ['X線分光・光電子分光','X-ray and photoelectron spectroscopy','xray xafs feff xps clebsch-gordan'],
  ['結晶構造・回折','Crystal structure and diffraction','crystal brillouin pole-figure xrd tem'],
  ['構造モデリング・データ解析','Structural modeling and data analysis','local-structure sqs rietveld trajectory neb'],
  ['薄膜・界面','Thin films and interfaces','interface film-stress mean-free-path'],
  ['元素・組成・熱力学','Elements, composition and thermodynamics','elements composition mixing kinetics ellingham']
 ]
 const current=scope.value
 const tools=new Map(Array.from(scope.options,o=>[o.value,o]))
 for(const [ja,eng,ids] of fields){
  const group=document.createElement('optgroup')
  group.label=t(ja,eng)
  for(const id of ids.split(' '))if(tools.has(id))group.append(tools.get(id))
  if(group.childElementCount)scope.append(group)
 }
 scope.value=current
}

function setupTopicPicker(shadow,scope){
 groupTopics(scope)
 // Keep the grouped platform selector as a fallback on older browsers.
 const picker=scope.closest('.picker')
 if(!picker||!('showPopover' in HTMLElement.prototype)){
  for(const field of scope.querySelectorAll('optgroup'))field.label='Tools / '+field.label
  return
 }
 const label=shadow.querySelector('label[for="scope"]')
 const caption=picker.querySelector('span')
 const trigger=node('button','','topic-trigger'),menu=node('div','','topic-menu')
 trigger.type='button'
 label.id='topic-label'
 label.htmlFor=trigger.id='topic-trigger'
 caption.id='topic-caption'
 caption.removeAttribute('aria-hidden')
 trigger.setAttribute('aria-labelledby',label.id+' '+caption.id)
 trigger.setAttribute('aria-expanded','false')
 menu.id='topic-menu'
 menu.popover='auto'
 menu.setAttribute('role','group')
 menu.setAttribute('aria-labelledby',label.id)
 trigger.popoverTargetElement=menu
 trigger.setAttribute('aria-controls',menu.id)
 trigger.append(caption)
 scope.hidden=true
 picker.prepend(trigger)
 picker.after(menu)
 shadow.append(node('style',`
  .topic-trigger{display:block;width:100%;text-align:left;border:none;background:transparent;color:inherit;padding:0}
  .picker:has(.topic-trigger[aria-expanded=true])::after{transform:rotate(225deg);top:calc(50% - 2px)}
  .topic-menu{position:fixed;inset:auto;margin:0;padding:6px;background:var(--paper);color:inherit;font-size:15px;line-height:1.5;
    border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 30px #09172f26;overflow:auto;overscroll-behavior:contain}
  .topic-menu :is(button,summary){display:flex;align-items:center;gap:10px;min-height:44px;width:100%;border:none;
    padding:8px 12px;border-radius:7px;color:inherit;text-align:left;overflow-wrap:anywhere;font-weight:500}
  .topic-menu summary{font-size:15px;font-weight:600;background:var(--soft);list-style:none}
  .topic-menu summary::-webkit-details-marker{display:none}
  .topic-menu summary::before{content:'';width:7px;height:7px;flex:none;border:solid var(--tone);border-width:0 2px 2px 0;transform:rotate(-45deg)}
  .topic-menu details[open]>summary::before{transform:rotate(45deg)}
  .topic-menu small{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--muted)}
  .topic-menu details{margin:4px 0 0;border:0;padding:0}
  .topic-menu>button{padding-left:31px;font-weight:600}
  .topic-menu details>div{margin:4px 0 4px 16px;border-left:2px solid var(--line);padding-left:6px}
  .topic-menu details button{padding-left:20px}
  .topic-menu :is(button,summary):hover,.topic-menu [aria-pressed=true]{background:var(--soft);color:var(--tone)}
  .topic-menu [aria-pressed=true]::after{content:'✓';margin-left:auto;font-weight:bold}
  .topic-menu :focus-visible{outline-offset:-2px}
 `))
 const buttons=new Map()
 function addOption(parent,option){
  const btn=node('button',option.text)
  btn.type='button'
  btn.dataset.topic=option.value
  buttons.set(option,btn)
  btn.onclick=()=>{
   menu.hidePopover()
   trigger.focus({preventScroll:true})
   if(scope.value===option.value)return
   scope.value=option.value
   scope.dispatchEvent(new Event('change',{bubbles:true}))
  }
  parent.append(btn)
 }
 function addGroup(parent,title,count){
  const group=node('details',''),summary=node('summary',title),items=node('div','')
  if(count)summary.append(node('small',String(count)))
  group.append(summary,items)
  parent.append(group)
  group.addEventListener('toggle',()=>{
   if(group.open&&menu.matches(':popover-open')&&shadow.activeElement===summary){
    const first=items.querySelector('summary,button')
    const delta=first.getBoundingClientRect().bottom-menu.getBoundingClientRect().bottom
    if(delta>0)menu.scrollTop+=delta+6
   }
  })
  return items
 }
 for(const option of scope.querySelectorAll(':scope > option'))addOption(menu,option)
 const fields=scope.querySelectorAll('optgroup')
 if(fields.length){
  const tools=addGroup(menu,'Tools')
  for(const field of fields){
   const items=addGroup(tools,field.label,field.childElementCount)
   for(const option of field.children)addOption(items,option)
  }
 }
 const hasContext=new URLSearchParams(location.search).has('from')
 const sync=()=>{
  trigger.disabled=scope.disabled
  if(scope.disabled&&menu.matches(':popover-open'))menu.hidePopover()
  const selected=scope.selectedOptions[0]
  if(selected&&caption.textContent!==selected.text)caption.textContent=selected.text
  for(const [option,btn] of buttons){
   btn.hidden=option.hidden||(!option.value&&scope.value==='all'&&!hasContext)
   btn.setAttribute('aria-pressed',String(option.selected))
   if(btn.textContent!==option.text)btn.textContent=option.text
  }
 }
 scope.addEventListener('change',sync)
 new MutationObserver(sync).observe(scope,{attributes:true,attributeFilter:['disabled','hidden'],childList:true,subtree:true,characterData:true})
 sync()
 const position=()=>{
  const r=trigger.getBoundingClientRect(),above=r.top-14,below=innerHeight-r.bottom-14
  if(r.bottom<=0||r.top>=innerHeight){menu.hidePopover();return}
  const up=below<380&&above>below
  Object.assign(menu.style,{width:r.width+'px',left:r.left+'px',maxHeight:Math.min(500,up?above:below)+'px',
   top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto'})
 }
 menu.addEventListener('beforetoggle',e=>{
  const open=e.newState==='open'
  trigger.setAttribute('aria-expanded',String(open))
  if(open){
   sync()
   const current=buttons.get(scope.selectedOptions[0])
   const field=current?.closest('details')
   for(const group of menu.querySelectorAll('details'))group.open=!!current&&group.contains(current)
   position()
   addEventListener('resize',position)
   addEventListener('scroll',position)
   requestAnimationFrame(()=>{
    if(!menu.matches(':popover-open'))return
    menu.scrollTop=0
    current?.focus({preventScroll:true})
    if(field&&current.getBoundingClientRect().bottom>menu.getBoundingClientRect().bottom-8){
     // Leave room for the heading and the rows around the current topic.
     const top=menu.getBoundingClientRect().top
     menu.scrollTop=Math.max(field.getBoundingClientRect().top-top-8,
       current.getBoundingClientRect().bottom-top-menu.clientHeight+16)
    }
   })
  }else{
   removeEventListener('resize',position)
   removeEventListener('scroll',position)
  }
 })
 // The chat panel also handles Escape. Close the picker first.
 shadow.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!menu.matches(':popover-open'))return
  e.stopPropagation()
  e.preventDefault()
  menu.hidePopover()
  trigger.focus({preventScroll:true})
 },true)
 menu.addEventListener('focusout',e=>{
  if(e.relatedTarget&&!menu.contains(e.relatedTarget)&&e.relatedTarget!==trigger)menu.hidePopover()
 })
 menu.addEventListener('keydown',e=>{
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
  e.preventDefault()
  const rows=[...menu.querySelectorAll('button:not([hidden]),summary')]
   .filter(row=>!row.closest('details:not([open]) > div'))
  const i=rows.indexOf(shadow.activeElement)
  const next=e.key==='Home'?0:e.key==='End'?rows.length-1:i+(e.key==='ArrowDown'?1:-1)
  rows[(next+rows.length)%rows.length].focus()
 })
}

function addExamples(shadow,scope,field){
 const form=field.closest('form')
 const examples=node('div','','question-examples')
 const fromPage=new URLSearchParams(location.search).has('from')
 const update=()=>{
  examples.hidden=!!field.value||!!(scope.value&&scope.value!=='all')||(!scope.value&&fromPage)
 }
 const questions=[
  t('実験結果と計算値が合いません。どこから見直せばよいですか？','How do I compare answers across tools?'),
  t('文献にある計算を再現するには、何を記録すればよいですか？','Which tools support automatic input?')
 ]
 examples.setAttribute('role','group')
 examples.setAttribute('aria-label',t('質問例','Example questions'))
 for(const q of questions){
  const button=node('button',q)
  button.type='button'
  button.onclick=()=>{
   if(field.value)return
   field.value=q
   field.dispatchEvent(new Event('input',{bubbles:true}))
   field.focus()
  }
  examples.append(button)
 }
 shadow.append(node('style',`
  .question-examples{display:flex;flex-wrap:wrap;gap:8px;padding:0 18px 14px}
  .question-examples[hidden],.thread .log:not(:empty)~.composer .question-examples{display:none}
  .question-examples button{max-width:100%;height:auto;white-space:normal;text-align:start;padding:8px 12px;font-size:14px;line-height:1.55;color:inherit;background:transparent;border:1px solid #99855788;border-radius:12px}
  .question-examples button:is(:hover,:focus-visible){background:#bd9b4522;border-color:currentColor}
  @media(max-width:600px){.question-examples{padding:0 12px 12px}}
 `))
 form.after(examples)
 field.addEventListener('input',update)
 scope.addEventListener('change',update)
 update()
}
async function openChat(){
 const module=await import(en?'/llm/assistant/en-widget.js?v=6':'/llm/assistant/widget.js?v=20')
 module.mount()
 const shadow=chat.querySelector('#bussei-chat').shadowRoot
 const scope=shadow.querySelector('#scope')
 setupTopicPicker(shadow,scope)
 const dock=$('.page-scroll')
 const field=shadow.querySelector('form textarea')
 if(field){
  addExamples(shadow,scope,field)
  const avoidOverlap=()=>{
   const box=chat.getBoundingClientRect(),area=dock.getBoundingClientRect()
   const edge=innerHeight-parseFloat(getComputedStyle(dock).bottom)
   const overlaps=box.right>area.left&&box.top<edge+8&&box.bottom>edge-area.height-8
   dock.classList.toggle('covering-form',overlaps)
  }
  const observer=new ResizeObserver(avoidOverlap)
  observer.observe(chat)
  addEventListener('scroll',avoidOverlap,{passive:true})
  addEventListener('resize',avoidOverlap)
  $('.hero-actions a[href="#ask"]').onclick=event=>{
   event.preventDefault()
   $('#ask').scrollIntoView({block:'center'})
   field.focus({preventScroll:true})
  }
 }
 const origin=new URLSearchParams(location.search)
 const src=origin.get('from'),path=origin.get('path')
 const context=['ai','notes','review','tools'].includes(src)&&/^\/[\w/-]+$/.test(path||'')?'?'+new URLSearchParams({from:src,path}):''
 function sync(){
  const search=scope.value?'?topic='+encodeURIComponent(scope.value):context
  link.search=$('#hero-faq').search=$('#locale').search=search
  history.replaceState(null,'',home+search+location.hash)
 }
 scope.addEventListener('change',sync)
 sync()
 if(location.hash==='#ask'){
   window.scrollTo({top:0,behavior:'instant'})
   if(matchMedia('(pointer:fine)').matches)field?.focus({preventScroll:true})
 }
}
if(input)setup().catch(error=>{
 console.error(error)
 $('#rows').textContent=t('質問集を読み込めませんでした。再読み込みしてください。','Question list unavailable. Please reload.')
})
else if(location.hash!=='#faq')openChat().catch(error=>{
 console.error(error)
 chat.textContent=t('質問欄を開けません。再読み込みしてください。','Chat unavailable. Please reload.')
})
