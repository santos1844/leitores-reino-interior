(()=>{
const C=window.CONFIG||{};
const configured=!!(C.url&&C.key&&!/COLE_AQUI/.test(C.url+C.key));
const $=s=>document.querySelector(s),app=$('#app');
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SITE=C.site||location.origin;
const sb=configured?window.supabase.createClient(C.url,C.key):null;
const S={user:null,me:null,isG:false,indice:[],lidas:{},mode:'entrar',recovery:false,loaded:false,del:null,cap:'',lista:null,flash:''};
const mem={};const sget=(k,d)=>{try{const v=localStorage.getItem('ri:'+k);return v===null?d:JSON.parse(v)}catch(e){return k in mem?mem[k]:d}};
const sset=(k,v)=>{mem[k]=v;try{localStorage.setItem('ri:'+k,JSON.stringify(v))}catch(e){}};
const on=(s,f)=>{const el=$(s);if(el)el.onclick=f};
const first=n=>String(n||'').trim().split(/\s+/)[0];
function friendly(e){const m=String((e&&e.message)||e||'').toLowerCase();
 if(m.includes('database error saving')||m.includes('email_nao_liberado'))return 'Este e-mail ainda não foi liberado. Use o mesmo e-mail da sua compra ou fale com o Alberto.';
 if(m.includes('invalid login'))return 'E-mail ou senha incorretos.';
 if(m.includes('already registered')||m.includes('already been registered'))return 'Este e-mail já tem acesso. Use "Entrar" ou "Esqueci minha senha".';
 if(m.includes('password')&&(m.includes('6')||m.includes('short')||m.includes('weak')))return 'A senha precisa ter pelo menos 6 caracteres.';
 if(m.includes('rate limit')||m.includes('too many'))return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
 if(m.includes('not confirmed'))return 'Confirme seu e-mail pelo link que enviamos e depois entre.';
 if(m.includes('nao_autorizado'))return 'Sem permissão para esta ação.';
 const d=String((e&&e.message)||e||'').slice(0,140);return 'Não foi possível concluir. Tente novamente.'+(d?' (detalhe: '+d+')':'')}
const weekOf=d=>{if(!d)return 1;const t=new Date(d+'T00:00:00').getTime();return Math.min(16,Math.max(1,Math.floor((Date.now()-t)/6048e5)+1))};
const week=()=>S.isG?16:weekOf(S.me&&S.me.start_date);
const unlocked=s=>s.semana<=week();
const isDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)||/^\d{2}\/\d{2}\/\d{4}$/.test(x);
const iso=x=>/^\d{2}\//.test(x)?x.split('/').reverse().join('-'):x;
const isMail=x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
function parseLinhas(txt){const rows=[],bad=[];
 String(txt).split(/\r?\n/).forEach(l=>{l=l.trim();if(!l)return;let p=l.split(/[;,\t]/).map(x=>x.trim()).filter(Boolean);
  if(p.length===1){const m=l.match(/^(.*?)\s+(\S+@\S+)$/);p=m?[m[1].trim(),m[2]]:[l]}
  const iE=p.findIndex(isMail);if(iE<0){bad.push(l);return}
  const email=p[iE].toLowerCase(),rest=p.filter((_,i)=>i!==iE),d=rest.find(isDate),nome=rest.find(x=>!isDate(x))||email.split('@')[0];
  const r={nome,email};if(d)r.start_date=iso(d);rows.push(r)});return{rows,bad}}
function mensagem(c){return `Olá, ${first(c.nome)}! Aqui é o Alberto Mendonça. 🙏\n\nSua compra do livro *Quem Tem Paciência, Reina* foi confirmada, e eu fico muito grato pela confiança.\n\nPreparei um espaço pessoal para você acompanhar a jornada: leitura com um capítulo novo a cada semana, o seu Diário da Paciência e o livro em PDF e EPUB para baixar.\n\nPara entrar:\n1. Acesse ${SITE}\n2. Toque em *Criar meu acesso*\n3. Use este e-mail: ${c.email}\n4. Escolha a sua senha\n\nDepois é só entrar com e-mail e senha quando quiser. Quando terminar o primeiro capítulo, me conta o que mudou.\n\nUm abraço,\nAlberto Mendonça`}
// ---------- ações (dados)
const A={
 async login(e,p){const{error}=await sb.auth.signInWithPassword({email:e.trim().toLowerCase(),password:p});return error?friendly(error):null},
 async signup(e,p){const{data,error}=await sb.auth.signUp({email:e.trim().toLowerCase(),password:p,options:{emailRedirectTo:SITE}});if(error)return{err:friendly(error)};return{confirm:!(data&&data.session)}},
 async reset(e){const{error}=await sb.auth.resetPasswordForEmail(e.trim().toLowerCase(),{redirectTo:SITE});return error?friendly(error):null},
 async newPass(p){const{error}=await sb.auth.updateUser({password:p});return error?friendly(error):null},
 async logout(){await sb.auth.signOut()},
 async carregar(){const u=S.user.id;
  const[me,g,ind,le]=await Promise.all([sb.from('compradoras').select('nome,email,start_date').eq('user_id',u).maybeSingle(),sb.from('gestoras').select('user_id').eq('user_id',u).maybeSingle(),sb.from('secoes_indice').select('*').order('ordem'),sb.from('leituras').select('secao').eq('user_id',u)]);
  S.me=me.data||null;S.isG=!!(g.data);S.indice=ind.data||[];S.lidas={};(le.data||[]).forEach(r=>S.lidas[r.secao]=1)},
 async conteudo(id){const{data,error}=await sb.from('secoes_conteudo').select('html').eq('id',id).maybeSingle();return error?null:(data&&data.html)},
 async marcar(id){if(S.lidas[id]){await sb.from('leituras').delete().eq('user_id',S.user.id).eq('secao',id);delete S.lidas[id]}else{await sb.from('leituras').upsert({user_id:S.user.id,secao:id});S.lidas[id]=1}},
 async diarioLer(){const{data}=await sb.from('diario').select('*').order('criado_em',{ascending:false});return data||[]},
 async diarioSalvar(cap,campos){return sb.from('diario').insert({user_id:S.user.id,capitulo:cap||null,campos})},
 async diarioApagar(id){return sb.from('diario').delete().eq('id',id)},
 async cadastrar(txt){const{rows,bad}=parseLinhas(txt);if(!rows.length)return{novos:0,ja:0,bad};
  const{data,error}=await sb.from('compradoras').upsert(rows,{onConflict:'email',ignoreDuplicates:true}).select();
  if(error)return{err:friendly(error),bad};return{novos:(data||[]).length,ja:rows.length-(data||[]).length,bad,rows:data||[]}},
 async resumo(){const{data,error}=await sb.rpc('resumo_compradoras');if(error)throw error;return data||[]},
 async remover(id){return sb.from('compradoras').delete().eq('id',id)},
 async arquivo(nome,dl){const{data,error}=await sb.storage.from('livros').createSignedUrl(nome,120,dl?{download:true}:undefined);return error?null:data.signedUrl}
};
// ---------- telas
const ICON={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',book:'<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6v14h6z"/>',diario:'<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM9 8h6M9 12h6"/>',arq:'<path d="M12 3v12m0 0l-4-4m4 4l4-4M5 20h14"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',plus:'<path d="M12 5v14M5 12h14"/>'};
function tabs(cur){const nav=$('#tabs');if(!S.user||!S.loaded||(!S.me&&!S.isG)||S.recovery){nav.hidden=true;return}
 const T=S.isG?[['compradoras','Compradoras','users'],['cadastrar','Cadastrar','plus'],['inicio','Leitura','home'],['diario','Diário','diario'],['arquivos','Arquivos','arq']]:[['inicio','Início','home'],['ler','Ler','book'],['diario','Diário','diario'],['arquivos','Arquivos','arq']];
 nav.hidden=false;nav.innerHTML=T.map(([h,l,i])=>`<a href="#${h}" class="${cur===h?'on':''}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[i]}</svg>${l}</a>`).join('')}
function auth(){tabs('');const c=S.mode==='criar';
 app.innerHTML=`<div class="card auth"><h1>Reino Interior</h1><p class="small">Área do leitor · Quem tem paciência, reina</p>
 <div class="seg"><button id="m1" class="${c?'':'on'}">Entrar</button><button id="m2" class="${c?'on':''}">Criar meu acesso</button></div>
 <label for="em">E-mail ${c?'<small>(o mesmo da sua compra)</small>':''}</label><input id="em" type="email" autocomplete="email" inputmode="email">
 <label for="pw">${c?'Escolha uma senha':'Senha'}</label><input id="pw" type="password" autocomplete="${c?'new-password':'current-password'}">
 <p class="err" id="msg">${E(S.flash)}</p><p><button class="btn" id="go" style="width:100%">${c?'Criar meu acesso':'Entrar'}</button></p>
 ${c?'':'<p class="small"><a href="#" id="esq">Esqueci minha senha</a></p>'}</div>`;S.flash='';
 on('#m1',()=>{S.mode='entrar';auth()});on('#m2',()=>{S.mode='criar';auth()});
 const msg=t=>{const m=$('#msg');if(m)m.textContent=t};
 on('#go',async()=>{const e=$('#em').value,p=$('#pw').value;if(!isMail(e.trim())||p.length<6){msg('Informe um e-mail válido e uma senha de pelo menos 6 caracteres.');return}
  const b=$('#go');b.disabled=true;msg('');
  if(c){const r=await A.signup(e,p);b.disabled=false;if(r.err)msg(r.err);else if(r.confirm){S.mode='entrar';S.flash='Enviamos um e-mail para confirmar. Abra o link e depois entre aqui.';auth()}}
  else{const r=await A.login(e,p);b.disabled=false;if(r)msg(r)}});
 on('#esq',async ev=>{ev.preventDefault();const e=$('#em').value;if(!isMail(e.trim())){msg('Digite seu e-mail acima e toque de novo.');return}await A.reset(e);msg('Se este e-mail tiver acesso, você receberá um link para criar uma nova senha.')})}
function recovery(){tabs('');app.innerHTML=`<div class="card auth"><h1>Nova senha</h1><label for="pw">Escolha a nova senha</label><input id="pw" type="password" autocomplete="new-password"><p class="err" id="msg"></p><p><button class="btn" id="go" style="width:100%">Salvar senha</button></p></div>`;
 on('#go',async()=>{const p=$('#pw').value;if(p.length<6){$('#msg').textContent='A senha precisa ter pelo menos 6 caracteres.';return}const r=await A.newPass(p);if(r)$('#msg').textContent=r;else{S.recovery=false;S.flash='';location.hash='#inicio';route()}})}
function semAcesso(){tabs('');app.innerHTML=`<div class="card"><h2>Acesso não encontrado</h2><p>Este e-mail não está liberado para o livro. Fale com o Alberto para conferir o e-mail usado na compra.</p></div>`}
function row(s){const r=S.lidas[s.id],num=s.num?s.num:'•';
 if(!unlocked(s))return`<div class="row locked"><div class="n">${num}</div><div class="t">${E(s.titulo)}</div><div class="s">Libera na semana ${s.semana}</div></div>`;
 return`<a class="row${r?' done':''}" href="#${s.id}"><div class="n">${r?'✓':num}</div><div class="t">${E(s.titulo)}</div><div class="s">${r?'Lido':'Abrir'}</div></a>`}
const list=g=>S.indice.filter(s=>s.grupo===g).map(row).join('');
function home(){tabs('inicio');const w=week(),last=sget('last',null),nxt=S.indice.find(s=>s.id===last&&unlocked(s))||S.indice.find(s=>unlocked(s)&&!S.lidas[s.id])||S.indice[0];
 app.innerHTML=`<div class="hero"><img src="capa.jpg" alt="Capa do livro"><div><h1>Quem tem paciência, reina</h1><p>Semana ${w} de 16</p></div></div><div class="bar"><i style="width:${w/16*100}%"></i></div><p class="small">Um capítulo novo é liberado a cada semana, para você ir no seu ritmo.</p>
 ${nxt?`<a class="cont" href="#${nxt.id}"><small>${last?'Continuar de onde parou':'Comece por aqui'}</small><b>${E(nxt.titulo)}</b></a>`:''}
 <h2 class="sec">Para começar</h2>${list('inicio')}<h2 class="sec">A jornada de 16 semanas</h2>${list('jornada')}<h2 class="sec">Fechamento e apêndices</h2>${list('final')}`}
async function reader(s){tabs('ler');const i=S.indice.indexOf(s),prev=S.indice.slice(0,i).reverse().find(unlocked),next=S.indice.slice(i+1).find(unlocked);sset('last',s.id);
 app.innerHTML=`<div class="tools"><a class="btn ghost sm" href="#inicio">← Voltar</a><button id="fm">A−</button><button id="fp">A+</button><button id="th">Tema</button></div><article class="reader" id="rd"><p class="small">Carregando…</p></article>
 <div class="card" style="margin-top:22px"><button class="btn" id="mk">${S.lidas[s.id]?'Lido ✓ (desmarcar)':'Marcar como lido'}</button> <a class="btn ghost" href="#diario" id="tod">Registrar no Diário</a></div>
 <div class="nav2">${prev?`<a class="btn ghost" href="#${prev.id}">← Anterior</a>`:'<span></span>'}${next?`<a class="btn" href="#${next.id}">Próximo →</a>`:''}</div>`;
 const fs=()=>{const r=$('#rd');if(r)r.style.setProperty('--fs',sget('fs',18)+'px')};fs();
 on('#fm',()=>{sset('fs',Math.max(14,sget('fs',18)-1));fs()});on('#fp',()=>{sset('fs',Math.min(28,sget('fs',18)+1));fs()});
 on('#th',()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme==='dark'?'light':'dark'});
 on('#mk',async()=>{await A.marcar(s.id);reader(s)});on('#tod',()=>{S.cap=s.id});
 const h=await A.conteudo(s.id);const r=$('#rd');if(r)r.innerHTML=h||'<p>Este conteúdo ainda não foi liberado.</p>'}
async function diario(){tabs('diario');const en=await A.diarioLer(),caps=S.indice.filter(s=>s.num&&unlocked(s));
 app.innerHTML=`<h1>Meu Diário da Paciência</h1><p class="small">Só você lê o que escreve aqui. Ele fica guardado na sua conta e acompanha você em qualquer aparelho.</p>
 <div class="card"><label>Capítulo <small>(opcional)</small></label><select class="f" id="dc"><option value="">Sem capítulo</option>${caps.map(c=>`<option value="${c.id}"${S.cap===c.id?' selected':''}>${E(c.titulo)}</option>`).join('')}</select>
 <label>Situação <small>o que aconteceu?</small></label><textarea id="d1"></textarea><label>Gatilho <small>o que disparou a impaciência?</small></label><textarea id="d2"></textarea>
 <label>Reação <small>o que senti, pensei e fiz?</small></label><textarea id="d3"></textarea><label>Resposta paciente <small>o que eu poderia ter feito?</small></label><textarea id="d4"></textarea>
 <label>Aprendizado <small>o que levo daqui?</small></label><textarea id="d5"></textarea><label>Gratidão <small>três motivos de hoje</small></label><textarea id="d6"></textarea>
 <p><button class="btn" id="sv">Salvar registro</button></p><p class="err" id="msg"></p></div>
 <h2 class="sec">Registros (${en.length})</h2>${en.length?'':'<p class="small">Nenhum registro ainda.</p>'}
 ${en.map(e=>{const f=e.campos||{};const cp=S.indice.find(x=>x.id===e.capitulo);return`<div class="card entry"><h3>${E(new Date(e.criado_em).toLocaleDateString('pt-BR'))}${cp?' · '+E(cp.titulo):''}</h3>${['Situação','Gatilho','Reação','Resposta paciente','Aprendizado','Gratidão'].map(n=>f[n]?`<p><b>${n}:</b> ${E(f[n])}</p>`:'').join('')}<button class="btn ghost sm" data-del="${e.id}">${S.del===e.id?'Confirmar exclusão':'Apagar'}</button></div>`}).join('')}`;
 on('#sv',async()=>{const N=['Situação','Gatilho','Reação','Resposta paciente','Aprendizado','Gratidão'],campos={};N.forEach((n,i)=>{const v=$('#d'+(i+1)).value.trim();if(v)campos[n]=v});
  if(!Object.keys(campos).length){$('#msg').textContent='Escreva pelo menos um campo para salvar.';return}
  const{error}=await A.diarioSalvar($('#dc').value,campos);if(error){$('#msg').textContent=friendly(error);return}S.cap='';diario()});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(S.del===b.dataset.del){await A.diarioApagar(b.dataset.del);S.del=null}else S.del=b.dataset.del;diario()})}

