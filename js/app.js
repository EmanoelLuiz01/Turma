// Turma Pontos — versão conectada ao Supabase
// Login, telas, pontos, ranking e diálogos. Os dados vivem no banco,
// então professor e alunos veem os mesmos pontos em qualquer aparelho.
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

let profile = null;      // {id, name, role}
let klass = null;        // {id, name, code, owner_id}
let students = [], actions = [], history = [], teachers = [], myClasses = [], createdClass = null;
let avatars = {};   // user_id -> endereço da foto de perfil
let tab_ = 'home', screen = null, selectedStudent = null;
let confirmDelete = null, confirmDeleteStudent = null, confirmRemove = null;
let lastEntryId = null, lockedUntil = 0, toastTimer = null, busy = false;
// Administração (super usuário)
let adminClasses = [], adminStudents = [], adminTeachers = [], adminProfiles = [],
    adminActions = [], adminHistory = [], adminUsers = [], adminClassId = null,
    confirmAdmin = null;

const $ = id => document.getElementById(id);
function esc(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function total(id){return history.filter(h=>h.student_id===id).reduce((a,h)=>a+h.points,0)}
function fmtDate(iso){try{return new Date(iso).toLocaleDateString('pt-BR')}catch(e){return ''}}

function toast(m,undo){
  let t=$('toast');
  t.innerHTML='<span>'+esc(m)+'</span>'+(undo?'<button onclick="undoLast()">Desfazer</button>':'');
  t.style.display='flex';clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.style.display='none',undo?6000:3500);
}
function erro(e,padrao){
  let m=(e&&e.message)||'';
  if(/Invalid login credentials/i.test(m))return toast('E-mail ou senha não conferem.');
  if(/Email not confirmed/i.test(m))return toast('Confirme seu e-mail pelo link que enviamos e tente entrar de novo.');
  if(/already registered|already exists/i.test(m))return toast('Esse e-mail já tem conta. Toque em Entrar.');
  if(/Password should be/i.test(m))return toast('A senha precisa ter pelo menos 6 caracteres.');
  if(/admin_list_users|admin_delete_user|sou_admin/i.test(m))
    return toast('Falta rodar o schema-v4.sql no Supabase para liberar a administração.');
  if(/join_class_as_teacher|class_teachers/i.test(m))
    return toast('Falta rodar o schema-v3.sql no Supabase para liberar dois professores na turma.');
  if(/join_class|schema cache|Could not find the function/i.test(m))
    return toast('Falta rodar o schema-v2.sql no Supabase para liberar a entrada por código.');
  if(/code|column/i.test(m)&&/classes/i.test(m))
    return toast('Falta rodar o schema-v2.sql no Supabase (código da turma).');
  if(/Failed to fetch|NetworkError/i.test(m))return toast('Sem conexão com a internet. Tente de novo.');
  toast(padrao||m||'Algo deu errado. Tente de novo.');
}

// ---------- Autenticação ----------
function authTab(t){
  $('authHome').classList.add('hidden');
  $('loginForm').classList.toggle('hidden',t!=='login');
  $('regForm').classList.toggle('hidden',t!=='reg');
}
function authHome(){
  $('authHome').classList.remove('hidden');
  $('loginForm').classList.add('hidden');
  $('regForm').classList.add('hidden');
}
const EYE='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',EYE_OFF='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
function noSpace(el){let pos=el.selectionStart,before=el.value.slice(0,pos),removed=(before.match(/\s/g)||[]).length;el.value=el.value.replace(/\s+/g,'');el.setSelectionRange(pos-removed,pos-removed)}
function togglePass(id,btn){let i=$(id),show=i.type==='password';i.type=show?'text':'password';btn.innerHTML=show?EYE:EYE_OFF;btn.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');btn.classList.toggle('on',show);i.focus()}
async function login(){
  let email=$('loginEmail').value.trim().toLowerCase(),pass=$('loginPass').value;
  if(!email||!pass)return toast('Preencha e-mail e senha.');
  if(!/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)&&email!=='adminebd@admin')return toast('E-mail em formato inválido.');
  let {error}=await sb.auth.signInWithPassword({email,password:pass});
  if(error)return erro(error);
  await boot();
}
async function register(){
  let name=$('regName').value.trim(),email=$('regEmail').value.trim().toLowerCase(),
      pass=$('regPass').value,role='aluno';
  if(!name||!email||!pass)return toast('Preencha nome, e-mail e senha.');
  if(!/^[a-z0-9._-]+@ebd\.com$/.test(email))return toast('Use um e-mail no formato seunome@ebd.com.');
  if(/[<>{}]/.test(name))return toast('O nome não pode ter símbolos como < > { }.');
  if(pass.length<6)return toast('A senha precisa ter pelo menos 6 caracteres.');
  let {data,error}=await sb.auth.signUp({
    email,password:pass,
    options:{data:{name,role}}
  });
  if(error)return erro(error);
  if(!data.session){
    authTab('login');
    return toast('Conta criada! Confirme seu e-mail pelo link que enviamos e depois toque em Entrar.');
  }
  await boot();
  toast('Conta criada. Bem-vindo(a), '+name.split(' ')[0]+'!');
}
async function logout(){
  await sb.auth.signOut();
  profile=null;klass=null;students=[];actions=[];history=[];teachers=[];myClasses=[];createdClass=null;
  adminClasses=[];adminStudents=[];adminTeachers=[];adminProfiles=[];adminActions=[];adminHistory=[];adminUsers=[];adminClassId=null;confirmAdmin=null;
  tab_='home';screen=null;selectedStudent=null;
  render();
}

