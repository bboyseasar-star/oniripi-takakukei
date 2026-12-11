// main.js ── 多角形の角マスター（単一数値入力・図形描画版）
'use strict';

/* ===== 採点（DOM にさわらない。node の回帰テストからも呼ぶ） ===== */
// 度記号のゆれ。'{}^{\circ}' を '^{\circ}' より前に置く（逆だと「120{}」が残って読めない）
// MathLive で「720」「^」「°」と打つと 720^{\degree} になるので、その形も入れる（{}^… を先に）
const DEG_UNITS = ['{}^{\\circ}', '{}^{\\degree}', '{}^\\circ', '{}^\\degree', '^{\\circ}', '^{\\degree}', '^\\circ', '^\\degree', '\\degree', '°', '度'];
const KANJI_DIGITS = /[一二三四五六七八九十〇]/;
// 欄の前に「正」が印字されている問で、生徒が「正8角形」と書いた分の「正」を外す（M3）
function stripRegularPrefix(raw){
  let s = String(raw);
  const m = /^\s*\\(?:text|mathrm)\{([^{}]*)\}\s*$/.exec(s); // \text{正8角形} のように全体が文字のとき
  if(m) s = m[1];
  return s.replace(/^\s*(?:\\(?:text|mathrm)\{\s*正\s*\}|正)\s*/, '');
}
// q: questions.js の問、raws: 欄ごとの入力（この アプリは1欄）。GraderCore の結果に note（アプリ側の一言）を足して返す
function gradeAnswer(q, raws){
  let raw = Array.isArray(raws) ? raws[0] : raws;
  raw = raw == null ? '' : String(raw);
  if(GraderCore.isBlank(raw) || GraderCore.hasEmptySlot(raw)) return { status:'empty', reason:GraderCore.hasEmptySlot(raw) ? 'emptySlot' : 'empty', note:'' };
  const isNgon = q.unit === '角形';
  const src = q.prefix === '正' ? stripRegularPrefix(raw) : raw;
  const r = GraderCore.gradeNumber(src, String(q.answer), { units: isNgon ? ['角形'] : DEG_UNITS });
  r.note = appNote(q, raw, r);
  return r;
}
function appNote(q, raw, r){
  if(r.status === 'correct') return '';
  if(/\\div|÷/.test(raw)) return '計算を最後までして、1つの数で答えよう'; // 360÷60 は計算の途中
  if(r.status === 'notReduced') return ''; // 未約分は「不正解」だけ（一言なし）
  if(KANJI_DIGITS.test(raw)) return '漢数字ではなく、数字（8 など）で入力しよう';
  if(r.reason === 'expression') return '計算を最後までして、1つの数で答えよう';
  if(r.reason === 'hasLetter' || r.reason === 'unknownLetter') return '文字を使わず、数で答えよう';
  if(r.status === 'unreadable' && /=|\\angle|∠/.test(raw)) return q.unit === '角形' ? '数だけで答えよう' : '角の大きさを数だけで答えよう';
  return '';
}
function feedbackNote(r){ return (r && (r.note || GraderCore.message(r))) || ''; }

// 仮想キーボードの ⏎ でも採点する。MathLive 0.98.4 の仮想キーボードの ⏎ は keydown を出さず、
// 欄に beforeinput（inputType 'insertLineBreak'）を送る（タッチ端末の模擬で確かめた）。
// キーボードの Enter（部品の onEnter）と同じ押下で二重に呼ばないよう、直前 300ms 以内なら呼ばない。
function onVirtualEnter(mf,fn){
  if(!mf)return;let last=0;
  mf.addEventListener('keydown',e=>{if(e.key==='Enter')last=Date.now();},{capture:true});
  mf.addEventListener('beforeinput',e=>{
    if(e.inputType!=='insertLineBreak')return;
    try{e.preventDefault();}catch(_){}
    const now=Date.now();if(now-last<300)return;last=now;fn();
  });
}
// 締め切ったら仮想キーボードを閉じる（「次へ」が隠れないように）
function closeKeyboard(mf){try{if(window.mathVirtualKeyboard)window.mathVirtualKeyboard.hide();}catch(_){}try{if(mf)mf.blur();}catch(_){}}

