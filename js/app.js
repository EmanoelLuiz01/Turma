// Lógica do app: login, telas, pontos, ranking e diálogos
let db;try{db=JSON.parse(localStorage.getItem(KEY))||seed()}catch(e){db=seed()}
let tab_='home',screen=null,selectedStudent=null,confirmDelete=null,confirmDeleteStudent=null,confirmRemove=null,lastEntry=null,lockedUntil=0,toastTimer=null;
function save(){localStorage.setItem(KEY,JSON.stringify(db))}
function toast(m,undo){let t=document.getElementById('toast');
 t.innerHTML='<span>'+esc(m)+'</span>'+(undo?'<button onclick="undoLast()">Desfazer</button>':'');
 t.style.display='flex';clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>t.style.display='none',undo?6000:3000)}
function undoLast(){if(!lastEntry)return;
 let i=db.history.indexOf(lastEntry);if(i>=0)db.history.splice(i,1);
 lastEntry=null;save();render();toast('Desfeito.')}
function esc(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function total(id){return db.history.filter(h=>h.studentId===id).reduce((a,h)=>a+h.points,0)}
function me(){return db.users.find(u=>u.user===db.session)}
function authTab(t){
 loginForm.classList.toggle('hidden',t!=='login');
 regForm.classList.toggle('hidden',t!=='reg');
 segLogin.classList.toggle('on',t==='login');
 segReg.classList.toggle('on',t==='reg');}
function go(t){tab_=t;screen=null;selectedStudent=null;confirmDelete=null;confirmDeleteStudent=null;confirmRemove=null;render();window.scrollTo(0,0)}
function demo(r){db.session=r;save();go('home')}
function login(){let u=loginUser.value.trim().toLowerCase(),p=loginPass.value;
 if(!db.users.some(x=>x.user===u&&x.pass===p))return toast('Usuário ou senha não conferem.');
 db.session=u;save();go('home');}
function register(){let name=regName.value.trim(),user=regUser.value.trim().toLowerCase(),
 pass=regPass.value,role=regRole.value;
 if(!name||!user||!pass)return toast('Preencha nome, usuário e senha.');
 if(db.users.some(x=>x.user===user))return toast('Esse usuário já existe.');
 db.users.push({name,user,pass,role});
 if(role==='aluno'&&!db.students.some(s=>s.name.toLowerCase()===name.toLowerCase()))
  db.students.push({id:db.nextId++,name});
 db.session=user;save();go('home');toast('Conta criada.');}
function logout(){db.session=null;save();go('home')}
function openScreen(s){screen=s;render()}
function back(){screen=null;render()}
function openDialog(id){selectedStudent=id;render()}
function closeDialog(){selectedStudent=null;confirmDelete=null;confirmDeleteStudent=null;confirmRemove=null;render()}
function askDeleteStudent(id){confirmDeleteStudent=id;render()}
function deleteStudent(){let s=db.students.find(x=>x.id===confirmDeleteStudent);
 db.students=db.students.filter(x=>x.id!==confirmDeleteStudent);
 db.history=db.history.filter(h=>h.studentId!==confirmDeleteStudent);
 confirmDeleteStudent=null;selectedStudent=null;save();render();
 toast('Aluno excluído: '+(s?s.name:''));}
function give(aid){
 if(Date.now()<lockedUntil)return toast('Calma — toque duplo bloqueado.');
 lockedUntil=Date.now()+1000;
 let s=db.students.find(x=>x.id===selectedStudent),
 a=db.actions.find(x=>x.id===aid);
 lastEntry={studentId:s.id,points:a.points,reason:a.name,
  date:new Date().toLocaleDateString('pt-BR')};
 db.history.unshift(lastEntry);
 save();render();toast('+'+a.points+' pontos para '+s.name+' ('+total(s.id)+')',true);}
function removePts(){let s=db.students.find(x=>x.id===selectedStudent),
 p=parseInt(document.getElementById('rmP').value);
 if(isNaN(p)||p<=0)return toast('Informe uma quantidade maior que zero.');
 if(p>total(s.id))return toast(s.name+' só tem '+total(s.id)+' pontos — não dá pra retirar '+p+'.');
 let reason=document.getElementById('rmR').value.trim()||'Retirada de pontos';
 if(p>20){confirmRemove={points:p,reason};render();return}
 doRemove(p,reason);}
function doRemove(p,reason){let s=db.students.find(x=>x.id===selectedStudent);
 lastEntry={studentId:s.id,points:-p,reason,
  date:new Date().toLocaleDateString('pt-BR')};
 db.history.unshift(lastEntry);confirmRemove=null;
 save();render();toast('-'+p+' pontos de '+s.name+' ('+total(s.id)+')',true);}
function confirmRemovePts(){if(confirmRemove)doRemove(confirmRemove.points,confirmRemove.reason)}
function cancelRemove(){confirmRemove=null;render()}
function addStudent(){let n=document.getElementById('stN').value.trim();
 if(!n)return toast('Digite o nome do aluno.');
 if(db.students.some(s=>s.name.toLowerCase()===n.toLowerCase()))return toast('Aluno já está na turma.');
 db.students.push({id:db.nextId++,name:n});screen=null;save();render();toast(n+' entrou na turma.');}
function addAction(){let n=document.getElementById('acN').value.trim(),
 p=parseInt(document.getElementById('acP').value);
 if(!n||isNaN(p))return toast('Digite o tipo de ponto e a quantidade.');
 if(p<1||p>100)return toast('Os pontos devem ficar entre 1 e 100.');
 db.actions.push({id:db.nextId++,name:n,points:p});save();render();toast('Tipo de ponto criado.');}
function askDelete(id){confirmDelete=id;render()}
function deleteAction(){let a=db.actions.find(x=>x.id===confirmDelete);
 db.actions=db.actions.filter(x=>x.id!==confirmDelete);confirmDelete=null;save();render();
 toast('Tipo de ponto excluído: '+(a?a.name:''));}
function addReward(){let n=document.getElementById('rwN').value.trim(),
 c=parseInt(document.getElementById('rwC').value);
 if(!n||isNaN(c))return toast('Digite a recompensa e o custo.');
 db.rewards.push({id:db.nextId++,name:n,cost:c});save();render();}
function saveClass(){db.className=document.getElementById('clN').value.trim()||db.className;
 save();render();toast('Turma salva.');}
function resetDemo(){let s=db.session;db=seed();db.session=s;save();go('home');toast('Demonstração restaurada.')}
function item(l,r,sub,click){return '<div class="item" '+(click?'onclick="'+click+'" style="cursor:pointer"':'')+
 '><span>'+l+(sub?'<small>'+sub+'</small>':'')+'</span><span class="pts">'+r+'</span></div>'}
function initials(name){return name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}
function rankHTML(){
 let r=[...db.students].sort((a,b)=>total(b.id)-total(a.id));
 if(!r.length)return '<p>Nenhum aluno ainda.</p>';
 let max=Math.max(total(r[0].id),1),html='';
 if(r.length>=3){
  let order=[{s:r[1],pos:2,cls:'second'},{s:r[0],pos:1,cls:'first'},{s:r[2],pos:3,cls:'third'}];
  html+='<div class="podium">'+order.map(o=>
   '<div>'+(o.pos===1?'<div class="crown">👑</div>':'')+
   '<div class="avatar'+(o.pos===1?' first':'')+'">'+initials(o.s.name)+'</div>'+
   '<div class="podium-name">'+esc(o.s.name)+'</div>'+
   '<div class="podium-points">'+total(o.s.id)+' pontos</div>'+
   '<div class="podium-block '+o.cls+'">'+o.pos+'</div></div>').join('')+'</div>';
 }
 html+=r.map((s,i)=>
  '<div class="rank-row"><span class="rank-pos">'+(i+1)+'º</span>'+
  '<span class="rank-avatar">'+initials(s.name)+'</span>'+
  '<span class="rank-info"><span class="rank-name'+(i===0?' first':'')+'">'+esc(s.name)+'</span>'+
  '<span class="rank-bar"><span style="width:'+Math.round(total(s.id)/max*100)+'%"></span></span></span>'+
  '<b class="rank-points">'+total(s.id)+'</b></div>').join('');
 return html;
}
function backBtn(title){return '<button class="back" onclick="back()">‹ Voltar</button>'+
 '<h2 style="font-size:20px;margin-top:8px">'+title+'</h2>'}
function render(){
 let m=me();
 auth.classList.toggle('hidden',!!m);
 app.classList.toggle('hidden',!m);
 nav.classList.toggle('hidden',!m);
 logoutBtn.classList.toggle('hidden',!m);
 subtitle.textContent=m?db.className:'EBD — Escola Bíblica Dominical';
 if(!m){dialog.innerHTML='';return}
 let tabs=m.role==='professor'
  ?[['home','⌂','Início'],['ranking','☰','Ranking'],['points','＋','Pontos'],['class','◎','Turma'],['more','○','Conta']]
  :[['home','⌂','Início'],['ranking','☰','Ranking'],['more','○','Conta']];
 if(!tabs.some(t=>t[0]===tab_))tab_='home';
 nav.innerHTML=tabs.map(t=>'<button class="'+(tab_===t[0]?'on':'')+'" onclick="go(\''+t[0]+'\')"><i>'+t[1]+'</i>'+t[2]+'</button>').join('');
 let html='';
 if(tab_==='home'){
  html+='<div class="soon"><b>Em breve...</b><p>Estamos preparando esta tela.</p></div>';
 }
 if(tab_==='ranking'){html+='<h2>Ranking</h2>'+rankHTML();}
 if(tab_==='points'){
  html+='<h2>Tipos de ponto</h2>'+(db.actions.length?db.actions.map(a=>
   '<div class="item"><span style="flex:1">'+esc(a.name)+'</span><span class="pts">+'+a.points+'</span>'+
   '<button class="circle del" aria-label="Excluir tipo de ponto" onclick="askDelete('+a.id+')">×</button></div>').join('')
   :'<p>Nenhum tipo de ponto ainda.</p>')+
   '<h2>Criar tipo de ponto</h2>'+
   '<label>Nome</label><input id="acN" placeholder="Ex.: Trouxe a Bíblia">'+
   '<label>Pontos</label><input id="acP" type="number" placeholder="0">'+
   '<button onclick="addAction()">Criar</button>'+
   '<p>Para dar o ponto, toque no + do aluno na aba Turma.</p>';
 }
 if(tab_==='class'){
  if(!screen){
   html+='<div class="class-layout"><div class="class-list"><h2>Alunos</h2>'+db.students.map(s=>
    '<div class="item student-row'+(selectedStudent===s.id?' selected':'')+'" onclick="openDialog('+s.id+')"><span style="flex:1">'+esc(s.name)+'</span>'+
    '<button class="circle" aria-label="Adicionar ponto">+</button></div>').join('')+
    '<button class="ghost" onclick="openScreen(\'addstudent\')">Adicionar aluno</button></div>';
   if(selectedStudent){
    let s=db.students.find(x=>x.id===selectedStudent);
    if(s)html+='<aside class="side-panel">'+
     '<div class="sheet-head" style="margin-top:18px"><b>'+esc(s.name)+'</b><button class="close" onclick="closeDialog()">×</button></div>'+
     '<div class="panel-points">'+total(s.id)+'</div><p style="margin:0">pontos acumulados</p>'+
     '<h2>Adicionar ponto</h2>'+
     db.actions.map(x=>'<div class="point-row"><span>'+esc(x.name)+'</span><b>+'+x.points+'</b>'+
      '<button class="add-point-btn" onclick="give('+x.id+')">Adicionar</button></div>').join('')+
     '<h2>Retirar pontos</h2><label>Quantidade (máx. '+total(s.id)+')</label><input id="rmP" type="number" min="1" max="'+total(s.id)+'" placeholder="0">'+
     '<label>Motivo</label><input id="rmR" placeholder="Motivo">'+
     '<button class="ghost" onclick="removePts()">Retirar pontos</button>'+
     '<h2>Últimos pontos</h2>'+
     (db.history.filter(h=>h.studentId===s.id).slice(0,4).map(h=>item(esc(h.reason),(h.points>0?'+':'')+h.points,esc(h.date))).join('')||'<p>Nenhum ainda.</p>')+
     '<button class="link" style="display:block;margin:18px auto 0;color:#dc2626;font-size:15px" onclick="askDeleteStudent('+s.id+')">Excluir aluno</button></aside>';
   }
   html+='</div>';
  }
  if(screen==='addstudent'){
   html+=backBtn('Adicionar aluno')+
    '<label>Nome completo</label><input id="stN" placeholder="Nome do aluno">'+
    '<button onclick="addStudent()">Adicionar</button>';
  }
 }
 if(tab_==='more'){
  if(!screen){
   html+='<h2>Conta</h2>'+item(esc(m.name),'',(m.role==='professor'?'Professor':'Aluno')+' • '+esc(db.className));
   if(m.role==='professor')html+=
    item('Recompensas',db.rewards.length+' ›','','openScreen(\'rewards\')')+
    item('Nome da turma','›',esc(db.className),'openScreen(\'classname\')');
   html+='<button class="ghost" onclick="resetDemo()">Restaurar demonstração</button>'+
    '<button class="ghost" onclick="logout()">Sair</button>'+
    '<p>Turma Pontos — versão de teste.<br>Próxima etapa: sincronizar com Supabase.</p>';
  }
  if(screen==='rewards'){
   html+=backBtn('Recompensas')+
    '<label>Nova recompensa</label><input id="rwN" placeholder="Ex.: Brinde surpresa">'+
    '<label>Custo em pontos</label><input id="rwC" type="number" placeholder="0">'+
    '<button onclick="addReward()">Adicionar</button>'+
    db.rewards.map(r=>item(esc(r.name),r.cost+' pts')).join('');
  }
  if(screen==='classname'){
   html+=backBtn('Nome da turma')+
    '<label>Nome</label><input id="clN" value="'+esc(db.className)+'">'+
    '<button onclick="saveClass()">Salvar</button>';
  }
 }
 app.innerHTML=html;
 if(confirmRemove){
  let s=db.students.find(x=>x.id===selectedStudent);
  dialog.innerHTML='<div class="overlay"><div class="sheet">'+
   '<div class="sheet-head"><b>Retirar '+confirmRemove.points+' pontos?</b></div>'+
   '<p>É um valor alto. '+esc(s?s.name:'')+' ficaria com '+(total(selectedStudent)-confirmRemove.points)+' pontos.</p>'+
   '<button class="danger" onclick="confirmRemovePts()">Retirar</button>'+
   '<button class="ghost" onclick="cancelRemove()">Cancelar</button></div></div>';
 }else if(confirmDeleteStudent){
  let s=db.students.find(x=>x.id===confirmDeleteStudent);
  dialog.innerHTML='<div class="overlay"><div class="sheet">'+
   '<div class="sheet-head"><b>Excluir aluno?</b></div>'+
   '<p>'+esc(s?s.name:'')+' vai sair da turma e perder os '+total(confirmDeleteStudent)+' pontos acumulados. Isso não dá pra desfazer.</p>'+
   '<button class="danger" onclick="deleteStudent()">Excluir</button>'+
   '<button class="ghost" onclick="closeDialog()">Cancelar</button></div></div>';
 }else if(confirmDelete){
  let a=db.actions.find(x=>x.id===confirmDelete);
  dialog.innerHTML='<div class="overlay"><div class="sheet">'+
   '<div class="sheet-head"><b>Excluir tipo de ponto?</b></div>'+
   '<p>"'+esc(a?a.name:'')+'" (+'+(a?a.points:0)+') vai sair da lista. Os pontos que os alunos já ganharam com ele continuam valendo.</p>'+
   '<button class="danger" onclick="deleteAction()">Excluir</button>'+
   '<button class="ghost" onclick="closeDialog()">Cancelar</button></div></div>';
 }else{dialog.innerHTML=''}
}
save();render();