// Garante a linha em profiles (cria a partir dos metadados do cadastro)
async function ensureProfile(user){
  let {data,error}=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();
  if(error)throw error;
  if(data)return data;
  let meta=user.user_metadata||{};
  let novo={id:user.id,
            name:meta.name||(user.email||'').split('@')[0]||'Sem nome',
            role:'aluno'};
  let r=await sb.from('profiles').insert(novo).select().single();
  if(r.error)throw r.error;
  return r.data;
}

const TIPOS_PADRAO=[
  {name:'Chegou no horário',points:5},{name:'Trouxe a Bíblia',points:5},
  {name:'Versículo decorado',points:15},{name:'Participou da aula',points:10},
  {name:'Trouxe um visitante',points:20}];

// Professor cria a turma dentro da conta, já com tipos de ponto padrão
async function criarTurmaDoProfessor(nome){
  let r=await sb.from('classes')
    .insert({name:nome||'EBD — Jovens',owner_id:profile.id}).select().single();
  if(r.error)throw r.error;
  let turma=r.data;
  let t=await sb.from('point_types')
    .insert(TIPOS_PADRAO.map(x=>({...x,class_id:turma.id})));
  if(t.error)throw t.error;
  return turma;
}

async function loadAdminData(){
  let [cl,st,ct,pr,ac,hi,us]=await Promise.all([
    sb.from('classes').select('*').order('created_at'),
    sb.from('students').select('*').order('created_at'),
    sb.from('class_teachers').select('*'),
    sb.from('profiles').select('*').order('created_at'),
    sb.from('point_types').select('*').order('created_at'),
    sb.from('history').select('*'),
    sb.rpc('admin_list_users')
  ]);
  for(let r of [cl,st,ct,pr,ac,hi,us])if(r.error)throw r.error;
  adminClasses=cl.data||[];adminStudents=st.data||[];adminTeachers=ct.data||[];
  adminProfiles=pr.data||[];adminActions=ac.data||[];adminHistory=hi.data||[];
  adminUsers=us.data||[];
  if(adminClassId&&!adminClasses.some(c=>c.id===adminClassId))adminClassId=null;
}

async function loadData(){
  // Não zera klass/dados aqui: enquanto recarrega, a tela continua mostrando
  // a turma atual em vez de piscar a tela de código (render com klass null).
  if(profile.role==='admin'){await loadAdminData();return;}
  if(profile.role==='professor'){
    let own=await sb.from('classes').select('*')
      .eq('owner_id',profile.id).order('created_at');
    if(own.error)throw own.error;
    myClasses=own.data||[];
    let ct=await sb.from('class_teachers').select('class_id')
      .eq('user_id',profile.id).order('created_at');
    if(ct.error)throw ct.error;
    for(let row of (ct.data||[])){
      if(myClasses.some(c=>c.id===row.class_id))continue;
      let c=await sb.from('classes').select('*').eq('id',row.class_id).maybeSingle();
      if(c.error)throw c.error;
      if(c.data)myClasses.push(c.data);
    }
    let activeId=localStorage.getItem('turmaAtiva');
    klass=myClasses.find(c=>c.id===activeId)||myClasses[0]||null;
    // Sem turma: render() mostra a tela de criar/entrar com código
  }else{
    let {data,error}=await sb.from('students').select('*')
      .eq('user_id',profile.id).order('created_at').limit(1);
    if(error)throw error;
    if(data&&data[0]){
      let c=await sb.from('classes').select('*').eq('id',data[0].class_id).maybeSingle();
      if(c.error)throw c.error;
      klass=c.data;
    }else{
      klass=null;
    }
  }
  if(!klass){students=[];actions=[];history=[];teachers=[];return;}
  let [st,ac,hi]=await Promise.all([
    sb.from('students').select('*').eq('class_id',klass.id).order('created_at'),
    sb.from('point_types').select('*').eq('class_id',klass.id).order('created_at'),
    sb.from('history').select('*').eq('class_id',klass.id)
      .order('created_at',{ascending:false})
  ]);
  for(let r of [st,ac,hi])if(r.error)throw r.error;
  students=st.data||[];actions=ac.data||[];history=hi.data||[];
  let ids=[...new Set(students.map(x=>x.user_id).filter(Boolean))];
  if(ids.length){
    let pf=await sb.from('profiles').select('id,avatar_url').in('id',ids);
    if(!pf.error){avatars={};(pf.data||[]).forEach(x=>{if(x.avatar_url)avatars[x.id]=x.avatar_url;});}
  }
  let tl=await sb.rpc('class_teachers_list',{p_class_id:klass.id});
  if(!tl.error)teachers=tl.data||[];
}

async function boot(){
  $('loading').classList.remove('hidden');
  $('auth').classList.add('hidden');$('app').classList.add('hidden');
  try{
    let {data}=await sb.auth.getSession();
    if(!data.session){profile=null;render();return;}
    profile=await ensureProfile(data.session.user);
    await loadData();
  }catch(e){erro(e,'Não consegui carregar seus dados.');}
  render();
}
async function refresh(){
  try{await loadData();}catch(e){erro(e,'Não consegui atualizar os dados.');}
  render();
}

