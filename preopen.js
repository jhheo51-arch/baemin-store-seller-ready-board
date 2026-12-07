'use strict';
const sellers = [
  {id:'S-001', title:'가상 셀러 01 / 상품 등록', fields:[
    {id:'category', name:'상품 카테고리', rule:'가상 원장의 상품군은 식품입니다.', options:['생활용품','식품'], initial:'생활용품', valid:v=>v==='식품', guide:'상품 카테고리를 실제 상품군인 식품으로 수정해 주세요.'}
  ]},
  {id:'S-002', title:'가상 셀러 02 / 서류 확인', fields:[
    {id:'name', name:'제출 서류의 상호', rule:'가상 원장에 등록된 상호는 새봄상점입니다.', initial:'새봄마켓', valid:v=>v==='새봄상점', guide:'제출 서류의 상호를 원장에 등록된 새봄상점과 일치시켜 주세요.'}
  ]},
  {id:'S-003', title:'가상 셀러 03 / 판매 준비', fields:[
    {id:'image', name:'대표 이미지', rule:'연습용 이미지 등록 여부를 선택합니다.', options:['미등록','샘플 이미지 등록'], initial:'미등록', valid:v=>v==='샘플 이미지 등록', guide:'상품 대표 이미지를 등록해 주세요.'},
    {id:'description', name:'상품 상세 설명', rule:'상품 설명이 비어 있으면 보완이 필요합니다.', initial:'', valid:v=>v.length>0, guide:'상품 상세 설명을 입력해 주세요.'}
  ]}
];
const el = id => document.getElementById(id);
const node = (tag,text) => Object.assign(document.createElement(tag), {textContent:text});
let seller, values, history, dirty;
const key = () => 'seller-ready:preopen:v1:'+seller.id;
for (const row of sellers) el('seller').add(new Option(row.title,row.id));

function read() {
  const raw = localStorage.getItem(key());
  if (raw === null) return {values:Object.fromEntries(seller.fields.map(f=>[f.id,f.initial])),history:[]};
  const state = JSON.parse(raw);
  if (!Array.isArray(state.history) || !seller.fields.every(f=>typeof state.values?.[f.id]==='string')) throw Error('invalid state');
  return state;
}
function render() {
  const pending = seller.fields.filter(f=>!f.valid(values[f.id]));
  el('pending').replaceChildren();
  for (const f of pending) el('pending').append(node('li', f.guide));
  if (!pending.length) el('pending').append(node('li','모든 점검 항목이 완료되어 안내 대상이 없습니다.'));
  el('notice').disabled = dirty || !pending.length;
  el('audit').replaceChildren();
  for (const r of [...history].reverse()) el('audit').append(node('li',new Date(r.time).toLocaleString('ko-KR')+' / '+r.text));
  if (!history.length) el('audit').append(node('li','아직 기록이 없습니다.'));
}
function load() {
  seller = sellers.find(s=>s.id===el('seller').value);
  dirty = false;
  el('status').textContent='';
  el('fields').replaceChildren(); el('pending').replaceChildren(); el('audit').replaceChildren();
  el('review').querySelector('button').disabled=true;
  el('notice').disabled=true;
  try { ({values, history} = read()); }
  catch { el('status').textContent='기존 기록을 읽지 못했습니다. 브라우저 저장 설정을 확인해 주세요.'; return; }
  for (const f of seller.fields) {
    const wrap=node('div',''); wrap.className='field';
    const label=node('label',f.name+' / '+(f.valid(values[f.id])?'완료':'보완 필요'));
    const input=document.createElement(f.options?'select':'input');
    input.id='field-'+f.id; label.htmlFor=input.id;
    if (f.options) for (const option of f.options) input.add(new Option(option,option));
    input.value=values[f.id]; input.maxLength=300;
    wrap.append(label,node('p',f.rule),input); el('fields').append(wrap);
  }
  el('review').querySelector('button').disabled=false;
  render();
}
function save(check) {
  try {
    const latest=read();
    if (seller.fields.some(f=>latest.values[f.id]!==values[f.id])) {
      load(); el('status').textContent='다른 창의 수정 사항을 불러왔습니다. 값을 다시 확인해 주세요.'; return;
    }
    const next=check ? Object.fromEntries(seller.fields.map(f=>[f.id,el('field-'+f.id).value.trim()])) : latest.values;
    const remaining=seller.fields.filter(f=>!f.valid(next[f.id]));
    if (!check && (!remaining.length || dirty)) return;
    const message=check ? '재검사 / '+seller.fields.map(f=>f.name+' '+(f.valid(next[f.id])?'완료':'보완 필요')).join(', ') :
      '모의 안내 / '+remaining.map(f=>f.guide).join(' ');
    latest.history.push({time:new Date().toISOString(),text:message});
    localStorage.setItem(key(),JSON.stringify({values:next,history:latest.history}));
    load(); el('status').textContent=check?'재검사 결과를 저장했습니다.':'모의 안내를 기록했습니다.';
  } catch { el('status').textContent='저장에 실패했습니다. 입력값과 기존 기록을 확인해 주세요.'; }
}
el('seller').onchange=load;
el('review').oninput=()=>{dirty=true; el('notice').disabled=true; el('status').textContent='변경한 값을 재검사해 주세요.';};
el('review').onsubmit=e=>{e.preventDefault();save(true);};
el('notice').onclick=()=>save(false);
load();
