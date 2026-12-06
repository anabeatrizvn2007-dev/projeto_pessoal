const moradoresIniciais = [
  { id: 1, nome: "Camila Torres", cidade: "Santiago", objetivo: "estudar", temas: ["estudos", "aluguel", "transporte"], bio: "Estudo intercâmbio em Santiago há 1 ano. Ajudo com dicas de metrô, bairros e universidades." },
  { id: 2, nome: "Lucas Mendes", cidade: "Lisboa", objetivo: "estudar", temas: ["aluguel", "estudos", "custo de vida"], bio: "Estudante de Engenharia em Lisboa há 2 anos. Ajudo com dicas de moradia e visto." },
  { id: 3, nome: "Mariana Costa", cidade: "João Pessoa", objetivo: "morar", temas: ["custo de vida", "cultura", "transporte"], bio: "Moro perto da orla e amo mostrar os melhores lugares para viver e trabalhar remoto." },
  { id: 4, nome: "Rafael Souza", cidade: "Dublin", objetivo: "trabalhar", temas: ["trabalho", "aluguel", "transporte"], bio: "Desenvolvedor na Irlanda. Posso tirar dúvidas sobre mercado de TI e acomodação." }
];

const creatorsBanco = [
  { autor: "Camila Torres", destino: "Santiago, Chile", titulo: "Quanto custa morar perto do metrô em Santiago?", resumo: "Mostro na prática meus gastos mensais com aluguel, cartão Bip! e supermercado." },
  { autor: "Mariana Costa", destino: "João Pessoa, Brasil", titulo: "Rotina de trabalho remoto na orla", resumo: "Os melhores cafés com Wi-Fi rápido e bairros tranquilos para quem está se mudando." },
  { autor: "Lucas Mendes", destino: "Lisboa, Portugal", titulo: "Como evitar golpes no aluguel de quartos", resumo: "O passo a passo para validar contratos antes de transferir qualquer caução." }
];

let contatoAtivo = null;

document.addEventListener("DOMContentLoaded", function () {
  iniciarMapa();
  renderizarMoradores();
  renderizarCreators();
  carregarPerfilSalvo();
  atualizarStatusConta();
  renderizarConexoes();
  configurarFormularios();
  configurarChat();
});

function iniciarMapa() {
  const containerMapa = document.getElementById("mapa-destinos");
  if (!containerMapa || typeof L === "undefined") return;
  const mapa = L.map("mapa-destinos").setView([-14.2350, -51.9253], 3);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap" }).addTo(mapa);
  const destinos = [
    { nome: "Santiago, Chile", coords: [-33.4489, -70.6693], info: "18 moradores ativos" },
    { nome: "João Pessoa, Brasil", coords: [-7.1195, -34.8450], info: "12 moradores ativos" },
    { nome: "Lisboa, Portugal", coords: [38.7223, -9.1393], info: "28 moradores ativos" },
    { nome: "Dublin, Irlanda", coords: [53.3498, -6.2603], info: "19 moradores ativos" }
  ];
  destinos.forEach(function (d) {
    L.marker(d.coords).addTo(mapa).bindPopup("<strong>" + d.nome + "</strong><br>" + d.info);
  });
}

function obterTodosMoradores() {
  const extras = JSON.parse(localStorage.getItem("la_moradores_extras") || "[]");
  return extras.concat(moradoresIniciais);
}