// Aluno entra na turma pelo código que o professor compartilhou
async function joinClass(){
  let code=$('joinCode').value.trim().toUpperCase();
  if(!code)return toast('Digite o código da turma.');
  let {error}=await sb.rpc('join_class',{p_code:code});
  if(error)return erro(error);
  await refresh();
  toast('Você entrou na turma '+(klass?klass.name:'')+'!');
}

// Professor sem turma: cria a turma dele
async function createClass(){
  let nome=$('newClassName').value.trim()||'EBD — Jovens';
  try{
    let turma=await criarTurmaDoProfessor(nome);
    localStorage.setItem('turmaAtiva',turma.id);
    await loadData();
    createdClass=klass;
    render();
  }catch(e){erro(e,'Não consegui criar a turma.');}
}
// Professor entra numa turma existente pelo código (vira professor dela)
async function joinClassAsTeacher(){
  let code=$('joinTeacherCode').value.trim().toUpperCase();
  if(!code)return toast('Digite o código da turma.');
  let {data,error}=await sb.rpc('join_class_as_teacher',{p_code:code});
  if(error)return erro(error);
  if(data)localStorage.setItem('turmaAtiva',data);
  screen=null;
  await refresh();
  toast('Você entrou como professor da turma '+(klass?klass.name:'')+'!');
}

async function criarAlunoManual(){
  let nome=$('novoAlunoNome').value.trim();
  if(!nome)return toast('Digite o nome do aluno.');
  if(/[<>]/.test(nome))return toast('Use só o nome, sem símbolos.');
  let {error}=await sb.from('students').insert({class_id:klass.id,name:nome});
  if(error)return erro(error,'Não consegui criar o aluno.');
  screen=null;tab_='class';await refresh();
  toast('Aluno '+nome+' criado na turma!');
}
function goJoinClass(){tab_='more';screen='joinclass';render();window.scrollTo(0,0)}
function copyCode(){
  let code=createdClass?createdClass.code:(klass?klass.code:'');
  if(navigator.clipboard)navigator.clipboard.writeText(code||'');
  toast('Código copiado: '+code);
}
function switchClass(id){
  localStorage.setItem('turmaAtiva',id);
  screen=null;selectedStudent=null;
  refresh();
}

// ---------- Navegação ----------
function go(t){tab_=t;screen=null;selectedStudent=null;
  confirmDelete=null;confirmDeleteStudent=null;confirmRemove=null;confirmAdmin=null;
  render();window.scrollTo(0,0);refresh();}
function openScreen(s){screen=s;render()}
function back(){screen=null;render()}
function openDialog(id){selectedStudent=id;render()}
function closeDialog(){selectedStudent=null;confirmDelete=null;
  confirmDeleteStudent=null;confirmRemove=null;render()}
function askDeleteStudent(id){confirmDeleteStudent=id;render()}
function askDelete(id){confirmDelete=id;render()}
function cancelRemove(){confirmRemove=null;render()}

// ---------- Administração (super usuário) ----------
function adminGo(t){tab_=t;adminClassId=null;confirmAdmin=null;render();window.scrollTo(0,0);refresh();}
function adminOpenClass(id){adminClassId=id;confirmAdmin=null;render();window.scrollTo(0,0);}
function adminBack(){adminClassId=null;confirmAdmin=null;render();}
function askAdminDelete(type,id){
  let src=type==='class'?adminClasses:type==='student'?adminStudents:adminUsers;
  let found=src.find(x=>x.id===id);
  confirmAdmin={type,id,name:found?found.name:''};
  render();
}
function cancelAdminDelete(){confirmAdmin=null;render();}
function adminTotal(studentId){
  return adminHistory.filter(h=>h.student_id===studentId).reduce((a,h)=>a+h.points,0);
}
function adminProfileName(id){
  let p=adminProfiles.find(x=>x.id===id);
  return p?p.name:'(sem perfil)';
}
function adminRoleLabel(role){
  return role==='admin'?'Administrador':role==='professor'?'Professor':
         role==='aluno'?'Aluno':'Sem perfil';
}
function adminDelete(){
  if(!confirmAdmin)return;
  let {type,id,name}=confirmAdmin;
  confirmAdmin=null;
  run(async()=>{
    let error;
    if(type==='class')({error}=await sb.from('classes').delete().eq('id',id));
    else if(type==='student')({error}=await sb.from('students').delete().eq('id',id));
    else({error}=await sb.rpc('admin_delete_user',{p_user_id:id}));
    if(error)throw error;
    if(type==='class')adminClassId=null;
  },(type==='class'?'Turma excluída: ':type==='student'?'Aluno excluído: ':'Usuário excluído: ')+name);
}