// ---------- exemplar personalizado (nome na dedicatória)
async function dedicatoriaPNG(nome){
 try{await Promise.all(['600 40px "Cormorant Garamond"','italic 500 20px "Cormorant Garamond"','500 12px Inter'].map(f=>document.fonts.load(f)))}catch(e){}
 const K=3,PW=396.85,PH=595.28,c=document.createElement('canvas');c.width=Math.round(PW*K);c.height=Math.round(PH*K);const x=c.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.textAlign='center';x.textBaseline='alphabetic';
 const serif='"Cormorant Garamond",Georgia,serif',mid=c.width/2;
 x.fillStyle='#9a8a65';x.font='500 '+(6.5*K)+'px Inter,sans-serif';x.textAlign='left';
 const lab='ESTE EXEMPLAR É DE',sp=1.9*K;let w=0;for(const ch of lab)w+=x.measureText(ch).width+sp;let px=mid-(w-sp)/2;for(const ch of lab){x.fillText(ch,px,201.9*K);px+=x.measureText(ch).width+sp}
 x.textAlign='center';let fs=34*K;const max=(PW-113.4)*K;x.font='600 '+fs+'px '+serif;while(x.measureText(nome).width>max&&fs>14*K){fs-=K;x.font='600 '+fs+'px '+serif}
 x.fillStyle='#0e1a2b';x.fillText(nome,mid,243.9*K);
 x.strokeStyle='#c9a55a';x.lineWidth=.8*K;x.beginPath();x.moveTo(mid-20*K,267.9*K);x.lineTo(mid+20*K,267.9*K);x.stroke();
 x.fillStyle='#0e1a2b';x.font='italic 500 '+(12.5*K)+'px '+serif;['Obrigado pela confiança.','Que estas dezesseis semanas sejam o começo','de um reinado interior.'].forEach((l,i)=>x.fillText(l,mid,(295.9+i*15)*K));
 x.fillStyle='#c9a55a';x.font='600 '+(14*K)+'px '+serif;x.fillText('Alberto Mendonça',mid,371.9*K);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));return new Uint8Array(await blob.arrayBuffer())}
