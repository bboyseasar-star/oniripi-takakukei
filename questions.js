// questions.js ── 多角形の角マスター（中2 第4章 1節）
// 多角形の内角の和 180×(n-2)、外角の和 360°、正多角形の1つの内角・外角を反復。
// 答えは整数（角度°、または 何角形 の n）。図形は正多角形を Canvas に描画する。
'use strict';

const RNG = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

// n角形の漢数字（4〜12）
const KANJI = {3:'三',4:'四',5:'五',6:'六',7:'七',8:'八',9:'九',10:'十',11:'十一',12:'十二'};
const ngonName = n => (KANJI[n]||n) + '角形';
const regularNgonName = n => n===4 ? '正方形' : '正'+ngonName(n);

const interiorSum = n => 180*(n-2);          // 内角の和
const interiorOne = n => 180*(n-2)/n;        // 正n角形の1つの内角
const exteriorOne = n => 360/n;              // 正n角形の1つの外角

/* ===== 各タイプの問題を1問つくる ===== */

// 内角の和（一般のn角形）
function qInteriorSum(n){
  const ans = interiorSum(n);
  return {
    label: `下の ${ngonName(n)} の内角の和を求めなさい。`,
    fig: { type:'polygon', n, mark:'none' },
    answer: ans, unit:'°', answerText: ans+'°',
    reviewLabel: `${ngonName(n)}の内角の和`,
    hints: [
      `多角形は、1つの頂点から対角線をひくと <b>${n-2}個</b> の三角形に分けられるよ。（${n}−2＝${n-2}）`,
      `三角形の内角の和は <b>180°</b>。だから内角の和は \\(180°×(${n}-2)\\) で求められる。`,
      `\\(180°×${n-2}=${ans}°\\)　答えは <b>${ans}°</b>`
    ],
    solution: `\\(180°×(${n}-2)=180°×${n-2}=${ans}°\\)`
  };
}

// 正n角形の1つの内角
function qInteriorOne(n){
  const ans = interiorOne(n);
  const sum = interiorSum(n);
  const shape = regularNgonName(n);
  return {
    label: `下の ${shape} の、1つの内角の大きさを求めなさい。`,
    fig: { type:'polygon', n, mark:'interior' },
    answer: ans, unit:'°', answerText: ans+'°',
    reviewLabel: `${shape}の1つの内角`,
    hints: [
      `まず内角の和を出そう。\\(180°×(${n}-2)=${sum}°\\)`,
      `${shape} は ${n}個の角がすべて等しいから、${n}でわる。\\(${sum}°÷${n}\\)`,
      `\\(${sum}°÷${n}=${ans}°\\)　答えは <b>${ans}°</b>`
    ],
    solution: `内角の和 \\(180°×(${n}-2)=${sum}°\\)　1つ分は \\(${sum}÷${n}=${ans}°\\)`
  };
}

// 正n角形の1つの外角
function qExteriorOne(n){
  const ans = exteriorOne(n);
  const shape = regularNgonName(n);
  return {
    label: `下の ${shape} の、1つの外角の大きさを求めなさい。`,
    fig: { type:'polygon', n, mark:'exterior' },
    answer: ans, unit:'°', answerText: ans+'°',
    reviewLabel: `${shape}の1つの外角`,
    hints: [
      `1つの頂点では、内角と外角をたすと <b>180°</b> になるよ。`,
      `内角の和は \\(180°×(${n}-2)\\) だから、外角の和は \\(180°×${n}-180°×(${n}-2)=360°\\)。`,
      `${shape} は外角もすべて等しいから、360°を ${n}でわる。\\(360°÷${n}\\)`,
      `\\(360°÷${n}=${ans}°\\)　答えは <b>${ans}°</b>`
    ],
    solution: `外角の和は360°。${shape}だから \\(360°÷${n}=${ans}°\\)`
  };
}

// n角形の外角の和（いつでも360°）
function qExteriorSum(n){
  return {
    label: `下の ${ngonName(n)} の外角の和を求めなさい。`,
    fig: { type:'polygon', n, mark:'allext' },
    answer: 360, unit:'°', answerText:'360°',
    reviewLabel: `${ngonName(n)}の外角の和`,
    hints: [
      `各頂点で外角を1つずつとって、全部たすのが「外角の和」だよ。`,
      `各頂点で「内角＋外角＝180°」。${n}個分で \\(180°×${n}\\) になる。`,
      `内角の和は \\(180°×(${n}-2)\\)。だから外角の和は \\(180°×${n}-180°×(${n}-2)=360°\\)。答えは <b>360°</b>`
    ],
    solution: `外角の和 \\(=180°×${n}-180°×(${n}-2)=360°\\)`
  };
}