// ---------- Ações do professor ----------
async function run(fn,okMsg,undo){
  if(busy)return;busy=true;
  try{await fn();await loadData();render();if(okMsg)toast(okMsg,undo);}
  catch(e){erro(e);}
  busy=false;
}
function deleteStudent(){
  let s=students.find(x=>x.id===confirmDeleteStudent);
  let id=confirmDeleteStudent;
  confirmDeleteStudent=null;selectedStudent=null;
  run(async()=>{
    let {error}=await sb.from('students').delete().eq('id',id);
    if(error)throw error;
  },'Aluno excluído: '+(s?s.name:''));
}
function give(aid){
  if(Date.now()<lockedUntil)return toast('Calma — toque duplo bloqueado.');
  lockedUntil=Date.now()+1000;
  let s=students.find(x=>x.id===selectedStudent),
      a=actions.find(x=>x.id===aid);
  if(!s||!a)return;
  run(async()=>{
    let {data,error}=await sb.from('history').insert({
      class_id:klass.id,student_id:s.id,points:a.points,
      reason:a.name,created_by:profile.id}).select().single();
    if(error)throw error;
    lastEntryId=data.id;
  },null).then(()=>toast('+'+a.points+' pontos para '+s.name+' ('+total(s.id)+')',true));
}
function removePts(){
  let s=students.find(x=>x.id===selectedStudent),
      p=parseInt($('rmP').value);
  if(isNaN(p)||p<=0)return toast('Informe uma quantidade maior que zero.');
  if(p>total(s.id))return toast(s.name+' só tem '+total(s.id)+' pontos — não dá pra retirar '+p+'.');
  let reason=$('rmR').value.trim()||'Retirada de pontos';
  if(p>20){confirmRemove={points:p,reason};render();return;}
  doRemove(p,reason);
}
function doRemove(p,reason){
  let s=students.find(x=>x.id===selectedStudent);
  confirmRemove=null;
  run(async()=>{
    let {data,error}=await sb.from('history').insert({
      class_id:klass.id,student_id:s.id,points:-p,
      reason,created_by:profile.id}).select().single();
    if(error)throw error;
    lastEntryId=data.id;
  },null).then(()=>toast('-'+p+' pontos de '+s.name+' ('+total(s.id)+')',true));
}
function confirmRemovePts(){if(confirmRemove)doRemove(confirmRemove.points,confirmRemove.reason)}
function undoLast(){
  if(!lastEntryId)return;
  let id=lastEntryId;lastEntryId=null;
  run(async()=>{
    let {error}=await sb.from('history').delete().eq('id',id);
    if(error)throw error;
  },'Desfeito.');
}
function addAction(){
  let n=$('acN').value.trim(),p=parseInt($('acP').value);
  if(!n||isNaN(p))return toast('Digite o tipo de ponto e a quantidade.');
  if(p<1||p>100)return toast('Os pontos devem ficar entre 1 e 100.');
  run(async()=>{
    let {error}=await sb.from('point_types')
      .insert({class_id:klass.id,name:n,points:p});
    if(error)throw error;
  },'Tipo de ponto criado.');
}
function deleteAction(){
  let a=actions.find(x=>x.id===confirmDelete),id=confirmDelete;
  confirmDelete=null;
  run(async()=>{
    let {error}=await sb.from('point_types').delete().eq('id',id);
    if(error)throw error;
  },'Tipo de ponto excluído: '+(a?a.name:''));
}
function saveClass(){
  let n=$('clN').value.trim()||klass.name;
  run(async()=>{
    let {error}=await sb.from('classes').update({name:n}).eq('id',klass.id);
    if(error)throw error;
  },'Turma salva.');
}

// ---------- Telas ----------
function item(l,r,sub,click){return '<div class="item" '+(click?'onclick="'+click+'" style="cursor:pointer"':'')+
 '><span>'+l+(sub?'<small>'+sub+'</small>':'')+'</span><span class="pts">'+r+'</span></div>'}
function initials(name){return name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}
// Foto do aluno (ou iniciais, se ele não colocou foto)
function avatarHTML(s,cls){
  let url=s&&s.user_id?avatars[s.user_id]:null;
  if(url)return '<img class="'+cls+' foto" src="'+esc(url)+'" alt="">';
  return '<div class="'+cls+'">'+initials(s?s.name:'?')+'</div>';
}
// Encolhe e comprime a foto no aparelho antes de enviar (256x256, JPEG):
// a foto original nunca sai do celular e o banco guarda só o arquivo leve.
async function trocarFoto(input){
  let f=input.files&&input.files[0];
  if(!f)return;
  try{
    let img=await createImageBitmap(f);
    let lado=Math.min(img.width,img.height);
    let c=document.createElement('canvas');c.width=c.height=256;
    c.getContext('2d').drawImage(img,(img.width-lado)/2,(img.height-lado)/2,lado,lado,0,0,256,256);
    let blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));
    if(!blob)throw new Error('Não consegui preparar a foto.');
    let caminho=profile.id+'/avatar.jpg';
    let up=await sb.storage.from('avatars').upload(caminho,blob,{upsert:true,contentType:'image/jpeg'});
    if(up.error)throw up.error;
    let url=sb.storage.from('avatars').getPublicUrl(caminho).data.publicUrl+'?v='+Date.now();
    let {error}=await sb.from('profiles').update({avatar_url:url}).eq('id',profile.id);
    if(error)throw error;
    profile.avatar_url=url;avatars[profile.id]=url;
    render();toast('Foto atualizada!');
  }catch(e){erro(e,'Não consegui enviar a foto. Tente outra imagem.');}
  input.value='';
}
async function removerFoto(){
  try{
    await sb.storage.from('avatars').remove([profile.id+'/avatar.jpg']);
    let {error}=await sb.from('profiles').update({avatar_url:null}).eq('id',profile.id);
    if(error)throw error;
    profile.avatar_url=null;delete avatars[profile.id];
    render();toast('Foto removida.');
  }catch(e){erro(e,'Não consegui remover a foto.');}
}
function podiumHTML(){
  let r=[...students].sort((a,b)=>total(b.id)-total(a.id));
  if(r.length<3)return '';
  let order=[{s:r[1],pos:2,cls:'second'},{s:r[0],pos:1,cls:'first'},{s:r[2],pos:3,cls:'third'}];
  return '<div class="podium">'+order.map(o=>
   '<div>'+(o.pos===1?'<div class="crown">👑</div>':'')+
   avatarHTML(o.s,'avatar'+(o.pos===1?' first':''))+
   '<div class="podium-name">'+esc(o.s.name)+'</div>'+
   '<div class="podium-points">'+total(o.s.id)+' pontos</div>'+
   '<div class="podium-block '+o.cls+'">'+o.pos+'</div></div>').join('')+'</div>';
}
function rankHTML(){
  let r=[...students].sort((a,b)=>total(b.id)-total(a.id));
  if(!r.length)return '<p>Nenhum aluno ainda.</p>';
  let max=Math.max(total(r[0].id),1),html=podiumHTML();
  html+=r.map((s,i)=>
   '<div class="rank-row"><span class="rank-pos">'+(i+1)+'º</span>'+
   avatarHTML(s,'rank-avatar')+
   '<span class="rank-info"><span class="rank-name'+(i===0?' first':'')+'">'+esc(s.name)+'</span>'+
   '<span class="rank-bar"><span style="width:'+Math.round(total(s.id)/max*100)+'%"></span></span></span>'+
   '<b class="rank-points">'+total(s.id)+'</b></div>').join('');
  return html;
}
function backBtn(title){return '<button class="back" onclick="back()">‹ Voltar</button>'+
 '<h2 style="font-size:20px;margin-top:8px">'+title+'</h2>'}