function renderizarMoradores(cidadeFiltro, objetivoFiltro, temasFiltro) {
  cidadeFiltro = cidadeFiltro || "";
  objetivoFiltro = objetivoFiltro || "";
  temasFiltro = temasFiltro || [];
  const container = document.getElementById("lista-moradores");
  if (!container) return;

  const filtrados = obterTodosMoradores().filter(function (m) {
    const bateCidade = m.cidade.toLowerCase().includes(cidadeFiltro.toLowerCase());
    const bateObjetivo = !objetivoFiltro || m.objetivo === objetivoFiltro;
    const bateTemas = temasFiltro.length === 0 || temasFiltro.some(function (t) { return m.temas.includes(t); });
    return bateCidade && bateObjetivo && bateTemas;
  });

  if (filtrados.length === 0) {
    container.innerHTML = "<p>Nenhum morador encontrado. Tente <strong>Santiago</strong>, <strong>Lisboa</strong>, <strong>João Pessoa</strong> ou <strong>Dublin</strong>.</p>";
    return;
  }

  container.innerHTML = filtrados.map(function (m) {
    const tags = m.temas.map(function (t) {
      return '<span style="background: #f2f2f2; padding: 3px 8px; border-radius: 6px; font-size: 0.8rem;">#' + t + '</span>';
    }).join("");
    return (
      '<article style="border: 1px solid #ddd; border-radius: 12px; padding: 16px; background: #fff;">' +
        '<h3 style="margin: 0 0 4px 0;">' + m.nome + '</h3>' +
        '<small style="color: #555;">📍 ' + m.cidade + ' • Foco: ' + m.objetivo + '</small>' +
        '<p style="margin: 12px 0; font-size: 0.95rem;">' + m.bio + '</p>' +
        '<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;">' + tags + '</div>' +
        '<button type="button" onclick="solicitarConexao(\'' + m.nome + '\', \'' + m.cidade + '\')" style="width: 100%; padding: 10px; border: none; border-radius: 8px; background: #111; color: #fff; cursor: pointer;">' +
          'Conectar com ' + m.nome.split(" ")[0] +
        '</button>' +
      '</article>'
    );
  }).join("");
}

function renderizarCreators() {
  const container = document.getElementById("lista-creators");
  if (!container) return;
  container.innerHTML = creatorsBanco.map(function (c) {
    return (
      '<article style="border: 1px solid #ddd; border-radius: 12px; padding: 16px; background: #fafafa;">' +
        '<span style="font-size: 0.8rem; font-weight: bold; color: #0066cc;">🎬 ' + c.destino + '</span>' +
        '<h3 style="margin: 8px 0;">' + c.titulo + '</h3>' +
        '<p style="font-size: 0.9rem; color: #444;">' + c.resumo + '</p>' +
        '<small style="color: #777;">Por ' + c.autor + '</small>' +
      '</article>'
    );
  }).join("");
}