async function pdfPersonalizado(buf,nome){const{PDFDocument}=window.PDFLib,doc=await PDFDocument.load(buf),img=await doc.embedPng(await dedicatoriaPNG(nome)),sz=doc.getPage(1).getSize();
 doc.removePage(1);const pg=doc.insertPage(1,[sz.width,sz.height]);pg.drawImage(img,{x:0,y:0,width:sz.width,height:sz.height});return doc.save()}
async function epubPersonalizado(buf,nome){const z=await window.JSZip.loadAsync(buf),p='OEBPS/text/dedicatoria.xhtml',f=z.file(p);if(!f)return buf;
 z.file(p,(await f.async('string')).replace(/__NOME__/g,E(nome)));z.file('mimetype','application/epub+zip',{compression:'STORE'});
 return z.generateAsync({type:'arraybuffer',mimeType:'application/epub+zip',compression:'DEFLATE'})}
async function baixar(arq){const nome=S.me&&S.me.nome,pdf=/\.pdf$/.test(arq);
 if(nome&&window.PDFLib&&window.JSZip){try{const url=await A.arquivo(arq,false),buf=await (await fetch(url)).arrayBuffer(),out=pdf?await pdfPersonalizado(buf,nome):await epubPersonalizado(buf,nome);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:pdf?'application/pdf':'application/epub+zip'}));a.download='Quem_Tem_Paciencia_Reina_'+nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_')+(pdf?'.pdf':'.epub');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true}catch(e){}}
 const u=await A.arquivo(arq,true);if(u){location.href=u;return true}return false}
