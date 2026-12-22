// Dados iniciais e contas de demonstração do Turma Pontos
const KEY='turmaPontosEBDv1';
function seed(){return{
 users:[{name:'Professor Demo',user:'professor',pass:'1234',role:'professor'},
        {name:'Ana Aluna',user:'aluno',pass:'1234',role:'aluno'}],
 className:'EBD — Jovens',
 students:[{id:1,name:'Ana Aluna'},{id:2,name:'Bruno Costa'},{id:3,name:'Carla Mendes'},{id:4,name:'Diego Santos'}],
 actions:[{id:1,name:'Chegou no horário',points:5},{id:2,name:'Trouxe a Bíblia',points:5},
          {id:3,name:'Versículo decorado',points:15},{id:4,name:'Participou da aula',points:10},
          {id:5,name:'Trouxe um visitante',points:20}],
 rewards:[{id:1,name:'Escolher um louvor',cost:100},{id:2,name:'Brinde surpresa',cost:200},
          {id:3,name:'Lanche especial',cost:300}],
 history:[{studentId:1,points:25,reason:'Versículo decorado + participou',date:'Domingo'},
          {studentId:2,points:20,reason:'Trouxe visitante',date:'Domingo'},
          {studentId:3,points:15,reason:'Versículo decorado',date:'Domingo'},
          {studentId:4,points:10,reason:'Participou da aula',date:'Domingo'}],
 session:null,nextId:100}}