// 逆算：内角の和から何角形か
function qFromSum(n){
  const sum = interiorSum(n);
  return {
    label: `内角の和が ${sum}° である多角形は、何角形ですか。`,
    fig: null,
    answer: n, unit:'角形', answerText: `${n}角形（${ngonName(n)}）`,
    reviewLabel: `内角の和${sum}°→何角形`,
    hints: [
      `内角の和の公式は \\(180°×(n-2)\\)。これが ${sum}° になる n をさがそう。`,
      `\\(180×(n-2)=${sum}\\) → \\(n-2=${sum}÷180=${sum/180}\\) → \\(n=${sum/180}+2\\)`,
      `\\(n=${n}\\)　答えは <b>${ngonName(n)}</b>（${n}を入力）`
    ],
    solution: `\\(180×(n-2)=${sum}\\)　\\(n-2=${sum/180}\\)　\\(n=${n}\\)　→ ${ngonName(n)}`
  };
}

// 逆算：1つの外角から正何角形か
function qFromExt(n){
  const ext = exteriorOne(n);
  return {
    label: `1つの外角が ${ext}° である正多角形は、正何角形ですか。`,
    fig: null,
    answer: n, prefix:'正', unit:'角形', answerText: `正${n}角形（${regularNgonName(n)}）`,
    reviewLabel: `外角${ext}°→正何角形`,
    hints: [
      `外角の和は <b>360°</b>。正多角形は外角がすべて等しいよ。`,
      `（1つの外角）×（頂点の数）＝360° だから \\(${ext}×n=360\\) → \\(n=360÷${ext}\\)`,
      `\\(n=360÷${ext}=${n}\\)　答えは <b>${regularNgonName(n)}</b>（${n}を入力）`
    ],
    solution: `\\(360÷${ext}=${n}\\)　→ ${regularNgonName(n)}`
  };
}

// 逆算：1つの内角から正何角形か
function qFromInt(n){
  const inner = interiorOne(n);
  const ext = 180 - inner;
  return {
    label: `1つの内角が ${inner}° である正多角形は、正何角形ですか。`,
    fig: null,
    answer: n, prefix:'正', unit:'角形', answerText:`正${n}角形（${regularNgonName(n)}）`,
    reviewLabel: `内角${inner}°→正何角形`,
    hints: [
      `1つの内角と外角をたすと <b>180°</b>。まず外角を出そう。\\(180-${inner}=${ext}°\\)`,
      `外角の和は360°だから \\(n=360÷（1つの外角）=360÷${ext}\\)`,
      `\\(360÷${ext}=${n}\\)　答えは <b>${regularNgonName(n)}</b>（${n}を入力）`
    ],
    solution: `外角 \\(=180-${inner}=${ext}°\\)　\\(n=360÷${ext}=${n}\\)　→ ${regularNgonName(n)}`
  };
}

/* ===== セッション生成 ===== */
function generateSession(level, count){
  const out = [];
  if(level===1){
    // 内角の和（n=4〜10）
    const ns = shuffle([4,5,6,7,8,9,10]);
    for(let i=0;i<count;i++){ out.push(qInteriorSum(ns[i % ns.length])); }
  } else if(level===2){
    // 外角・正多角形（割り切れる n を使う）
    const divN = [4,5,6,8,9,10,12];        // 360 を割り切る（内角もきれい）
    const makers = [qInteriorOne, qExteriorOne];
    const used = new Set();
    for(let i=0;i<count;i++){
      // 同じ回に同じ問題（同じ型・同じ n）が2回出ないように選び直す
      let q, key, tries=0;
      do{
        if(i % 3 === 2){ const n=pick([4,5,6,7,8,9]); q=qExteriorSum(n); key='sum'+n; }   // 外角の和=360
        else { const mk=pick(makers), n=pick(divN); q=mk(n); key=mk.name+n; }
      }while(used.has(key) && ++tries<30);
      used.add(key); out.push(q);
    }
  } else {
    // 逆算・応用
    const divN = [5,6,8,9,10,12];
    const makers = [qFromSum, qFromExt, qFromInt];
    const used = new Set();
    for(let i=0;i<count;i++){
      const mk = makers[i % makers.length];
      let n, tries=0;
      do{ n=pick(divN); }while(used.has(mk.name+n) && ++tries<30); // 同じ問題を2回出さない
      used.add(mk.name+n); out.push(mk(n));
    }
  }
  return shuffle(out).slice(0,count);
}