function arquivos(){tabs('arquivos');app.innerHTML=`<h1>Meus arquivos</h1><p class="small">Além de ler aqui, você leva o livro com você, com o seu nome na dedicatória.</p>
 <div class="card"><h3>Livro em PDF</h3><p class="small">Ideal para ler no computador ou imprimir.</p><button class="btn" data-f="Quem_Tem_Paciencia_Reina.pdf">Baixar PDF</button></div>
 <div class="card"><h3>Livro em EPUB</h3><p class="small">Para o app Livros (iPhone) ou Google Play Books (Android).</p><button class="btn" data-f="Quem_Tem_Paciencia_Reina.epub">Baixar EPUB</button></div><p class="err" id="msg"></p>`;
 app.querySelectorAll('[data-f]').forEach(b=>b.onclick=async()=>{const t=b.textContent;b.disabled=true;b.textContent='Preparando…';const ok=await baixar(b.dataset.f);b.disabled=false;b.textContent=t;if(!ok)$('#msg').textContent='O arquivo ainda não está disponível. Fale com o Alberto.'})}
function ler(){tabs('ler');app.innerHTML='<h1>Ler</h1>'+list('inicio')+list('jornada')+list('final')}
function cadastrar(res){tabs('cadastrar');
 app.innerHTML=`<h1>Cadastrar compradoras</h1><p class="small">Cole uma pessoa por linha: <b>nome, e-mail</b>. Se quiser, acrescente a data de início (dd/mm/aaaa) ao final. Só quem estiver na lista consegue criar acesso.</p>
 <div class="card"><textarea id="tx" rows="6" placeholder="Maria Souza, maria@email.com&#10;João Lima, joao@email.com, 15/12/2026"></textarea><p><button class="btn" id="ad">Adicionar à lista</button></p><p class="${res&&res.err?'err':'ok'}" id="msg">${res?E(res.err||`${res.novos} adicionada(s)${res.ja?`, ${res.ja} já estava(m) na lista`:''}${res.bad&&res.bad.length?`. Não entendi: ${res.bad.join(' | ')}`:''}.`):''}</p></div>
 ${res&&res.rows&&res.rows.length?`<h2 class="sec">Mensagens de boas-vindas</h2>${res.rows.map((c,i)=>`<div class="card"><b>${E(c.nome)}</b> <span class="small">${E(c.email)}</span><p><button class="btn sm" data-cp="${i}">Copiar mensagem</button></p></div>`).join('')}`:''}`;
 on('#ad',async()=>{const b=$('#ad');b.disabled=true;const r=await A.cadastrar($('#tx').value);cadastrar(r)});
 app.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>copiar(mensagem(res.rows[+b.dataset.cp]),b))}