(function(){

/* ===== localStorage ===== */
const STORE_KEY = 'oniripi_takakukei_v1';
const mem = {};
const store = {
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return mem[k]??null; } },
  set(k,v){ try{ localStorage.setItem(k,v); }catch(e){ mem[k]=v; } },
  del(k){ try{ localStorage.removeItem(k); }catch(e){ delete mem[k]; } }
};
function loadData(){ try{ return JSON.parse(store.get(STORE_KEY))||{high:0,history:[]}; }catch(e){ return {high:0,history:[]}; } }
function saveData(d){ store.set(STORE_KEY, JSON.stringify(d)); }

/* ===== 状態 ===== */
let level=1, session=[], idx=0, score=0, hintStep=0, locked=false, results=[];
let field=null, lastFocused=null;
const QN = 5;

/* ===== DOM ===== */
const $ = id=>document.getElementById(id);
const screens = { start:$('screen-start'), quiz:$('screen-quiz'), result:$('screen-result') };
function show(name){ Object.values(screens).forEach(s=>s.classList.remove('active')); screens[name].classList.add('active'); }
function typeset(el){ if(window.MathJax&&MathJax.typesetPromise) MathJax.typesetPromise(el?[el]:undefined).catch(()=>{}); }

/* ===== 図形キャンバス ===== */
const CANVAS_PX = 360;
let fcanvas=null, fctx=null;
function setupCanvas(){
  fcanvas=$('fig-canvas'); if(!fcanvas) return;
  fctx=fcanvas.getContext('2d');
  const dpr=window.devicePixelRatio||1;
  fcanvas.width=CANVAS_PX*dpr; fcanvas.height=CANVAS_PX*dpr;
  fctx.setTransform(dpr,0,0,dpr,0,0);
}
function renderFigure(fig){ if(fctx) drawFigure(fctx, CANVAS_PX, fig); }