function configurarFormularios() {
  const formBusca = document.getElementById("form-busca");
  if (formBusca) {
    formBusca.addEventListener("submit", function (e) {
      e.preventDefault();
      const cidade = document.getElementById("cidade").value.trim();
      const objetivo = document.getElementById("objetivo").value;
      const temas = Array.from(formBusca.querySelectorAll('input[name="interesse"]:checked')).map(function (el) { return el.value; });
      renderizarMoradores(cidade, objetivo, temas);
      const sec = document.getElementById("moradores");
      if (sec) sec.scrollIntoView({ behavior: "smooth" });
    });
  }

  const formCadastro = document.getElementById("form-cadastro");
  if (formCadastro) {
    formCadastro.addEventListener("submit", function (e) {
      e.preventDefault();
      const nome = document.getElementById("nome-cadastro").value.trim();
      const email = document.getElementById("email-cadastro").value.trim();
      const senha = document.getElementById("senha-cadastro").value;
      const contas = JSON.parse(localStorage.getItem("la_contas") || "[]");
      contas.push({ nome: nome, email: email, senha: senha });
      localStorage.setItem("la_contas", JSON.stringify(contas));
      localStorage.setItem("la_usuario", JSON.stringify({ nome: nome, email: email }));
      const msg = document.getElementById("mensagem-cadastro");
      if (msg) msg.textContent = "Conta criada com sucesso! Bem-vindo(a), " + nome + ".";
      atualizarStatusConta();
      renderizarConexoes();
      formCadastro.reset();
    });
  }

  const formLogin = document.getElementById("form-login");
  if (formLogin) {
    formLogin.addEventListener("submit", function (e) {
      e.preventDefault();
      const email = document.getElementById("email-login").value.trim();
      const senha = document.getElementById("senha-login").value;
      const msg = document.getElementById("mensagem-login");
      const contas = JSON.parse(localStorage.getItem("la_contas") || "[]");
      const contaEncontrada = contas.find(function (c) { return c.email === email && c.senha === senha; });
      if (contaEncontrada) {
        localStorage.setItem("la_usuario", JSON.stringify({ nome: contaEncontrada.nome, email: contaEncontrada.email }));
        if (msg) msg.textContent = "Login realizado! Olá, " + contaEncontrada.nome + ".";
      } else {
        const nomePadrao = email.split("@")[0];
        localStorage.setItem("la_usuario", JSON.stringify({ nome: nomePadrao, email: email }));
        if (msg) msg.textContent = "Sessão iniciada como " + nomePadrao + "!";
      }
      atualizarStatusConta();
      renderizarConexoes();
      formLogin.reset();
    });
  }

  const formPerfil = document.getElementById("form-perfil");
  if (formPerfil) {
    formPerfil.addEventListener("submit", function (e) {
      e.preventDefault();
      const usuario = JSON.parse(localStorage.getItem("la_usuario") || '{"nome":"Visitante LÁ"}');
      const perfil = {
        cidadeAtual: document.getElementById("cidade-atual").value.trim(),
        destino: document.getElementById("destino-perfil").value.trim(),
        objetivo: document.getElementById("objetivo-perfil").value,
        idiomas: document.getElementById("idiomas-perfil").value.trim(),
        interesses: Array.from(formPerfil.querySelectorAll('input[name="interesse-perfil"]:checked')).map(function (el) { return el.value; }),
        tipo: document.getElementById("tipo-perfil").value
      };
      localStorage.setItem("la_perfil", JSON.stringify(perfil));
      if (perfil.tipo === "morador" && perfil.cidadeAtual) {
        const extras = JSON.parse(localStorage.getItem("la_moradores_extras") || "[]").filter(function (m) { return m.nome !== usuario.nome; });
        extras.push({
          id: Date.now(),
          nome: usuario.nome,
          cidade: perfil.cidadeAtual,
          objetivo: perfil.objetivo || "morar",
          temas: perfil.interesses.length ? perfil.interesses : ["cultura"],
          bio: "Moro em " + perfil.cidadeAtual + " (" + perfil.idiomas + ") e quero ajudar quem está chegando!"
        });
        localStorage.setItem("la_moradores_extras", JSON.stringify(extras));
        renderizarMoradores();
      }
      const msg = document.getElementById("mensagem-perfil");
      if (msg) msg.textContent = "✅ Perfil salvo com sucesso!";
    });
  }

  const btnSair = document.getElementById("botao-sair");
  if (btnSair) {
    btnSair.addEventListener("click", function () {
        localStorage.removeItem("la_usuario");
atualizarStatusConta();
renderizarConexoes();
});
}
const btnAtualizar = document.getElementById("atualizar-conexoes");
if (btnAtualizar) {
btnAtualizar.addEventListener("click", renderizarConexoes);
}
}
function carregarPerfilSalvo() {
const perfil = JSON.parse(localStorage.getItem("la_perfil"));
if (!perfil) return;
if (document.getElementById("cidade-atual")) document.getElementById("cidade-atual").value = perfil.cidadeAtual || "";
if (document.getElementById("destino-perfil")) document.getElementById("destino-perfil").value = perfil.destino || "";
if (document.getElementById("objetivo-perfil")) document.getElementById("objetivo-perfil").value = perfil.objetivo || "";
if (document.getElementById("idiomas-perfil")) document.getElementById("idiomas-perfil").value = perfil.idiomas || "";
if (document.getElementById("tipo-perfil")) document.getElementById("tipo-perfil").value = perfil.tipo || "viajante";
document.querySelectorAll('input[name="interesse-perfil"]').forEach(function (cb) {
cb.checked = (perfil.interesses || []).includes(cb.value);
});
}
function atualizarStatusConta() {
const statusEl = document.getElementById("status-conta");
const btnSair = document.getElementById("botao-sair");
const usuario = JSON.parse(localStorage.getItem("la_usuario"));
if (!statusEl) return;
if (usuario) {
statusEl.innerHTML = "Conectado como " + usuario.nome + " (" + usuario.email + ")";
if (btnSair) btnSair.hidden = false;
} else {
statusEl.textContent = "Você não está conectado. Crie uma conta ou entre abaixo.";
if (btnSair) btnSair.hidden = true;
}
}
function solicitarConexao(nome, cidade) {
const conexoes = JSON.parse(localStorage.getItem("la_conexoes") || "[]");
if (!conexoes.some(function (c) { return c.nome === nome; })) {
conexoes.push({ nome: nome, cidade: cidade, status: "Aceito" });
localStorage.setItem("la_conexoes", JSON.stringify(conexoes));
}
renderizarConexoes();
alert("Conexão confirmada com " + nome + " (" + cidade + ")! Role até Minhas conexões para conversar.");
}
function renderizarConexoes() {
const listaDiv = document.getElementById("lista-conexoes");
if (!listaDiv) return;
const conexoes = JSON.parse(localStorage.getItem("la_conexoes") || "[]");
if (conexoes.length === 0) {
listaDiv.innerHTML = "Nenhuma solicitação enviada ainda. Clique em Conectar em algum morador acima.";
return;
}
listaDiv.innerHTML = conexoes.map(function (c) {
return (
'' +
'' + c.nome + ' — ' + c.cidade + ' (' + c.status + ')' +
'Conversar' +
''
);
}).join("");
}
function abrirConversa(nome, cidade) {
contatoAtivo = { nome: nome, cidade: cidade };
const secaoConversas = document.getElementById("conversas") || document.querySelector('[id*="conversa"]');
if (secaoConversas) {
const subtitulo = secaoConversas.querySelector("h3") || secaoConversas.querySelector("p");
if (subtitulo) subtitulo.innerHTML = "Conversando com " + nome + " (" + cidade + ")";
secaoConversas.scrollIntoView({ behavior: "smooth" });
}
}
function configurarChat() {
const secaoConversas = document.getElementById("conversas") || document.querySelector('[id*="conversa"]');
if (!secaoConversas) return;
const inputs = secaoConversas.querySelectorAll("input, textarea");
const inputMensagem = inputs[inputs.length - 1];
const botoes = secaoConversas.querySelectorAll("button");
const btnEnviar = botoes[botoes.length - 1];
if (!inputMensagem || !btnEnviar) return;
let historico = document.getElementById("historico-chat-la");
if (!historico) {
historico = document.createElement("div");
historico.id = "historico-chat-la";
historico.style.cssText = "min-height: 140px; max-height: 250px; overflow-y: auto; border: 1px solid #ddd; border-radius: 8px; padding: 12px; margin: 12px 0; display: flex; flex-direction: column; gap: 8px; background: #fafafa;";
historico.innerHTML = 'Selecione uma conexão e envie uma mensagem abaixo.';
inputMensagem.parentElement.insertBefore(historico, inputMensagem);
}
btnEnviar.addEventListener("click", function (e) {
e.preventDefault();
const texto = inputMensagem.value.trim();
if (!texto) return;
const nomeContato = contatoAtivo ? contatoAtivo.nome : "Morador Local";
const cidadeContato = contatoAtivo ? contatoAtivo.cidade : "seu destino";
historico.innerHTML += '' + texto + '';
inputMensagem.value = "";
historico.scrollTop = historico.scrollHeight;
setTimeout(function () {
historico.innerHTML += '' + nomeContato + ': Oi! Tudo ótimo por aqui em ' + cidadeContato + '. Sobre "' + texto + '", posso te ajudar sim! O que você gostaria de saber primeiro?';
historico.scrollTop = historico.scrollHeight;
}, 600);
});
}
function perguntarIA() {
const input = document.getElementById("ia-input");
const box = document.getElementById("ia-mensagens");
const pergunta = input.value.trim();
if (!pergunta) return;
box.innerHTML += '' + pergunta + '';
input.value = "";
let resposta = "Ótima pergunta! Filtre um morador desse destino na seção acima para conversar com quem já vive lá.";
const p = pergunta.toLowerCase();
if (p.includes("aluguel") || p.includes("morar")) {
resposta = "💡 Dica de Aluguel: Antes de fechar contrato, pergunte a um morador local sobre bairros seguros, transporte próximo e caução exigida.";
} else if (p.includes("custo") || p.includes("dinheiro") || p.includes("caro")) {
resposta = "💰 Custo de Vida: Moradia (40% a 50%) e alimentação são os maiores gastos. Moradores locais podem te passar valores reais de supermercado.";
} else if (p.includes("estudar") || p.includes("faculdade") || p.includes("idioma")) {
resposta = "🎓 Estudos: Procure moradores com a tag #estudos para saber sobre validação de diploma, bolsas e rotina universitária.";
} else if (p.includes("santiago") || p.includes("chile")) {
resposta = "🇨🇱 Santiago: O transporte público funciona com o cartão Bip! e bairros como Providencia e Ñuñoa são muito procurados por estudantes.";
}
setTimeout(function () {
box.innerHTML += '' + resposta + '';
box.scrollTop = box.scrollHeight;
}, 400);
}