async function copiar(t,b){try{await navigator.clipboard.writeText(t);b.textContent='Copiado ✓'}catch(e){const a=document.createElement('textarea');a.value=t;a.rows=8;b.parentNode.appendChild(a);a.select();b.textContent='Selecione e copie o texto'}}
async function compradoras(){tabs('compradoras');app.innerHTML='<h1>Compradoras</h1><p class="small">Carregando…</p>';
 let l;try{l=await A.resumo()}catch(e){app.innerHTML=`<h1>Compradoras</h1><p class="err">${E(friendly(e))}</p>`;return}S.lista=l;
 app.innerHTML=`<h1>Compradoras (${l.length})</h1><p class="small">Quem já criou acesso, em que semana está e quantas seções leu. O diário de cada pessoa é privado.</p>
 <div class="card scroll"><table class="tbl"><thead><tr><th>Nome</th><th>Acesso</th><th>Semana</th><th>Lidas</th><th></th></tr></thead><tbody>${l.map((c,i)=>`<tr><td><b>${E(c.nome)}</b><br><span class="small">${E(c.email)}</span></td><td><span class="tag${c.criou_acesso?' g':''}">${c.criou_acesso?'Criou':'Aguardando'}</span></td><td>${c.semana}</td><td>${c.lidos}</td><td><button class="btn ghost sm" data-m="${i}">Mensagem</button> <button class="btn ghost sm" data-r="${c.id}">${S.del===c.id?'Confirmar':'Remover'}</button></td></tr>`).join('')}</tbody></table></div>${l.length?'':'<p class="small">Nenhuma compradora cadastrada ainda. Use a aba Cadastrar.</p>'}`;
 app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>copiar(mensagem(l[+b.dataset.m]),b));
 app.querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{if(S.del===b.dataset.r){await A.remover(b.dataset.r);S.del=null}else S.del=b.dataset.r;compradoras()})}