// ---------- Tela de Administração (super usuário) ----------
function renderAdmin(){
  let m=profile;
  if(tab_!=='adminturmas'&&tab_!=='adminusers')tab_='adminturmas';
  $('subtitle').textContent='Administração';
  $('nav').classList.remove('hidden');
  $('nav').innerHTML=[['adminturmas','◎','Turmas'],['adminusers','○','Usuários']]
    .map(t=>'<button class="'+(tab_===t[0]?'on':'')+'" onclick="adminGo(\''+t[0]+'\')"><i>'+t[1]+'</i>'+t[2]+'</button>').join('');

  let html='';
  if(tab_==='adminturmas'&&!adminClassId){
    html+='<h2>Administração — Turmas</h2>'+
     '<p>Olá, '+esc(m.name.split(' ')[0])+'! Aqui você vê todas as turmas criadas. Toque numa turma para ver as informações dela.</p>'+
     (adminClasses.length?adminClasses.map(c=>{
       let alunos=adminStudents.filter(x=>x.class_id===c.id).length;
       let profs=1+adminTeachers.filter(x=>x.class_id===c.id).length;
       return item(esc(c.name),'›','Código '+esc(c.code||'—')+' • '+alunos+
         (alunos===1?' aluno':' alunos')+' • '+profs+(profs===1?' professor':' professores'),
         "adminOpenClass('"+c.id+"')");
     }).join(''):'<p>Nenhuma turma criada ainda.</p>');
  }
  if(tab_==='adminturmas'&&adminClassId){
    let c=adminClasses.find(x=>x.id===adminClassId);
    if(c){
      let alunos=adminStudents.filter(x=>x.class_id===c.id)
        .sort((a,b)=>adminTotal(b.id)-adminTotal(a.id));
      let tipos=adminActions.filter(x=>x.class_id===c.id);
      html+='<button class="back" onclick="adminBack()">‹ Voltar</button>'+
       '<h2 style="font-size:20px;margin-top:8px">'+esc(c.name)+'</h2>'+
       item('Código da turma','<b>'+esc(c.code||'—')+'</b>','')+
       item('Criada em','',fmtDate(c.created_at))+
       '<h2>Professores</h2>'+
       item(esc(adminProfileName(c.owner_id)),'','Professor responsável')+
       adminTeachers.filter(x=>x.class_id===c.id)
         .map(x=>item(esc(adminProfileName(x.user_id)),'','Professor')).join('')+
       '<h2>Alunos ('+alunos.length+')</h2>'+
       (alunos.length?alunos.map(a=>
         '<div class="item"><span>'+esc(a.name)+'<small>'+adminTotal(a.id)+' pontos</small></span>'+
         '<button class="circle del" aria-label="Excluir aluno" onclick="askAdminDelete(\'student\',\''+a.id+'\')">×</button></div>').join('')
        :'<p>Nenhum aluno ainda.</p>')+
       '<h2>Tipos de ponto</h2>'+
       (tipos.length?tipos.map(t=>item(esc(t.name),'+'+t.points,'')).join('')
        :'<p>Nenhum tipo de ponto ainda.</p>')+
       '<button class="danger" onclick="askAdminDelete(\'class\',\''+c.id+'\')">Excluir turma</button>';
    }
  }
  if(tab_==='adminusers'){
    html+='<h2>Administração — Usuários</h2>'+
     '<p>Todos os usuários cadastrados no app ('+adminUsers.length+').</p>'+
     (adminUsers.length?adminUsers.map(u=>
       '<div class="item"><span>'+esc(u.name)+'<small>'+esc(u.email||'')+' • '+
       adminRoleLabel(u.role)+(u.id===m.id?' • você':'')+'</small></span>'+
       (u.id===m.id?'':'<button class="circle del" aria-label="Excluir usuário" onclick="askAdminDelete(\'user\',\''+u.id+'\')">×</button>')+
       '</div>').join('')
      :'<p>Nenhum usuário ainda.</p>');
  }
  html+='<button class="ghost" onclick="logout()">Sair</button>'+
   '<p>Turma Pontos — administração. Cuidado: excluir aqui apaga de verdade, sem desfazer.</p>';
  $('app').innerHTML=html;

  if(confirmAdmin){
    let t=confirmAdmin.type,n=esc(confirmAdmin.name);
    let titulo=t==='class'?'Excluir turma?':t==='student'?'Excluir aluno?':'Excluir usuário?';
    let texto=t==='class'
      ?'A turma "'+n+'" vai ser apagada com todos os alunos, pontos e tipos de ponto dela. Isso não dá pra desfazer.'
      :t==='student'
      ?n+' vai sair da turma e perder os pontos acumulados. Isso não dá pra desfazer.'
      :'A conta de '+n+' vai ser apagada de vez — junto com as turmas onde ele(a) é professor responsável e os pontos dele(a) como aluno. Isso não dá pra desfazer.';
    $('dialog').innerHTML='<div class="overlay"><div class="sheet">'+
     '<div class="sheet-head"><b>'+titulo+'</b></div>'+
     '<p>'+texto+'</p>'+
     '<button class="danger" onclick="adminDelete()">Excluir</button>'+
     '<button class="ghost" onclick="cancelAdminDelete()">Cancelar</button></div></div>';
  }else{$('dialog').innerHTML='';}
}