/* ===== 表示用 ===== */
function esc(t){ return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
// 生の入力をそのまま数式で見せる（読み直した値にしない）
// 「1/2」のようにスラッシュで書いた分数も、縦の分数で見せる
function slashToFrac(t){ return String(t).replace(/(\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/g,'\\frac{$1}{$2}'); }
// 表示用: MathJax が知らない \degree を ^{\circ} に直す（^{\degree} も同じ）
function texFix(t){return String(t)
  .replace(/\\(?:text|mathrm|operatorname)\{([^{}]*)\}/g,(m,x)=>/^[　-ヿ一-鿿°]+$/.test(x)?x:m) // \text{度} などは中身だけにしてから下でそろえる
  .replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/　/g,' ') // 全角は半角にそろえる（「5 5」と間延びしない）
  .replace(/\{\}\^\{\\degree\}|\^\{\\degree\}|\^\\degree(?![A-Za-z])|\\degree(?![A-Za-z])|°|度/g,'^{\\circ}')
  .replace(/[぀-ヿ一-鿿]+/g,'\\text{$&}');} // 「角形」などの日本語は文字として出す
function rawMath(val){ return '\\('+esc(slashToFrac(texFix(val)))+'\\)'; }
function markOf(r){ return r&&r.status==='correct'?'⭕':r&&r.status==='negDenominator'?'△':'❌'; }

/* ===== レベル選択 ===== */
document.querySelectorAll('.level-btn').forEach(btn=>{
  btn.onclick=()=>{ document.querySelectorAll('.level-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); level=+btn.dataset.level; };
});

/* ===== 履歴 ===== */
function renderHome(){
  const d=loadData();
  $('high-score').textContent=d.high||0;
  const list=$('history-list');
  if(!d.history||!d.history.length){ list.innerHTML='<p class="no-history">まだ記録がないよ！</p>'; return; }
  list.innerHTML=d.history.slice(-20).reverse().map(h=>{
    const pass=h.score>=Math.ceil(h.total*0.8);
    return `<div class="history-item"><span>${h.date} <small>Lv.${h.level}</small></span><span class="${pass?'pass':'fail'}">${h.score}/${h.total} ${pass?'合格':' '}</span></div>`;
  }).join('');
}

/* ===== 入力フィールド生成（単一） ===== */
const NOTE_DEG='※数字で入力（°はなくてもOK）';
const NOTE_NGON='※数字で入力（「角形」はなくてもOK）';
function buildField(q){
  const row=$('answer-row'); row.innerHTML='';
  if(q.prefix){ const pre=document.createElement('span'); pre.className='ans-fix'; pre.textContent=q.prefix; row.appendChild(pre); }
  const wrap=document.createElement('span'); wrap.className='mf-inline';
  const mf=document.createElement('math-field');
  wrap.appendChild(mf); row.appendChild(wrap);
  const sp=document.createElement('span'); sp.className='ans-fix'; sp.textContent=q.unit||''; row.appendChild(sp);
  mf.addEventListener('focus',()=>{ lastFocused=mf; });
  // 欄は問題ごとに作り直すので、作るたびに1回だけ設定する（Enter は capture＋IME 確定の Enter を除く）
  GraderCore.setupMathField(mf,{ onEnter:()=>{ if(!locked) submit(); } });
  keyboardAuto(mf);
  onVirtualEnter(mf,()=>{ if(!locked) submit(); });
  field=mf; lastFocused=mf;
  const note=document.querySelector('.input-note');
  if(note){ note.textContent=q.unit==='角形'?NOTE_NGON:NOTE_DEG; note.dataset.orig=note.textContent; note.style.color=''; }
  typeset(row);
}
function getVal(mf){ return mf.getValue?mf.getValue('latex'):mf.value; }
// タッチ端末では欄をタップすると仮想キーボードが出るようにする（物理キーボードの端末では出ない）
function keyboardAuto(mf){ try{ mf.setAttribute('math-virtual-keyboard-policy','auto'); mf.mathVirtualKeyboardPolicy='auto'; }catch(e){} }
// 採点・ギブアップの直後は「次へ」を少しのあいだ押せないようにする（決定の連打で読まずに進まないため）
const NEXT_GUARD_MS=400; let nextGuardUntil=0;

/* ===== ゲーム進行 ===== */
function startGame(reuse){
  if(!reuse) session=generateSession(level,QN);
  idx=0; score=0; results=[];
  $('level-tag').textContent='Lv.'+level;
  show('quiz'); loadQuestion();
}
function loadQuestion(){
  locked=false; hintStep=0;
  const q=session[idx];
  $('q-counter').textContent=`Q ${idx+1} / ${session.length}`;
  $('progress-fill').style.width=(idx/session.length*100)+'%';
  $('score-display').textContent=score+'点';
  $('question-label').innerHTML=q.label;
  document.querySelector('.graph-wrap').classList.toggle('hidden', !q.fig);
  document.querySelector('.question-card').classList.toggle('has-figure', Boolean(q.fig));
  renderFigure(q.fig);
  $('question-extra').innerHTML=q.extra||'';
  $('feedback-box').className='feedback-box hidden';
  resetHints();
  $('hint-btn').classList.remove('hidden'); $('hint-btn').textContent='💡 ヒント'; $('hint-btn').disabled=false;
  $('submit-btn').classList.remove('hidden'); $('submit-btn').disabled=false;
  $('next-btn').classList.add('hidden');
  buildField(q);
  setTimeout(()=>{ try{ field.focus(); }catch(_){} },60);
  setTimeout(()=>{ try{ if(window.clearMemo) window.clearMemo(); }catch(_){} },80);
  typeset(screens.quiz);
}

function submit(){
  if(locked) return;
  const q=session[idx];
  const val=getVal(field)||'';
  const r=gradeAnswer(q,[val]);
  // 空欄・空の枠は採点せず、書き直してもらう（問題は締め切らない）
  if(r.status==='empty'){ flashNote(r.reason==='emptySlot'?'空いている枠があるよ。書き直してね！':'答えを入力してね！'); return; }
  finishQuestion(r, val);
}
let noteTimer;
function flashNote(msg){
  const note=document.querySelector('.input-note');
  note.dataset.orig=note.dataset.orig||note.textContent;
  note.textContent=msg; note.style.color='var(--ng)';
  clearTimeout(noteTimer); noteTimer=setTimeout(()=>{ note.textContent=note.dataset.orig; note.style.color=''; },1600);
}

// r: gradeAnswer の結果（ギブアップのときは null）
function finishQuestion(r,val,gaveUp){
  locked=true;
  const q=session[idx];
  const ok=!gaveUp&&GraderCore.isCorrect(r);
  const tri=!gaveUp&&r&&r.status==='negDenominator';
  if(ok) score+=20;
  $('score-display').textContent=score+'点';
  results.push({ q, val, ok, status: gaveUp?'giveup':r.status });
  nextGuardUntil=Date.now()+NEXT_GUARD_MS;
  try{ field.readOnly=true; field.setAttribute('read-only',''); }catch(_){} // 採点後は書き換えられないようにする
  closeKeyboard(field);
  const fb=$('feedback-box');
  fb.className='feedback-box '+(ok?'ok':tri?'tri':'ng');
  const note=gaveUp?'':feedbackNote(r);
  if(ok){ fb.innerHTML='<div class="fb-row" style="font-weight:700;font-size:2.2vh">⭕ 正解！</div>'; }
  else{
    fb.innerHTML=`<div class="fb-row" style="font-weight:700;font-size:2.2vh">${gaveUp?'🏳️ ギブアップ':tri?'△ おしい！（0点）':'❌ ざんねん…'}</div>
      ${note?`<div class="fb-row fb-note">${esc(note)}</div>`:''}
      <div class="fb-row"><span class="fb-label">あなたの解答：</span> ${val?rawMath(val):'（なし）'}</div>
      <div class="fb-row"><span class="fb-label">正しい答え：</span> <b>${q.answerText}</b></div>
      <div class="fb-row"><span class="fb-label">解き方：</span> ${q.solution}</div>`;
  }
  fb.classList.remove('hidden');
  $('submit-btn').classList.add('hidden'); $('hint-btn').classList.add('hidden');
  $('hint-text').classList.add('hidden');
  $('next-btn').classList.remove('hidden');
  typeset(fb);
  if(ok) try{ confetti({particleCount:60,spread:55,origin:{y:.7}}); }catch(_){}
}

/* ヒント（積み重ね式） */
const HINT_PLACEHOLDER='<div class="hint-placeholder">💡 ヒントを押すと、ここに順番に出るよ</div>';
function resetHints(){ const box=$('hint-text'); box.className='hint-text'; box.innerHTML=HINT_PLACEHOLDER; }
function appendHint(html,stepNo,isAnswer){
  const box=$('hint-text'); box.classList.remove('hidden');
  const ph=box.querySelector('.hint-placeholder'); if(ph) ph.remove();
  const block=document.createElement('div');
  block.className='hint-step'+(isAnswer?' hint-step--answer':'');
  block.innerHTML='<span class="hint-step-no">'+(isAnswer?'答え':('ステップ'+stepNo))+'</span><span class="hint-step-body">'+html+'</span>';
  box.appendChild(block); typeset(box); box.scrollTop=box.scrollHeight;
}
$('hint-btn').onclick=async()=>{
  if(locked) return;
  const q=session[idx];
  if(hintStep>=q.hints.length-1){
    if(!(await showConfirm({title:'答えを見る？',message:'次のヒントは答えだよ！見ると不正解（ギブアップ）になります。',okText:'見る',danger:true}))) return;
    if(locked) return;
    appendHint(q.hints[q.hints.length-1], hintStep+1, true);
    const cur=getVal(field)||'';
    finishQuestion(null, GraderCore.isBlank(cur)?null:cur, true); return;
  }
  appendHint(q.hints[hintStep], hintStep+1, false);
  hintStep++;
  if(hintStep>=q.hints.length-1) $('hint-btn').textContent='⚠️ 答えを見る';
};

$('next-btn').onclick=()=>{ if(Date.now()<nextGuardUntil) return; idx++; if(idx>=session.length) showResult(); else loadQuestion(); };
// 締め切ったあとは、ページのどこで Enter を押しても「次へ」と同じ処理をする（採点後はフォーカスが欄から外れるため）。
// 採点した Enter と同じ押下では進まない（「次へ」のガード中・既に処理済みの Enter は受けない）。確認画面やボタン上の Enter は各自の動きに任せる
document.addEventListener('keydown',function(e){
  if(e.key!=='Enter'||e.isComposing||e.keyCode===229||e.repeat||e.defaultPrevented)return;
  const t=e.target,tag=t&&t.tagName;
  if(tag==='BUTTON'||tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(tag==='MATH-FIELD'&&!t.readOnly&&!t.disabled))return;
  if(document.querySelector('dialog[open], #modal-overlay:not(.hidden)'))return;
  const nb=document.getElementById('next-btn');
  if(!nb||nb.classList.contains('hidden')||nb.offsetParent===null||Date.now()<nextGuardUntil)return;
  e.preventDefault();nb.click();
});

/* ===== 結果 ===== */
function showResult(){
  $('progress-fill').style.width='100%'; show('result');
  const total=session.length, max=total*20;
  $('result-score').textContent=`${score} / ${max} 点`;
  const pass=score>=Math.ceil(max*0.8);
  const msgs=pass?['🏆 おにリピ クリア！','🔥 完ぺき！多角形マスター！','⭐ すごい！この調子！']
                 :['📘 もう一回チャレンジ！','💪 おしい！復習しよう','🌱 まちがいは成長のチャンス'];
  $('result-badge').textContent=pick(msgs);
  if(pass) try{ burst(); }catch(_){}
  const d=loadData(); d.high=Math.max(d.high||0,score); d.history=d.history||[];
  d.history.push({ date:new Date().toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}), score, total:max, level });
  if(d.history.length>50) d.history=d.history.slice(-50); saveData(d);
  const wrong=results.filter(r=>!r.ok);
  $('review-wrong-btn').classList.toggle('hidden',wrong.length===0);
  $('review-list').innerHTML=results.map((r,i)=>`<div class="review-item ${r.ok?'ok':r.status==='negDenominator'?'tri':'ng'}">
      <div class="ri-q">${markOf(r)} 第${i+1}問　${r.q.reviewLabel}</div>
      <div class="ri-ans">あなた: ${r.val?rawMath(r.val):'なし'} ／ 正解: <b>${r.q.answerText}</b></div></div>`).join('');
  typeset($('review-list'));
}
function burst(){ const end=Date.now()+800; (function f(){ confetti({particleCount:5,angle:60,spread:55,origin:{x:0}}); confetti({particleCount:5,angle:120,spread:55,origin:{x:1}}); if(Date.now()<end) requestAnimationFrame(f); })(); }

/* ===== ボタン ===== */
$('quit-btn').onclick=()=>{ showConfirm({title:'ホームに戻る？',message:'いまのチャレンジは記録されません。',okText:'戻る'}).then(ok=>{ if(ok){ renderHome(); show('start'); } }); };
$('submit-btn').onclick=submit;
$('start-btn').onclick=()=>startGame(false);
$('retry-btn').onclick=()=>startGame(false);
$('home-btn').onclick=()=>{ renderHome(); show('start'); };
$('review-wrong-btn').onclick=()=>{
  const wrong=results.filter(r=>!r.ok).map(r=>r.q);
  if(!wrong.length) return;
  session=wrong; idx=0; score=0; results=[]; $('level-tag').textContent='復習'; show('quiz'); loadQuestion();
};
$('reset-btn').onclick=()=>{ showConfirm({title:'履歴を消す？',message:'学習履歴と最高スコアを消すよ。',okText:'消す',danger:true}).then(ok=>{ if(ok){ store.del(STORE_KEY); renderHome(); } }); };

/* ===== 確認モーダル ===== */
function showConfirm({title,message,okText='OK',cancelText='キャンセル',danger=false}){
  return new Promise(resolve=>{
    const ov=$('modal-overlay'),card=$('modal-card');
    $('modal-title').textContent=title; $('modal-message').textContent=message;
    $('modal-ok').textContent=okText; $('modal-cancel').textContent=cancelText;
    $('modal-icon').textContent=danger?'⚠️':'❓'; card.classList.toggle('is-danger',danger);
    ov.classList.remove('hidden');
    const done=v=>{ov.classList.add('hidden');cleanup();resolve(v);};
    const onOk=()=>done(true),onCancel=()=>done(false),onBg=e=>{if(e.target===ov)done(false);};
    function cleanup(){$('modal-ok').removeEventListener('click',onOk);$('modal-cancel').removeEventListener('click',onCancel);ov.removeEventListener('click',onBg);}
    $('modal-ok').addEventListener('click',onOk);$('modal-cancel').addEventListener('click',onCancel);ov.addEventListener('click',onBg);
  });
}

/* ===== 手書き計算メモ ===== */
function initMemo(){
  const canvas=$('memo-canvas'); if(!canvas) return;
  const ctx=canvas.getContext('2d');
  // 書いた線の控え（欄がいちばん大きかったときの大きさで持つ。欄が縮んでも線を失わない）
  const store=document.createElement('canvas'); const sctx=store.getContext('2d');
  let drawing=false, last=null, curDpr=1;
  function setStyle(c,dpr){ c.setTransform(dpr,0,0,dpr,0,0); c.lineWidth=2.5; c.lineCap='round'; c.lineJoin='round'; c.strokeStyle='#334155'; }
  // 欄の見た目の大きさに、内部の大きさを合わせる（大きさが変わったときだけ。clear=true なら必ず消す）
  function fit(clear){
    const r=canvas.getBoundingClientRect();
    if(r.width<=0||r.height<=0) return;
    const dpr=window.devicePixelRatio||1;
    const w=Math.round(r.width*dpr), h=Math.round(r.height*dpr);
    if(!clear&&canvas.width===w&&canvas.height===h&&curDpr===dpr) return;
    if(clear){ store.width=w; store.height=h; }
    else{
      const k=dpr/curDpr;
      const sw=Math.max(Math.round(store.width*k),w), sh=Math.max(Math.round(store.height*k),h);
      if(sw!==store.width||sh!==store.height){
        const tmp=document.createElement('canvas'); tmp.width=store.width; tmp.height=store.height;
        tmp.getContext('2d').drawImage(store,0,0);
        store.width=sw; store.height=sh;
        sctx.drawImage(tmp,0,0,tmp.width*k,tmp.height*k);
      }
    }
    canvas.width=w; canvas.height=h;
    ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(store,0,0);
    curDpr=dpr; setStyle(ctx,dpr); setStyle(sctx,dpr);
  }
  // ペン先の位置（見た目と内部の大きさがずれていても、倍率で補正する）
  function pos(e){
    const r=canvas.getBoundingClientRect();
    const sx=r.width>0?canvas.width/r.width/curDpr:1, sy=r.height>0?canvas.height/r.height/curDpr:1;
    return {x:(e.clientX-r.left)*sx,y:(e.clientY-r.top)*sy};
  }
  function line(c,a,b){ c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke(); }
  canvas.addEventListener('pointerdown',e=>{ fit(false); drawing=true; last=pos(e); try{canvas.setPointerCapture(e.pointerId);}catch(_){} e.preventDefault(); });
  canvas.addEventListener('pointermove',e=>{ if(!drawing) return; const p=pos(e); line(ctx,last,p); line(sctx,last,p); last=p; e.preventDefault(); });
  const stop=()=>{ drawing=false; last=null; };
  canvas.addEventListener('pointerup',stop); canvas.addEventListener('pointercancel',stop); canvas.addEventListener('pointerleave',stop);
  const wipe=c=>{ c.save(); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,c.canvas.width,c.canvas.height); c.restore(); };
  $('memo-clear').addEventListener('click',()=>{ wipe(ctx); wipe(sctx); });
  window.addEventListener('resize',()=>fit(false));
  if(window.ResizeObserver){ new ResizeObserver(()=>fit(false)).observe(canvas); }
  // クイズ表示時・問題切替時にサイズを取り直して消す
  window.clearMemo=()=>{ fit(true); };
  fit(true);
}

function boot(){ setupCanvas(); renderHome(); initMemo(); }
if(document.readyState==='loading') window.addEventListener('DOMContentLoaded',boot); else boot();

})();