function route(){if(!configured){app.innerHTML='<div class="card"><h2>Falta configurar</h2><p>Abra o arquivo <b>config.js</b> e preencha a URL e a chave pública do Supabase.</p></div>';return}
 window.scrollTo(0,0);$('#who').textContent=S.me?'Olá, '+first(S.me.nome):(S.isG?'Gestora':'');$('#sair').hidden=!S.user;
 if(S.recovery)return recovery();if(!S.user)return auth();if(!S.loaded){app.innerHTML='<p class="small">Carregando…</p>';return}
 if(!S.me&&!S.isG)return semAcesso();
 let h=location.hash.slice(1);if(/access_token|type=|error/.test(h))h='';
 if(S.isG){if(!h)h='compradoras';if(h==='compradoras')return compradoras();if(h==='cadastrar')return cadastrar()}
 if(h==='diario')return diario();if(h==='arquivos')return arquivos();if(h==='ler')return ler();
 const s=S.indice.find(x=>x.id===h);if(s&&unlocked(s))return reader(s);home()}
async function load(){S.loaded=false;route();if(!S.user){return}try{await A.carregar()}catch(e){}S.loaded=true;route()}
if(sb){$('#sair').onclick=()=>A.logout();
 sb.auth.onAuthStateChange((ev,sess)=>{if(ev==='INITIAL_SESSION'||ev==='TOKEN_REFRESHED')return;if(ev==='PASSWORD_RECOVERY')S.recovery=true;
  S.user=sess?sess.user:null;if(!S.user){Object.assign(S,{me:null,isG:false,indice:[],lidas:{},recovery:false,loaded:false})}load()});
 sb.auth.getSession().then(({data})=>{S.user=data.session?data.session.user:null;load()});addEventListener('hashchange',()=>{if(S.loaded||!S.user)route()})}
else route();
window.RI={A,S,baixar,parseLinhas,mensagem,weekOf,friendly,route,load};
})();
