// ==========================================
// 1. DADOS INICIAIS (MORADORES E CREATORS)
// ==========================================
const moradoresBanco = [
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

// ==========================================
// 2. INICIALIZAÇÃO DA PÁGINA
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  iniciarMapa();
  renderizarMoradores();
  renderizarCreators();
  atualizarStatusConta();
  renderizarConexoes();
  configurarFormularios();
});

// ==========================================
// 3. MAPA INTERATIVO (LEAFLET)
// ==========================================
function iniciarMapa() {
  const containerMapa = document.getElementById("mapa-destinos");
  if (!containerMapa || typeof L === "undefined") return;

  const mapa = L.map("mapa-destinos").setView([-14.2350, -51.9253], 3);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap"
  }).addTo(mapa);

  const destinos = [
    { nome: "Santiago, Chile", coords: [-33.4489, -70.6693], info: "18 moradores ativos" },
    { nome: "João Pessoa, Brasil", coords: [-7.1195, -34.8450], info: "12 moradores ativos" },
    { nome: "Lisboa, Portugal", coords: [38.7223, -9.1393], info: "28 moradores ativos" },
    { nome: "Dublin, Irlanda", coords: [53.3498, -6.2603], info: "19 moradores ativos" }
  ];

  destinos.forEach(d => {
    L.marker(d.coords).addTo(mapa).bindPopup(`<strong>${d.nome}</strong><br>${d.info}`);
  });
}