/* ===== 図形描画（正多角形） ===== */
// ctx は HiDPI 変換済み。CANVAS論理サイズ S（正方形）。
function drawFigure(ctx, S, fig){
  ctx.clearRect(0,0,S,S);
  if(!fig || fig.type!=='polygon') return;
  const n = fig.n;
  const cx = S/2, cy = S/2 + (fig.mark==='exterior'||fig.mark==='allext'?6:0);
  const R = S*0.30;
  // 頂点（上を頂点に。多角形は時計回りに並べる）
  const start = -Math.PI/2;
  const verts = [];
  for(let i=0;i<n;i++){
    const a = start + i*2*Math.PI/n;
    verts.push({ x: cx + R*Math.cos(a), y: cy + R*Math.sin(a) });
  }
  // 塗り
  ctx.beginPath();
  verts.forEach((p,i)=> i? ctx.lineTo(p.x,p.y): ctx.moveTo(p.x,p.y));
  ctx.closePath();
  ctx.fillStyle = 'rgba(124,58,237,.07)';
  ctx.fill();
  ctx.strokeStyle = '#6d28d9'; ctx.lineWidth = 3; ctx.lineJoin='round';
  ctx.stroke();
  // 頂点の点
  ctx.fillStyle = '#6d28d9';
  verts.forEach(p=>{ ctx.beginPath(); ctx.arc(p.x,p.y,3.5,0,Math.PI*2); ctx.fill(); });

  // 内角マーク（頂点0に弧＋?）
  if(fig.mark==='interior'){
    markInterior(ctx, verts, 0);
  }
  // 外角マーク（頂点0の1辺を延長して外角の弧）
  if(fig.mark==='exterior'){
    markExterior(ctx, verts, 0);
  }
  // 外角の和：全頂点に小さな外角
  if(fig.mark==='allext'){
    for(let i=0;i<n;i++) markExterior(ctx, verts, i, true);
  }

  // 正多角形を問う図では、正四角形でなく「正方形」と表示する。
  if(!fig.hideN){
    ctx.fillStyle = '#6b6280'; ctx.font = '700 15px Outfit, sans-serif';
    const label = (fig.mark==='interior'||fig.mark==='exterior') ? regularNgonName(n) : ngonName(n);
    ctx.textAlign='center'; ctx.fillText(label, cx, S-14);
  }
}

function angleArc(ctx, V, A, B, radius, color){
  // 頂点Vで、VA→VB の内側の角に弧
  let a1 = Math.atan2(A.y-V.y, A.x-V.x);
  let a2 = Math.atan2(B.y-V.y, B.x-V.x);
  ctx.strokeStyle = color; ctx.lineWidth=2.5;
  ctx.beginPath();
  // 短いほうの弧を描く
  let d = a2 - a1;
  while(d <= -Math.PI) d += 2*Math.PI;
  while(d > Math.PI) d -= 2*Math.PI;
  ctx.arc(V.x, V.y, radius, a1, a1+d, d<0);
  ctx.stroke();
}

function markInterior(ctx, verts, i){
  const n = verts.length;
  const V = verts[i], A = verts[(i-1+n)%n], B = verts[(i+1)%n];
  angleArc(ctx, V, A, B, 22, '#dc2626');
  // ? ラベル（角の二等分方向）
  let a1 = Math.atan2(A.y-V.y, A.x-V.x);
  let a2 = Math.atan2(B.y-V.y, B.x-V.x);
  let d = a2-a1; while(d<=-Math.PI)d+=2*Math.PI; while(d>Math.PI)d-=2*Math.PI;
  const mid = a1 + d/2;
  ctx.fillStyle = '#dc2626'; ctx.font='700 18px Outfit, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('?', V.x + 38*Math.cos(mid), V.y + 38*Math.sin(mid));
  ctx.textBaseline='alphabetic';
}

function markExterior(ctx, verts, i, small){
  const n = verts.length;
  const V = verts[i], A = verts[(i-1+n)%n], B = verts[(i+1)%n];
  // 辺 A→V を延長した点 P
  const ux = V.x-A.x, uy = V.y-A.y, ul = Math.hypot(ux,uy)||1;
  const ext = small? 16 : (n>=10 ? 62 : 50);
  const P = { x: V.x + ux/ul*ext, y: V.y + uy/ul*ext };
  ctx.strokeStyle = '#e8590c'; ctx.lineWidth = small?2:3.5;
  ctx.setLineDash(small?[]:[4,3]);
  ctx.beginPath(); ctx.moveTo(V.x,V.y); ctx.lineTo(P.x,P.y); ctx.stroke();
  ctx.setLineDash([]);
  // 外角の弧（延長線 VP と 辺 VB のあいだ）
  angleArc(ctx, V, P, B, small?10:(n>=10?40:28), '#e8590c');
  if(!small){
    let a1 = Math.atan2(P.y-V.y, P.x-V.x);
    let a2 = Math.atan2(B.y-V.y, B.x-V.x);
    let d=a2-a1; while(d<=-Math.PI)d+=2*Math.PI; while(d>Math.PI)d-=2*Math.PI;
    const mid=a1+d/2;
    ctx.fillStyle='#e8590c'; ctx.font='700 20px Outfit, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    const lr = n>=10 ? 56 : 42;
    ctx.fillText('?', V.x+lr*Math.cos(mid), V.y+lr*Math.sin(mid));
    ctx.textBaseline='alphabetic';
  }
}