function render(){
  let m=profile;
  $('loading').classList.add('hidden');
  $('auth').classList.toggle('hidden',!!m);
  $('app').classList.toggle('hidden',!m);
  $('logoutBtn').classList.toggle('hidden',!m);
  $('topBar').classList.toggle('hidden',!m);
  let salaME=m&&klass&&klass.code==='WWPU8D';
  $('brandSub').textContent=salaME?'MOISÉS E ESTER':'BEREANOS | ROSA DE SARON';
  $('subtitle').textContent=salaME?'':(m&&klass?klass.name:'Turma Pontos');
  $('subtitle').classList.toggle('hidden',!!salaME);
  if(!m){$('nav').classList.add('hidden');$('dialog').innerHTML='';return;}
  if(m.role==='admin'){renderAdmin();return;}

  // Turma recém-criada: mostra o código pronto
  if(createdClass){
    $('nav').classList.add('hidden');
    $('app').innerHTML='<h2>Turma criada! 🎉</h2>'+
     '<p>A turma <b>'+esc(createdClass.name)+'</b> já está pronta. Este é o código dela — passe para os alunos e para o outro professor entrarem:</p>'+
     '<div style="text-align:center;padding:24px 12px;border:2px dashed #085c14;border-radius:16px;margin:16px 0">'+
     '<div style="font-size:14px;color:#555">Código da turma</div>'+
     '<div style="font-size:42px;font-weight:800;letter-spacing:6px;color:#085c14">'+esc(createdClass.code||'')+'</div></div>'+
     '<button onclick="copyCode()">Copiar código</button>'+
     '<button class="ghost" onclick="createdClass=null;render()">Ir para a turma</button>';
    $('dialog').innerHTML='';
    return;
  }

  // Ainda sem turma
  if(!klass){
    $('nav').classList.add('hidden');
    if(m.role==='professor'){
      $('app').innerHTML='<h2>Você ainda não tem turma</h2>'+
       '<p>Olá, '+esc(m.name.split(' ')[0])+'! Crie a sua turma ou entre numa turma que já existe usando o código dela.</p>'+
       '<h2>Criar turma nova</h2>'+
       '<label>Nome da turma</label><input id="newClassName" value="EBD — Jovens">'+
       '<button onclick="createClass()">Criar turma</button>'+
       '<p>A turma já nasce com os tipos de ponto padrão, e com um código para alunos e outros professores entrarem.</p>'+
       '<h2>Entrar numa turma existente</h2>'+
       '<label>Código da turma</label><input id="joinTeacherCode" placeholder="Ex.: ABC234" autocomplete="off" style="text-transform:uppercase">'+
       '<button class="ghost" onclick="joinClassAsTeacher()">Entrar como professor</button>'+
       '<button class="ghost" onclick="logout()">Sair</button>';
      $('dialog').innerHTML='';
      return;
    }
    $('app').innerHTML='<h2>Entrar na turma</h2>'+
     '<p>Olá, '+esc(m.name.split(' ')[0])+'! Peça o <b>código da turma</b> ao seu professor e digite aqui para ver seus pontos e o ranking.</p>'+
     '<label>Código da turma</label><input id="joinCode" placeholder="Ex.: ABC234" autocomplete="off" style="text-transform:uppercase">'+
     '<button onclick="joinClass()">Entrar na turma</button>'+
     '<button class="ghost" onclick="logout()">Sair</button>';
    $('dialog').innerHTML='';
    return;
  }

  let tabs=m.role==='professor'
   ?[['home','⌂','Início'],['ranking','☰','Ranking'],['points','＋','Pontos'],['class','◎','Turma'],['more','○','Conta']]
   :[['home','⌂','Início'],['ranking','☰','Ranking'],['more','○','Conta']];
  if(!tabs.some(t=>t[0]===tab_))tab_='home';
  $('nav').classList.remove('hidden');
  $('nav').innerHTML=tabs.map(t=>'<button class="'+(tab_===t[0]?'on':'')+'" onclick="go(\''+t[0]+'\')"><i>'+t[1]+'</i>'+t[2]+'</button>').join('');

  let html='';
  if(tab_==='home'){
    let menu=m.role==='professor'
     ?[['class','◎','Turma','Dar pontos aos alunos'],['points','＋','Pontos','Criar tipos de ponto'],
       ['ranking','☰','Ranking','Ver a classificação'],['more','○','Conta','Código e professores']]
     :[['ranking','☰','Ranking','Ver a classificação'],['more','○','Conta','Sua conta e turma']];
    html+='<div class="home-head"><h2>Ranking</h2>'+
     '<button class="link" onclick="go(\'ranking\')">Ver tudo ›</button></div>'+
     '<div class="home-podium">'+(podiumHTML()||'<p>Nenhum aluno ainda.</p>')+'</div>'+
     '<h2>Menu</h2><div class="home-menu">'+menu.map(x=>
      '<button class="menu-card" onclick="go(\''+x[0]+'\')"><i>'+x[1]+'</i><b>'+x[2]+'</b><span>'+x[3]+'</span></button>').join('')+'</div>';
  }
  if(tab_==='ranking'){html+='<h2>Ranking</h2>'+rankHTML();}
  if(tab_==='points'&&m.role==='professor'){
    html+='<h2>Tipos de ponto</h2>'+(actions.length?actions.map(a=>
     '<div class="item"><span style="flex:1">'+esc(a.name)+'</span><span class="pts">+'+a.points+'</span>'+
     '<button class="circle del" aria-label="Excluir tipo de ponto" onclick="askDelete(\''+a.id+'\')">×</button></div>').join('')
     :'<p>Nenhum tipo de ponto ainda.</p>')+
     '<h2>Criar tipo de ponto</h2>'+
     '<label>Nome</label><input id="acN" placeholder="Ex.: Trouxe a Bíblia">'+
     '<label>Pontos</label><input id="acP" type="number" placeholder="0">'+
     '<button onclick="addAction()">Criar</button>'+
     '<p>Para dar o ponto, toque no aluno na aba Turma.</p>';
  }
  if(tab_==='class'&&m.role==='professor'){
    if(!screen){
      html+='<div class="class-layout"><div class="class-list"><h2>Alunos</h2>'+
       (students.length?students.map(s=>
        '<div class="item student-row'+(selectedStudent===s.id?' selected':'')+'" onclick="openDialog(\''+s.id+'\')">'+avatarHTML(s,'rank-avatar')+'<span style="flex:1">'+esc(s.name)+'</span>'+
        '<button class="circle" aria-label="Adicionar ponto">+</button></div>').join('')
        :'<p>Nenhum aluno ainda.</p>')+
       '<p>O aluno entra criando a conta dele e usando o código da turma: <b>'+esc(klass.code||'')+'</b></p>'+
       (klass.code==='WWPU8D'
         ?'<button class="ghost" onclick="openScreen(\'criaraluno\')">Criar aluno</button></div>'
         :'<button class="ghost" onclick="goJoinClass()">Entrar em uma turma</button></div>');
      if(selectedStudent){
        let s=students.find(x=>x.id===selectedStudent);
        if(s)html+='<div class="panel-backdrop" onclick="closeDialog()"></div><aside class="side-panel">'+
         '<div class="sheet-head" style="margin-top:18px"><b>'+esc(s.name)+'</b><button class="close" onclick="closeDialog()">×</button></div>'+
         '<div class="panel-points">'+total(s.id)+'</div><p style="margin:0">pontos acumulados</p>'+
         '<h2>Adicionar ponto</h2>'+
         (actions.length?actions.map(x=>'<div class="point-row"><span>'+esc(x.name)+'</span><b>+'+x.points+'</b>'+
          '<button class="add-point-btn" onclick="give(\''+x.id+'\')">Adicionar</button></div>').join('')
          :'<p>Crie tipos de ponto na aba Pontos.</p>')+
         '<h2>Retirar pontos</h2><label>Quantidade (máx. '+total(s.id)+')</label><input id="rmP" type="number" min="1" max="'+total(s.id)+'" placeholder="0">'+
         '<label>Motivo</label><input id="rmR" placeholder="Motivo">'+
         '<button class="ghost" onclick="removePts()">Retirar pontos</button>'+
         '<h2>Últimos pontos</h2>'+
         (history.filter(h=>h.student_id===s.id).slice(0,4)
           .map(h=>item(esc(h.reason),(h.points>0?'+':'')+h.points,fmtDate(h.created_at))).join('')||'<p>Nenhum ainda.</p>')+
         '<button class="link" style="display:block;margin:18px auto 0;color:#dc2626;font-size:15px" onclick="askDeleteStudent(\''+s.id+'\')">Excluir aluno</button></aside>';
      }
      html+='</div>';
    }
  }
  if(tab_==='class'&&screen==='criaraluno'&&m.role==='professor'&&klass.code==='WWPU8D'){
    html=backBtn('Criar aluno')+
     '<label>Nome do aluno</label><input id="novoAlunoNome" placeholder="Ex.: Maria Clara">'+
     '<button onclick="criarAlunoManual()">Criar aluno</button>';
  }
  if(tab_==='more'){
    if(!screen){
      html+='<h2>Conta</h2>'+
       '<label style="display:block;cursor:pointer" title="Toque para trocar a foto">'+
       (m.avatar_url?'<img class="conta-foto" src="'+esc(m.avatar_url)+'" alt="">'
                    :'<div class="conta-foto iniciais">'+initials(m.name)+'</div>')+
       '<input type="file" accept="image/*" style="display:none" onchange="trocarFoto(this)"></label>'+
       '<p style="text-align:center;color:#6b7280;font-size:13px;margin:-6px 0 12px">Toque na foto para trocar'+
       (m.avatar_url?' • <a href="#" onclick="removerFoto();return false" style="color:#dc2626">Remover</a>':'')+'</p>'+
       item(esc(m.name),'',
        (m.role==='professor'?'Professor':'Aluno')+' • '+esc(klass.name));
      if(m.role==='professor'){
        html+=item('Código da turma','<b>'+esc(klass.code||'—')+'</b>',
                   'Compartilhe com os alunos para eles entrarem')+
         item('Nome da turma','›',esc(klass.name),'openScreen(\'classname\')')+
         item('Entrar em uma turma','›','Usar o código de outra turma','openScreen(\'joinclass\')');
        if(myClasses.length>1)html+='<h2>Minhas turmas</h2>'+
         myClasses.map(c=>item(esc(c.name),c.id===klass.id?'<b>Atual</b>':'›',
           'Código '+esc(c.code||''),c.id===klass.id?'':"switchClass('"+c.id+"')")).join('');
      }else{
        let eu=students.find(s=>s.user_id===m.id);
        if(eu)html+=item('Meus pontos','<b>'+total(eu.id)+'</b>','');
      }
      if(teachers.length)html+='<h2>Professores da turma</h2>'+
       teachers.map(t=>item(esc(t.name),'',t.papel==='dono'?'Professor responsável':'Professor')).join('');
      html+='<button class="ghost" onclick="logout()">Sair</button>';
    }
    if(screen==='joinclass'&&m.role==='professor'){
      html+=backBtn('Entrar em uma turma')+
       '<p>Digite o código da turma para entrar como professor dela também.</p>'+
       '<label>Código da turma</label><input id="joinTeacherCode" placeholder="Ex.: ABC123" style="text-transform:uppercase">'+
       '<button onclick="joinClassAsTeacher()">Entrar na turma</button>';
    }
    if(screen==='criaraluno'&&m.role==='professor'&&klass.code==='WWPU8D'){
      html+=backBtn('Criar aluno')+
       '<label>Nome do aluno</label><input id="novoAlunoNome" placeholder="Ex.: Maria Clara">'+
       '<button onclick="criarAlunoManual()">Criar aluno</button>';
    }
    if(screen==='classname'&&m.role==='professor'){
      html+=backBtn('Nome da turma')+
       '<label>Nome</label><input id="clN" value="'+esc(klass.name)+'">'+
       '<button onclick="saveClass()">Salvar</button>';
    }
  }
  $('app').innerHTML=html;

  if(confirmRemove){
    let s=students.find(x=>x.id===selectedStudent);
    $('dialog').innerHTML='<div class="overlay"><div class="sheet">'+
     '<div class="sheet-head"><b>Retirar '+confirmRemove.points+' pontos?</b></div>'+
     '<p>É um valor alto. '+esc(s?s.name:'')+' ficaria com '+(total(selectedStudent)-confirmRemove.points)+' pontos.</p>'+
     '<button class="danger" onclick="confirmRemovePts()">Retirar</button>'+
     '<button class="ghost" onclick="cancelRemove()">Cancelar</button></div></div>';
  }else if(confirmDeleteStudent){
    let s=students.find(x=>x.id===confirmDeleteStudent);
    $('dialog').innerHTML='<div class="overlay"><div class="sheet">'+
     '<div class="sheet-head"><b>Excluir aluno?</b></div>'+
     '<p>'+esc(s?s.name:'')+' vai sair da turma e perder os '+total(confirmDeleteStudent)+' pontos acumulados. Isso não dá pra desfazer.</p>'+
     '<button class="danger" onclick="deleteStudent()">Excluir</button>'+
     '<button class="ghost" onclick="closeDialog()">Cancelar</button></div></div>';
  }else if(confirmDelete){
    let a=actions.find(x=>x.id===confirmDelete);
    $('dialog').innerHTML='<div class="overlay"><div class="sheet">'+
     '<div class="sheet-head"><b>Excluir tipo de ponto?</b></div>'+
     '<p>"'+esc(a?a.name:'')+'" (+'+(a?a.points:0)+') vai sair da lista. Os pontos que os alunos já ganharam com ele continuam valendo.</p>'+
     '<button class="danger" onclick="deleteAction()">Excluir</button>'+
     '<button class="ghost" onclick="closeDialog()">Cancelar</button></div></div>';
  }else{$('dialog').innerHTML='';}
}

boot();