// ==========================================
// 4. BUSCA E RENDERIZAÇÃO DE MORADORES
// ==========================================
function renderizarMoradores(cidadeFiltro = "", objetivoFiltro = "") {
  const container = document.getElementById("lista-moradores");
  if (!container) return;

  const filtrados = moradoresBanco.filter(m => {
    const bateCidade = m.cidade.toLowerCase().includes(cidadeFiltro.toLowerCase());
    const bateObjetivo = !objetivoFiltro || m.objetivo === objetivoFiltro;
    return bateCidade && bateObjetivo;
  });

  if (filtrados.length === 0) {
    container.innerHTML = `<p>Nenhum morador encontrado para essa busca. Tente <strong>Santiago</strong>, <strong>Lisboa</strong>, <strong>João Pessoa</strong> ou <strong>Dublin</strong>.</p>`;
    return;
  }

  container.innerHTML = filtrados.map(m => `
    <article style="border: 1px solid #ddd; border-radius: 12px; padding: 16px; background: #fff;">
      <h3 style="margin: 0 0 4px 0;">${m.nome}</h3>
      <small style="color: #555;">📍 ${m.cidade} • Foco: ${m.objetivo}</small>
      <p style="margin: 12px 0; font-size: 0.95rem;">${m.bio}</p>
      <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;">
        ${m.temas.map(t => `<span style="background: #f2f2f2; padding: 3px 8px; border-radius: 6px; font-size: 0.8rem;">#${t}</span>`).join("")}
      </div>
      <button type="button" onclick="solicitarConexao('${m.nome}', '${m.cidade}')" style="width: 100%; padding: 10px; border: none; border-radius: 8px; background: #111; color: #fff; cursor: pointer;">
        Conectar com ${m.nome.split(" ")[0]}
      </button>
    </article>
  `).join("");
}

function renderizarCreators() {
  const container = document.getElementById("lista-creators");
  if (!container) return;

  container.innerHTML = creatorsBanco.map(c => `
    <article style="border: 1px solid #ddd; border-radius: 12px; padding: 16px; background: #fafafa;">
      <span style="font-size: 0.8rem; font-weight: bold; color: #0066cc;">🎬 ${c.destino}</span>
      <h3 style="margin: 8px 0;">${c.titulo}</h3>
      <p style="font-size: 0.9rem; color: #444;">${c.resumo}</p>
      <small style="color: #777;">Por ${c.autor}</small>
    </article>
  `).join("");
}

// ==========================================
// 5. CONTA, PERFIL, CONEXÕES E CHAT
// ==========================================
function configurarFormularios() {
  // Formulário de Busca
  const formBusca = document.getElementById("form-busca");
  if (formBusca) {
    formBusca.addEventListener("submit", (e) => {
      e.preventDefault();
      const cidade = document.getElementById("cidade").value.trim();
      const objetivo = document.getElementById("objetivo").value;
      renderizarMoradores(cidade, objetivo);
      document.getElementById("moradores").scrollIntoView({ behavior: "smooth" });
    });
  }

  // Formulário de Cadastro
  const formCadastro = document.getElementById("form-cadastro");
  if (formCadastro) {
    formCadastro.addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = document.getElementById("nome-cadastro").value.trim();
      const email = document.getElementById("email-cadastro").value.trim();
      localStorage.setItem("la_usuario", JSON.stringify({ nome, email }));
      atualizarStatusConta();
      renderizarConexoes();
      alert(`Conta criada com sucesso! Bem-vindo(a), ${nome}!`);
      formCadastro.reset();
    });
  }

  // Botão Sair
  const btnSair = document.getElementById("botao-sair");
  if (btnSair) {
    btnSair.addEventListener("click", () => {
      localStorage.removeItem("la_usuario");
      atualizarStatusConta();
      renderizarConexoes();
    });
  }
}

function atualizarStatusConta() {
  const statusEl = document.getElementById("status-conta");
  const btnSair = document.getElementById("botao-sair");
  const usuario = JSON.parse(localStorage.getItem("la_usuario"));

  if (!statusEl) return;

  if (usuario) {
    statusEl.innerHTML = `Conectado como <strong>${usuario.nome}</strong> (${usuario.email})`;
    if (btnSair) btnSair.hidden = false;
  } else {
    statusEl.textContent = "Você ainda não entrou na sua conta. Crie uma conta ou entre abaixo para salvar conexões.";
    if (btnSair) btnSair.hidden = true;
  }
}

function solicitarConexao(nome, cidade) {
  const conexoes = JSON.parse(localStorage.getItem("la_conexoes") || "[]");
  if (!conexoes.some(c => c.nome === nome)) {
    conexoes.push({ nome, cidade, status: "Aceito" });
    localStorage.setItem("la_conexoes", JSON.stringify(conexoes));
  }
  renderizarConexoes();
  alert(`Conexão confirmada com ${nome} (${cidade})! Veja na seção Minhas conexões.`);
}

function renderizarConexoes() {
  const secaoConexoes = document.getElementById("conexoes");
  if (!secaoConexoes) return;

  const conexoes = JSON.parse(localStorage.getItem("la_conexoes") || "[]");
  let listaDiv = document.getElementById("lista-conexoes-ativas");

  if (!listaDiv) {
    listaDiv = document.createElement("div");
    listaDiv.id = "lista-conexoes-ativas";
    listaDiv.style.marginTop = "12px";
    secaoConexoes.appendChild(listaDiv);
  }

  if (conexoes.length === 0) {
    listaDiv.innerHTML = "<p>Nenhuma conexão enviada ainda. Clique em <strong>Conectar</strong> em algum morador acima.</p>";
  } else {
    listaDiv.innerHTML = conexoes.map(c => `
      <div style="border: 1px solid #ddd; padding: 10px; border-radius: 8px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center;">
        <span><strong>${c.nome}</strong> — ${c.cidade} (<em>${c.status}</em>)</span>
        <button type="button" onclick="abrirConversa('${c.nome}')" style="padding: 6px 12px; border-radius: 6px; border: none; background: #111; color: #fff; cursor: pointer;">Conversar</button>
      </div>
    `).join("");
  }
}

function abrirConversa(nome) {
  const secaoConversas = document.getElementById("conversas");
  if (secaoConversas) {
    secaoConversas.scrollIntoView({ behavior: "smooth" });
    const titulo = secaoConversas.querySelector("h3") || secaoConversas;
    alert(`Conversa aberta com ${nome}! Role até a seção Conversas para enviar sua mensagem.`);
  }
}

// ==========================================
// 6. ASSISTENTE IA
// ==========================================
// ==========================================
// 6. ASSISTENTE IA
// ==========================================
function perguntarIA() {
  const input = document.getElementById("ia-input");
  const box = document.getElementById("ia-mensagens");
  const pergunta = input.value.trim();
  if (!pergunta) return;

  box.innerHTML += `<div style="background: #111; color: #fff; padding: 10px; border-radius: 8px; align-self: flex-end; max-width: 80%;">${pergunta}</div>`;
  input.value = "";

  let resposta = "Ótima pergunta! Filtre um morador desse destino na seção acima para conversar com quem já vive lá.";
  const p = pergunta.toLowerCase();

  if (p.includes("aluguel") || p.includes("morar")) {
    resposta = "💡 <strong>Dica de Aluguel:</strong> Antes de fechar contrato, pergunte a um morador local sobre bairros seguros, transporte próximo e caução exigida.";
  } else if (p.includes("custo") || p.includes("dinheiro") || p.includes("caro")) {
    resposta = "💰 <strong>Custo de Vida:</strong> Moradia (40% a 50%) e alimentação são os maiores gastos. Moradores locais podem te passar valores reais de supermercado.";
  } else if (p.includes("estudar") || p.includes("faculdade") || p.includes("idioma")) {
    resposta = "🎓 <strong>Estudos:</strong> Procure moradores com a tag <em>#estudos</em> para saber sobre validação de diploma, bolsas e rotina universitária.";
  } else if (p.includes("santiago") || p.includes("chile")) {
    resposta = "🇨🇱 <strong>Santiago:</strong> O transporte público (metrô e ônibus) funciona com o cartão Bip! e bairros como Providencia e Ñuñoa são muito procurados por estudantes.";
  }

  setTimeout(() => {
    box.innerHTML += `<div style="background: #e3f2fd; padding: 10px; border-radius: 8px; align-self: flex-start; max-width: 80%;">${resposta}</div>`;
    box.scrollTop = box.scrollHeight;
  }, 400);
}

