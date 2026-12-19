const configuracaoSupabase = window.LA_SUPABASE_CONFIG || {};
const chaveAnonSupabase = String(configuracaoSupabase.anonKey || "").trim();
const tamanhoMaximoFotoAvatar = 2 * 1024 * 1024;
const extensoesFotoAvatar = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};
const arquivosAvatarRecortados = Object.create(null);
const contagemNaoLidas = Object.create(null);
const idsMensagensVistas = new Set();
const supabaseConfigurado = Boolean(
  chaveAnonSupabase &&
  chaveAnonSupabase !== "COLE_SUA_ANON_KEY_AQUI"
);

function chaveSupabaseEhPrivada(chave) {
  if (chave.indexOf("sb_publishable_") === 0) return false;
  if (chave.indexOf("sb_secret_") === 0) return true;
  const partes = chave.split(".");
  if (partes.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(partes[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.role === "service_role";
  } catch (erro) {
    return false;
  }
}

let supabaseClient = null;
let erroConfiguracaoSupabase = null;
let estadoStatusSupabase = "";
let usuarioSupabase = null;
let canalRealtimeSupabase = null;
let intervaloMapaSupabase = null;
let listenerAuthSupabaseConfigurado = false;
let conversasSupabase = [];
let contatosConversasSupabase = {};
let erroPausaLocalizacaoSupabase = false;
let ultimaSincronizacaoLocalizacao = 0;
let filaOperacoesLocalizacaoSupabase = Promise.resolve();
let contextoAudioNotificacoes = null;
let somNotificacoesAtivo = false;
let estadoRecorteAvatar = {
  inputId: null,
  objectUrl: "",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  arraste: null
};

if (supabaseConfigurado) {
  if (chaveSupabaseEhPrivada(chaveAnonSupabase)) {
    erroConfiguracaoSupabase = "Esta parece ser uma chave secreta/service_role. Use somente a chave pública sb_publishable_ ou anon; nunca exponha uma chave secreta no navegador.";
  } else if (!window.supabase || typeof window.supabase.createClient !== "function") {
    erroConfiguracaoSupabase = "O SDK do Supabase não carregou. Verifique a conexão com a CDN e recarregue a página.";
  } else {
    try {
      supabaseClient = window.supabase.createClient(configuracaoSupabase.url, chaveAnonSupabase);
    } catch (erro) {
      erroConfiguracaoSupabase = "Não foi possível iniciar o Supabase: " + erro.message;
    }
  }
}

const usarSupabase = supabaseConfigurado;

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

const viajantesMapaDemo = [
  { id: "camila-torres", nome: "Camila Torres", avatar: "👩🏻‍💻", cidade: "Santiago", pais: "Chile", paisCode: "CL", regiao: "south-america", coordenadas: [-33.4489, -70.6693], interesses: ["Estudos", "Cultura", "Trilhas"], bio: "Estudante em Santiago e guia de cafés, trilhas e vida universitária.", online: true },
  { id: "mariana-costa", nome: "Mariana Costa", avatar: "👩🏽‍🌿", cidade: "João Pessoa", pais: "Brasil", paisCode: "BR", regiao: "south-america", coordenadas: [-7.1195, -34.8450], interesses: ["Praias", "Gastronomia", "Natureza"], bio: "Trabalho remotamente perto da praia e adoro compartilhar dicas locais.", online: true },
  { id: "lucas-mendes", nome: "Lucas Mendes", avatar: "🧑🏻‍🎓", cidade: "Lisboa", pais: "Portugal", paisCode: "PT", regiao: "europe", coordenadas: [38.7223, -9.1393], interesses: ["História", "Estudos", "Gastronomia"], bio: "Estudante em Lisboa, sempre em busca de um novo miradouro.", online: false },
  { id: "rafael-souza", nome: "Rafael Souza", avatar: "🧑🏽‍💻", cidade: "Dublin", pais: "Irlanda", paisCode: "IE", regiao: "europe", coordenadas: [53.3498, -6.2603], interesses: ["Tecnologia", "Música", "Cultura"], bio: "Desenvolvedor em Dublin. Posso ajudar com dicas de trabalho e bairros.", online: true },
  { id: "mei-lin", nome: "Mei Lin", avatar: "👩🏻‍🎨", cidade: "Taipei", pais: "Taiwan", paisCode: "TW", regiao: "east-asia", coordenadas: [25.0330, 121.5654], interesses: ["Arte", "Comida de rua", "Cultura"], bio: "Artista local apaixonada pelos mercados noturnos e pela cultura de Taipei.", online: true },
  { id: "aya-nakamura", nome: "Aya Nakamura", avatar: "👩🏻‍🏫", cidade: "Tóquio", pais: "Japão", paisCode: "JP", regiao: "east-asia", coordenadas: [35.6762, 139.6503], interesses: ["Design", "Culinária", "Trens"], bio: "Professora em Tóquio. Compartilho passeios tranquilos e lugares favoritos.", online: false }
];

let viajantesMapa = usarSupabase ? [] : viajantesMapaDemo.slice();

const vistasMapa = {
  all: { centro: [20, 0], zoom: 2 },
  "south-america": { centro: [-15, -60], zoom: 3 },
  europe: { centro: [50, 12], zoom: 4 },
  "east-asia": { centro: [30, 122], zoom: 3 },
  BR: { centro: [-14, -52], zoom: 4 },
  CL: { centro: [-33.4, -70.7], zoom: 5 },
  PT: { centro: [39.5, -8], zoom: 6 },
  IE: { centro: [53.3, -8], zoom: 6 },
  TW: { centro: [23.7, 120.9], zoom: 7 },
  JP: { centro: [36.2, 138], zoom: 5 }
};

let conversaAtivaId = null;
let watcherLocalizacao = null;
let mapaDestinosLeaflet = null;
let marcadoresViajantesMapa = [];
let marcadorUsuarioMapa = null;
let filtroAtualMapa = { tipo: "all", valor: "all" };

function obterTelaParaHash(hash) {
  const id = String(hash || "").replace(/^#/, "");
  if (!id || id === "inicio") return "inicio";
  const alvo = document.getElementById(decodeURIComponent(id));
  const tela = alvo && alvo.closest("[data-tela]");
  return tela ? tela.dataset.tela : null;
}

function ativarTelaPeloHash(rolarTopo) {
  const hash = window.location.hash || "#inicio";
  const id = decodeURIComponent(hash.slice(1));
  const telaAtiva = obterTelaParaHash(hash) || "inicio";
  const subtelaConta = telaAtiva === "conta"
    ? (document.getElementById(id) && document.getElementById(id).dataset.subtela) || "perfil"
    : "";

  document.querySelectorAll("main [data-tela]").forEach(function (elemento) {
    const visivel = elemento.dataset.tela === telaAtiva &&
      (telaAtiva !== "conta" || elemento.dataset.subtela === subtelaConta);
    elemento.hidden = !visivel;
  });

  document.querySelectorAll(".cabecalho nav a[href^='#']").forEach(function (link) {
    const rotaLink = obterTelaParaHash(link.getAttribute("href"));
    const linkAtivo = rotaLink === telaAtiva &&
      (telaAtiva !== "conta" || link.getAttribute("href").slice(1) === id);
    if (linkAtivo) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (telaAtiva === "explorar" && mapaDestinosLeaflet) {
    window.requestAnimationFrame(function () {
      mapaDestinosLeaflet.invalidateSize({ pan: false });
    });
  }
  if (rolarTopo) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function navegarParaHash(id) {
  const hash = "#" + encodeURIComponent(id);
  if (window.location.hash !== hash) {
    window.history.pushState(null, "", hash);
  }
  ativarTelaPeloHash(true);
}

function configurarNavegacaoTelas() {
  ativarTelaPeloHash(false);

  document.addEventListener("click", function (evento) {
    if (evento.defaultPrevented) return;
    const link = evento.target.closest("a[href^='#']");
    if (!link) return;
    const hash = link.getAttribute("href").slice(1);
    if (!hash || !obterTelaParaHash(hash)) return;
    evento.preventDefault();
    navegarParaHash(hash);
  });

  window.addEventListener("hashchange", function () {
    ativarTelaPeloHash(true);
  });
  window.addEventListener("popstate", function () {
    ativarTelaPeloHash(true);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  configurarNavegacaoTelas();
  iniciarMapa();
  renderizarMoradores();
  renderizarCreators();
  restaurarUsuarioAtivo();
  carregarPerfilSalvo();
  atualizarStatusConta();
  renderizarConexoes();
  configurarModalTermos();
  configurarConsentimentoCookies();
  configurarFormularios();
  configurarRecorteAvatar();
  configurarUploadsAvatar();
  configurarChat();
  configurarAssistenteTurismo();
  inicializarSupabase().catch(function (erro) {
    definirStatusSupabase("Falha ao iniciar o Supabase: " + erro.message, true);
  });
});

function iniciarMapa() {
  const containerMapa = document.getElementById("mapa-destinos");
  if (!containerMapa) return;
  if (typeof L === "undefined") {
    document.getElementById("status-mapa").textContent =
      "Não foi possível carregar o mapa. Verifique a conexão e recarregue a página.";
    return;
  }

  if (usuarioSupabase && canalRealtimeSupabase) return;

  mapaDestinosLeaflet = L.map(containerMapa, {
    scrollWheelZoom: true,
    zoomControl: true
  }).setView(vistasMapa.all.centro, vistasMapa.all.zoom);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap contributors</a>"
  }).addTo(mapaDestinosLeaflet);

  renderizarMarcadoresMapa();

  configurarFiltrosMapa();
  renderizarViajantesMapa();
  atualizarMarcadorUsuarioMapa();
}

function renderizarMarcadoresMapa() {
  if (!mapaDestinosLeaflet) return;
  marcadoresViajantesMapa.forEach(function (item) {
    mapaDestinosLeaflet.removeLayer(item.marcador);
  });

  marcadoresViajantesMapa = viajantesMapa.map(function (viajante) {
    const marcador = L.marker(viajante.coordenadas, {
      icon: criarIconeViajanteMapa(viajante),
      title: viajante.nome + " — " + viajante.cidade
    }).addTo(mapaDestinosLeaflet);

    marcador.bindPopup(criarPopupViajanteMapa(viajante), { maxWidth: 280 });
    marcador.on("popupopen", function (evento) {
      const botaoConversar = evento.popup.getElement().querySelector("[data-popup-conversa]");
      if (botaoConversar) {
        botaoConversar.addEventListener("click", function () {
          abrirConversa(viajante.nome, viajante.cidade, viajante.avatar, viajante.id)
            .catch(mostrarErroChat);
        });
      }
    });

    return { viajante: viajante, marcador: marcador };
  });
}

function criarIconeViajanteMapa(viajante, proprio) {
  const classe = proprio ? "marcador-viajante marcador-proprio" : "marcador-viajante";
  const avatar = proprio ? (viajante.profile.avatar || "🌍") : viajante.avatar;
  const nome = proprio ? viajante.name : viajante.nome;
  const presenca = proprio
    ? '<span class="marcador-presenca marcador-presenca-proprio" aria-hidden="true"></span>'
    : '<span class="marcador-presenca ' + (viajante.online ? "online" : "offline") + '" aria-hidden="true"></span>';

  return L.divIcon({
    className: "icone-marcador-mapa",
    html: '<span class="' + classe + '">' + criarAvatarMarkup(avatar, nome, "marcador-avatar") + presenca + '</span>',
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -22]
  });
}

function criarPopupViajanteMapa(viajante) {
  const interesses = viajante.interesses.map(function (interesse) {
    return '<span class="tag-popup-mapa">' + escaparHTML(interesse) + '</span>';
  }).join("");
  const status = viajante.online ? "Online agora" : "Offline";

  return (
    '<article class="popup-viajante-mapa">' +
      '<div class="popup-viajante-cabecalho">' +
        criarAvatarMarkup(viajante.avatar, viajante.nome, "popup-viajante-avatar") +
        '<div><h3>' + escaparHTML(viajante.nome) + '</h3>' +
          '<p>' + escaparHTML(viajante.cidade) + ', ' + escaparHTML(viajante.pais) + '</p></div>' +
      '</div>' +
      '<p class="popup-viajante-bio">' + escaparHTML(viajante.bio) + '</p>' +
      '<div class="popup-viajante-interesses">' + interesses + '</div>' +
      '<p class="popup-viajante-status"><span class="indicador-presenca ' + (viajante.online ? "online" : "offline") + '"></span>' + status + '</p>' +
      '<button type="button" class="botao-popup-conversa" data-popup-conversa="' + escaparHTML(viajante.id) + '">Conversar</button>' +
    '</article>'
  );
}

function criarPopupUsuarioMapa(usuario) {
  const local = usuario.profile.currentLocation;
  const cidade = [local.city, local.country].filter(Boolean).map(escaparHTML).join(", ");
  const interesses = usuario.profile.travelInterests.length
    ? escaparHTML(usuario.profile.travelInterests.join(", "))
    : "Interesses não informados";

  return (
    '<article class="popup-viajante-mapa popup-usuario-mapa">' +
      '<div class="popup-viajante-cabecalho">' +
        criarAvatarMarkup(usuario.profile.avatar, usuario.name, "popup-viajante-avatar") +
        '<div><h3>' + escaparHTML(usuario.name) + '</h3>' +
          '<p>' + (cidade || "Sua localização atual") + '</p></div>' +
      '</div>' +
      '<p class="popup-viajante-bio">' + escaparHTML(usuario.profile.bio || "Seu marcador privado está ativo.") + '</p>' +
      '<p class="popup-viajante-interesses">' + interesses + '</p>' +
      '<p class="nota-popup-privacidade">' +
        (usarSupabase
          ? "Sua localização é visível somente a usuários autenticados enquanto o compartilhamento estiver ativo."
          : "Este marcador só aparece para você neste navegador.") +
      '</p>' +
    '</article>'
  );
}

function configurarFiltrosMapa() {
  const filtros = document.getElementById("filtros-mapa");
  const botaoMinhaLocalizacao = document.getElementById("botao-minha-localizacao");
  const listas = document.querySelectorAll("#lista-viajantes-mapa, #lista-viajantes-conexoes");

  if (filtros) {
    filtros.addEventListener("click", function (evento) {
      const botao = evento.target.closest("[data-tipo-filtro]");
      if (!botao || !filtros.contains(botao)) return;
      aplicarFiltroMapa(botao.dataset.tipoFiltro, botao.dataset.valorFiltro);
    });
  }

  listas.forEach(function (lista) {
    lista.addEventListener("click", function (evento) {
      const botao = evento.target.closest("[data-centralizar-viajante]");
      if (!botao || !lista.contains(botao)) return;
      centralizarViajanteMapa(botao.dataset.centralizarViajante);
    });
  });

  if (botaoMinhaLocalizacao) {
    botaoMinhaLocalizacao.addEventListener("click", function () {
      const usuario = obterUsuarioAtivo();
      if (!mapaDestinosLeaflet || !usuario || !usuario.privacy.locationSharing.enabled) return;
      const localizacao = usuario.privacy.locationSharing;
      if (localizacao.status !== "active" || !Number.isFinite(localizacao.latitude) || !Number.isFinite(localizacao.longitude)) return;
      mapaDestinosLeaflet.flyTo([localizacao.latitude, localizacao.longitude], Math.max(mapaDestinosLeaflet.getZoom(), 12), { duration: 1.2 });
      if (marcadorUsuarioMapa) marcadorUsuarioMapa.openPopup();
    });
  }
}

function aplicarFiltroMapa(tipo, valor) {
  const vista = tipo === "all" ? vistasMapa.all : vistasMapa[valor];
  if (!vista || !mapaDestinosLeaflet) return;

  filtroAtualMapa = { tipo: tipo, valor: valor };
  mapaDestinosLeaflet.flyTo(vista.centro, vista.zoom, { duration: 1.2 });

  document.querySelectorAll("#filtros-mapa [data-tipo-filtro]").forEach(function (botao) {
    const ativo = botao.dataset.tipoFiltro === tipo && botao.dataset.valorFiltro === valor;
    botao.classList.toggle("ativo", ativo);
    botao.setAttribute("aria-pressed", String(ativo));
  });

  marcadoresViajantesMapa.forEach(function (item) {
    const corresponde = viajanteCorrespondeAoFiltro(item.viajante);
    item.marcador.setOpacity(corresponde ? 1 : 0.28);
    item.marcador.setZIndexOffset(corresponde ? 100 : 0);
  });

  renderizarViajantesMapa();
}

function viajanteCorrespondeAoFiltro(viajante) {
  if (filtroAtualMapa.tipo === "country") return viajante.paisCode === filtroAtualMapa.valor;
  if (filtroAtualMapa.tipo === "region") return viajante.regiao === filtroAtualMapa.valor;
  return true;
}

function obterContagemNaoLidas(id) {
  return Math.max(0, Number(contagemNaoLidas[id]) || 0);
}

function criarBadgeNaoLidas(contagem, classe) {
  if (!contagem) return "";
  const texto = contagem > 99 ? "99+" : String(contagem);
  return '<span class="' + classe + '" aria-label="' + contagem + ' mensagens não lidas">' +
    texto + '</span>';
}

function atualizarBadgeMenuNaoLidas() {
  const badge = document.getElementById("badge-nav-nao-lidas");
  if (!badge) return;
  const total = Object.keys(contagemNaoLidas).reduce(function (soma, id) {
    return soma + obterContagemNaoLidas(id);
  }, 0);
  badge.hidden = total === 0;
  badge.textContent = total > 99 ? "99+" : String(total);
  badge.setAttribute("aria-label", total + (total === 1 ? " mensagem não lida" : " mensagens não lidas"));
}

function marcarConversaComoLida(id) {
  if (!id || !obterContagemNaoLidas(id)) return;
  delete contagemNaoLidas[id];
  atualizarBadgeMenuNaoLidas();
  renderizarViajantesMapa();
  renderizarListaConversas();
}

function registrarMensagemNaoLida(id) {
  if (!id) return;
  contagemNaoLidas[id] = obterContagemNaoLidas(id) + 1;
  atualizarBadgeMenuNaoLidas();
  renderizarViajantesMapa();
  renderizarListaConversas();
}

function renderizarViajantesMapa() {
  const listas = [
    document.getElementById("lista-viajantes-mapa"),
    document.getElementById("lista-viajantes-conexoes")
  ].filter(Boolean);
  const status = document.getElementById("status-mapa");
  const statusRede = document.getElementById("status-rede-viajantes");
  const quantidade = document.getElementById("quantidade-viajantes-mapa");
  if (!listas.length || !status || !quantidade) return;

  if (usarSupabase && !usuarioSupabase) {
    quantidade.textContent = "";
    listas.forEach(function (lista) {
      lista.innerHTML = '<p class="estado-lista-conversas">Entre para ver viajantes que estão compartilhando a localização.</p>';
    });
    status.textContent = "Os perfis e as localizações são exibidos somente para usuários autenticados.";
    if (statusRede) statusRede.textContent = status.textContent;
    return;
  }

  const visiveis = viajantesMapa.filter(viajanteCorrespondeAoFiltro);
  const botaoAtivo = document.querySelector("#filtros-mapa .filtro-mapa.ativo");
  const tituloFiltro = botaoAtivo ? botaoAtivo.textContent.trim() : "Mundo";
  quantidade.textContent = visiveis.length + (visiveis.length === 1 ? " viajante" : " viajantes");
  status.textContent = usarSupabase && visiveis.length === 0
    ? "Nenhum perfil com localização ativa foi encontrado em " + tituloFiltro + "."
    : visiveis.length + (visiveis.length === 1 ? " pessoa encontrada em " : " pessoas encontradas em ") + tituloFiltro + ".";
  if (statusRede) {
    statusRede.textContent = viajantesMapa.length
      ? viajantesMapa.length + (viajantesMapa.length === 1 ? " perfil ativo disponível." : " perfis ativos disponíveis.")
      : "Nenhum perfil ativo está disponível no momento.";
  }

  if (!visiveis.length) {
    const mensagem = usarSupabase
      ? '<p class="estado-lista-conversas">Quando alguém compartilhar a localização, aparecerá aqui.</p>'
      : "";
    const listaMapa = document.getElementById("lista-viajantes-mapa");
    if (listaMapa) listaMapa.innerHTML = mensagem;
  }

  function criarCartoesViajantes(viajantes) {
    return viajantes.map(function (viajante) {
      const interesses = viajante.interesses.map(function (interesse) {
        return '<span class="tag-interesse-mapa">' + escaparHTML(interesse) + '</span>';
      }).join("");
      const badgeNaoLidas = criarBadgeNaoLidas(obterContagemNaoLidas(viajante.id), "badge-conversa");

      return (
        '<article class="cartao-viajante-mapa">' +
          criarAvatarMarkup(viajante.avatar, viajante.nome, "avatar-viajante-mapa") +
          '<div class="dados-viajante-mapa">' +
            '<h4>' + escaparHTML(viajante.nome) + badgeNaoLidas + '</h4>' +
            '<p>' + escaparHTML(viajante.cidade) + ', ' + escaparHTML(viajante.pais) + '</p>' +
            '<div class="interesses-viajante-mapa">' + interesses + '</div>' +
            '<span class="status-viajante-mapa ' + (viajante.online ? "online" : "offline") + '">' +
              '<span class="indicador-presenca ' + (viajante.online ? "online" : "offline") + '"></span>' +
              (viajante.online ? "Online" : "Offline") +
            '</span>' +
          '</div>' +
          '<button type="button" class="botao-ver-viajante" data-centralizar-viajante="' + escaparHTML(viajante.id) + '">Ver no mapa</button>' +
        '</article>'
      );
    }).join("");
  }

  const listaMapa = document.getElementById("lista-viajantes-mapa");
  const listaConexoes = document.getElementById("lista-viajantes-conexoes");
  if (visiveis.length && listaMapa) listaMapa.innerHTML = criarCartoesViajantes(visiveis);
  if (listaConexoes) {
    listaConexoes.innerHTML = viajantesMapa.length
      ? criarCartoesViajantes(viajantesMapa)
      : usarSupabase
        ? '<p class="estado-lista-conversas">Quando alguém compartilhar a localização, aparecerá aqui.</p>'
        : "";
  }
}

function centralizarViajanteMapa(id) {
  const item = marcadoresViajantesMapa.find(function (registro) {
    return registro.viajante.id === id;
  });
  if (!item || !mapaDestinosLeaflet) return;

  if (obterTelaParaHash(window.location.hash) !== "explorar") {
    navegarParaHash("explorar");
  }
  mapaDestinosLeaflet.flyTo(item.viajante.coordenadas, Math.max(6, Math.min(mapaDestinosLeaflet.getZoom(), 12)), { duration: 1 });
  item.marcador.openPopup();
}

function atualizarMarcadorUsuarioMapa() {
  const botao = document.getElementById("botao-minha-localizacao");
  const status = document.getElementById("status-minha-localizacao");
  const usuario = obterUsuarioAtivo();
  const localizacao = usuario && usuario.privacy.locationSharing;
  const ativa = Boolean(
    mapaDestinosLeaflet &&
    usuario &&
    localizacao &&
    localizacao.enabled &&
    localizacao.status === "active" &&
    Number.isFinite(localizacao.latitude) &&
    Number.isFinite(localizacao.longitude)
  );

  if (botao) botao.disabled = !ativa;
  if (!ativa) {
    if (marcadorUsuarioMapa && mapaDestinosLeaflet) {
      mapaDestinosLeaflet.removeLayer(marcadorUsuarioMapa);
      marcadorUsuarioMapa = null;
    }
    if (status) {
      status.textContent = usuario
        ? "Ative o compartilhamento em tempo real no seu perfil para usar este atalho."
        : "Entre na sua conta e ative o compartilhamento de localização no perfil.";
    }
    return;
  }

  const coordenadas = [localizacao.latitude, localizacao.longitude];
  if (!marcadorUsuarioMapa) {
    marcadorUsuarioMapa = L.marker(coordenadas, {
      icon: criarIconeViajanteMapa(usuario, true),
      title: "Minha localização",
      zIndexOffset: 1000
    }).addTo(mapaDestinosLeaflet);
    marcadorUsuarioMapa.bindPopup(criarPopupUsuarioMapa(usuario), { maxWidth: 280 });
  } else {
    marcadorUsuarioMapa.setLatLng(coordenadas);
    marcadorUsuarioMapa.setIcon(criarIconeViajanteMapa(usuario, true));
    marcadorUsuarioMapa.setPopupContent(criarPopupUsuarioMapa(usuario));
  }

  if (status) status.textContent = "Seu marcador é privado e aparece apenas neste navegador.";
  if (status && usarSupabase) {
    status.textContent = "Seu marcador é exibido para usuários autenticados enquanto o compartilhamento estiver ativo.";
  }
}

function obterTodosMoradores() {
  if (usarSupabase) return moradoresIniciais;
  const extras = JSON.parse(localStorage.getItem("la_moradores_extras") || "[]");
  return extras.concat(moradoresIniciais);
}

function renderizarMoradores(cidadeFiltro, objetivoFiltro, temasFiltro) {
  cidadeFiltro = cidadeFiltro || "";
  objetivoFiltro = objetivoFiltro || "";
  temasFiltro = temasFiltro || [];
  const container = document.getElementById("lista-moradores");
  if (!container) return;
  container.onclick = function (event) {
    const botao = event.target.closest(".botao-conexao");
    if (botao && container.contains(botao)) {
      solicitarConexao(botao.dataset.nome, botao.dataset.cidade);
    }
  };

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
      return '<span class="tag-interesse">#' + escaparHTML(t) + '</span>';
    }).join("");
    return (
      '<article class="cartao-morador">' +
        '<h3>' + escaparHTML(m.nome) + '</h3>' +
        '<small class="cartao-morador-meta">📍 ' + escaparHTML(m.cidade) + ' • Foco: ' + escaparHTML(m.objetivo) + '</small>' +
        '<p class="cartao-morador-bio">' + escaparHTML(m.bio) + '</p>' +
        '<div class="cartao-morador-interesses">' + tags + '</div>' +
        '<button type="button" class="botao-conexao" data-nome="' + escaparHTML(m.nome) + '" data-cidade="' + escaparHTML(m.cidade) + '">' +
          'Conectar com ' + escaparHTML(m.nome.split(" ")[0]) +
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
      '<article class="cartao-creator">' +
        '<span class="destino-creator">🎬 ' + c.destino + '</span>' +
        '<h3 class="titulo-creator">' + c.titulo + '</h3>' +
        '<p class="resumo-creator">' + c.resumo + '</p>' +
        '<small class="autor-creator">Por ' + c.autor + '</small>' +
      '</article>'
    );
  }).join("");
}

function escaparHTML(valor) {
  return String(valor == null ? "" : valor).replace(/[&<>"']/g, function (caractere) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[caractere];
  });
}

function obterIniciaisAvatar(nome) {
  const palavras = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (!palavras.length) return "?";
  const primeira = Array.from(palavras[0])[0] || "";
  const ultima = palavras.length > 1
    ? Array.from(palavras[palavras.length - 1])[0] || ""
    : Array.from(palavras[0])[1] || primeira;
  return (primeira + ultima).toLocaleUpperCase("pt-BR");
}

function obterUrlPublicaAvatar(avatar) {
  if (typeof avatar !== "string" || !avatar.trim()) return "";
  try {
    const url = new URL(avatar);
    const baseSupabase = new URL(configuracaoSupabase.url);
    const caminhoPublico = "/storage/v1/object/public/avatars/";
    if (
      url.protocol !== "https:" ||
      url.origin !== baseSupabase.origin ||
      url.pathname.indexOf(caminhoPublico) === -1
    ) return "";
    return url.href;
  } catch (erro) {
    return "";
  }
}

function criarAvatarMarkup(avatar, nome, classe) {
  const src = obterSrcAvatar(avatar);
  if (src) {
    return '<img class="' + classe + ' avatar-foto" src="' + escaparHTML(src) + '" alt="" decoding="async" referrerpolicy="no-referrer">';
  }
  return '<span class="' + classe + ' avatar-iniciais" aria-hidden="true">' +
    escaparHTML(obterIniciaisAvatar(nome)) +
    '</span>';
}

function obterSrcAvatar(avatar) {
  const url = obterUrlPublicaAvatar(avatar);
  if (url) return url;
  if (
    !usarSupabase &&
    typeof avatar === "string" &&
    avatar.length <= 800000 &&
    /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)
  ) return avatar;
  return "";
}

function renderizarAvatarElemento(elemento, avatar, nome) {
  if (!elemento) return;
  elemento.innerHTML = criarAvatarMarkup(avatar, nome, "avatar-renderizado");
}

function validarFotoAvatar(arquivo) {
  if (!arquivo) return "";
  if (!Object.prototype.hasOwnProperty.call(extensoesFotoAvatar, arquivo.type)) {
    return "Formato não aceito. Escolha uma imagem JPG, PNG ou WebP.";
  }
  if (arquivo.size > tamanhoMaximoFotoAvatar) {
    return "A foto deve ter no máximo 2 MB.";
  }
  return "";
}

async function enviarFotoAvatar(arquivo, usuarioId) {
  const erroValidacao = validarFotoAvatar(arquivo);
  if (erroValidacao) throw new Error(erroValidacao);
  if (!supabaseClient || !usuarioId) {
    throw new Error("Entre na sua conta antes de enviar uma foto.");
  }

  const identificador = window.crypto && typeof window.crypto.randomUUID === "function"
    ? window.crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2);
  const caminho = usuarioId + "/" + identificador + "." + extensoesFotoAvatar[arquivo.type];
  const { error } = await supabaseClient.storage
    .from("avatars")
    .upload(caminho, arquivo, {
      cacheControl: "3600",
      contentType: arquivo.type,
      upsert: false
    });
  if (error) throw error;

  const resultado = supabaseClient.storage.from("avatars").getPublicUrl(caminho);
  const publicUrl = resultado.data && resultado.data.publicUrl;
  if (!publicUrl || !obterUrlPublicaAvatar(publicUrl)) {
    try {
      await removerFotoAvatar(caminho);
    } catch (erroRemocao) {
      throw new Error("O Supabase não retornou uma URL pública válida e a limpeza do arquivo falhou: " + erroRemocao.message);
    }
    throw new Error("O Supabase não retornou uma URL pública válida para a foto.");
  }
  return { caminho: caminho, url: publicUrl };
}

function obterCaminhoAvatarDoUsuario(avatar, usuarioId) {
  const url = obterUrlPublicaAvatar(avatar);
  if (!url) return "";
  const marcador = "/storage/v1/object/public/avatars/";
  const caminhoCodificado = new URL(url).pathname.split(marcador)[1];
  if (!caminhoCodificado) return "";
  let caminho;
  try {
    caminho = decodeURIComponent(caminhoCodificado);
  } catch (erro) {
    return "";
  }
  return caminho.indexOf(usuarioId + "/") === 0 ? caminho : "";
}

async function removerFotoAvatar(caminho) {
  if (!supabaseClient || !caminho) return;
  const { error } = await supabaseClient.storage.from("avatars").remove([caminho]);
  if (error) throw error;
}

function atualizarPreviaAvatar(input, preview, nome, status) {
  if (!preview) return;
  const arquivo = input && arquivosAvatarRecortados[input.id];
  const objectUrlAnterior = preview.dataset.objectUrl;
  preview.textContent = "";
  if (preview.dataset.objectUrl) {
    URL.revokeObjectURL(objectUrlAnterior);
    delete preview.dataset.objectUrl;
  }

  if (arquivo) {
    const imagem = document.createElement("img");
    const objectUrl = URL.createObjectURL(arquivo);
    preview.dataset.objectUrl = objectUrl;
    imagem.className = "avatar-preview-imagem";
    imagem.src = objectUrl;
    imagem.alt = "";
    preview.appendChild(imagem);
    return;
  }

  const avatar = preview.dataset.avatarUrl || "";
  const src = obterSrcAvatar(avatar);
  if (src) {
    const imagem = document.createElement("img");
    imagem.className = "avatar-preview-imagem";
    imagem.src = src;
    imagem.alt = "";
    if (src.indexOf("https://") === 0) imagem.referrerPolicy = "no-referrer";
    preview.appendChild(imagem);
    if (status) status.textContent = "Foto atual. Selecione outra para substituí-la.";
    return;
  }

  const iniciais = document.createElement("span");
  iniciais.className = "avatar-iniciais";
  iniciais.textContent = obterIniciaisAvatar(nome);
  preview.appendChild(iniciais);
  if (status) status.textContent = "Sem foto; suas iniciais serão exibidas.";
}

function atualizarPosicaoImagemRecorte() {
  const area = document.getElementById("area-recorte-avatar");
  const imagem = document.getElementById("imagem-recorte-avatar");
  if (!area || !imagem || !imagem.naturalWidth || !imagem.naturalHeight) return;
  const tamanho = area.clientWidth;
  const escalaBase = Math.max(tamanho / imagem.naturalWidth, tamanho / imagem.naturalHeight);
  const largura = imagem.naturalWidth * escalaBase * estadoRecorteAvatar.zoom;
  const altura = imagem.naturalHeight * escalaBase * estadoRecorteAvatar.zoom;
  const esquerdaCentral = (tamanho - largura) / 2;
  const topoCentral = (tamanho - altura) / 2;
  const limiteX = Math.abs(esquerdaCentral);
  const limiteY = Math.abs(topoCentral);
  estadoRecorteAvatar.offsetX = Math.max(-limiteX, Math.min(limiteX, estadoRecorteAvatar.offsetX));
  estadoRecorteAvatar.offsetY = Math.max(-limiteY, Math.min(limiteY, estadoRecorteAvatar.offsetY));
  imagem.style.width = largura + "px";
  imagem.style.height = altura + "px";
  imagem.style.left = (esquerdaCentral + estadoRecorteAvatar.offsetX) + "px";
  imagem.style.top = (topoCentral + estadoRecorteAvatar.offsetY) + "px";
}

function abrirRecorteAvatar(input, arquivo, status) {
  const dialogo = document.getElementById("modal-recorte-avatar");
  const imagem = document.getElementById("imagem-recorte-avatar");
  const zoom = document.getElementById("zoom-recorte-avatar");
  if (!dialogo || !imagem || !zoom) {
    if (status) status.textContent = "O editor de recorte não está disponível.";
    return;
  }
  if (estadoRecorteAvatar.objectUrl) URL.revokeObjectURL(estadoRecorteAvatar.objectUrl);
  estadoRecorteAvatar.inputId = input.id;
  estadoRecorteAvatar.zoom = 1;
  estadoRecorteAvatar.offsetX = 0;
  estadoRecorteAvatar.offsetY = 0;
  estadoRecorteAvatar.arraste = null;
  estadoRecorteAvatar.objectUrl = URL.createObjectURL(arquivo);
  zoom.value = "1";
  imagem.onload = atualizarPosicaoImagemRecorte;
  imagem.onerror = function () {
    const statusRecorte = document.getElementById("status-recorte-avatar");
    if (statusRecorte) statusRecorte.textContent = "Não foi possível abrir esta imagem. Tente outro arquivo.";
  };
  imagem.src = estadoRecorteAvatar.objectUrl;
  document.getElementById("status-recorte-avatar").textContent = "";
  if (typeof dialogo.showModal === "function") dialogo.showModal();
  else dialogo.setAttribute("open", "");
}

function cancelarRecorteAvatar() {
  const inputId = estadoRecorteAvatar.inputId;
  const dialogo = document.getElementById("modal-recorte-avatar");
  const imagem = document.getElementById("imagem-recorte-avatar");
  if (inputId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(inputId === "foto-cadastro"
      ? "preview-avatar-cadastro"
      : "preview-avatar-perfil");
    const nome = document.getElementById(inputId === "foto-cadastro" ? "nome-cadastro" : "nome-perfil");
    const status = document.getElementById(inputId === "foto-cadastro"
      ? "status-foto-cadastro"
      : "status-foto-perfil");
    delete arquivosAvatarRecortados[inputId];
    if (input) input.value = "";
    atualizarPreviaAvatar(input, preview, nome ? nome.value : "");
    if (status) status.textContent = "Recorte cancelado. A foto anterior foi mantida.";
  }
  estadoRecorteAvatar.inputId = null;
  estadoRecorteAvatar.arraste = null;
  if (estadoRecorteAvatar.objectUrl) URL.revokeObjectURL(estadoRecorteAvatar.objectUrl);
  estadoRecorteAvatar.objectUrl = "";
  if (imagem) imagem.removeAttribute("src");
  if (dialogo && dialogo.open) dialogo.close();
  else if (dialogo) dialogo.removeAttribute("open");
}

function criarBlobCanvas(canvas, tipo, qualidade) {
  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      if (!blob) {
        reject(new Error("O navegador não conseguiu processar a imagem."));
        return;
      }
      resolve(blob);
    }, tipo, qualidade);
  });
}

async function gerarArquivoAvatarRecortado() {
  const area = document.getElementById("area-recorte-avatar");
  const imagem = document.getElementById("imagem-recorte-avatar");
  if (!area || !imagem || !imagem.naturalWidth || !imagem.naturalHeight) {
    throw new Error("A imagem ainda não terminou de carregar.");
  }
  const tamanhoArea = area.clientWidth;
  const escalaBase = Math.max(tamanhoArea / imagem.naturalWidth, tamanhoArea / imagem.naturalHeight);
  const escala = escalaBase * estadoRecorteAvatar.zoom;
  const largura = imagem.naturalWidth * escala;
  const altura = imagem.naturalHeight * escala;
  const esquerda = (tamanhoArea - largura) / 2 + estadoRecorteAvatar.offsetX;
  const topo = (tamanhoArea - altura) / 2 + estadoRecorteAvatar.offsetY;
  const tamanhoOrigem = tamanhoArea / escala;
  const origemX = Math.max(0, Math.min(imagem.naturalWidth - tamanhoOrigem, -esquerda / escala));
  const origemY = Math.max(0, Math.min(imagem.naturalHeight - tamanhoOrigem, -topo / escala));
  const limiteFinal = usarSupabase ? 1800000 : 180000;
  const canvas = document.createElement("canvas");
  const tamanhos = [512, 384, 256];
  const qualidades = [0.9, 0.84, 0.78, 0.72, 0.65];

  for (const tamanho of tamanhos) {
    canvas.width = tamanho;
    canvas.height = tamanho;
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("O navegador não disponibilizou o Canvas para recortar a foto.");
    contexto.imageSmoothingEnabled = true;
    contexto.imageSmoothingQuality = "high";
    contexto.drawImage(
      imagem,
      origemX,
      origemY,
      tamanhoOrigem,
      tamanhoOrigem,
      0,
      0,
      tamanho,
      tamanho
    );

    for (const tipo of ["image/webp", "image/jpeg"]) {
      for (const qualidade of qualidades) {
        const blob = await criarBlobCanvas(canvas, tipo, qualidade);
        if (blob.type === tipo && blob.size <= limiteFinal) {
          const extensao = tipo === "image/webp" ? "webp" : "jpg";
          return new File([blob], "avatar-" + Date.now() + "." + extensao, { type: tipo });
        }
      }
    }
  }
  throw new Error("Não foi possível reduzir a foto para o limite de armazenamento. Tente uma imagem mais simples.");
}

function configurarRecorteAvatar() {
  const dialogo = document.getElementById("modal-recorte-avatar");
  const area = document.getElementById("area-recorte-avatar");
  const imagem = document.getElementById("imagem-recorte-avatar");
  const zoom = document.getElementById("zoom-recorte-avatar");
  const confirmar = document.getElementById("confirmar-recorte-avatar");
  const cancelar = document.getElementById("cancelar-recorte-avatar");
  if (!dialogo || !area || !imagem || !zoom || !confirmar || !cancelar) return;

  zoom.addEventListener("input", function () {
    estadoRecorteAvatar.zoom = Number(zoom.value);
    atualizarPosicaoImagemRecorte();
  });
  area.addEventListener("pointerdown", function (evento) {
    if (!imagem.naturalWidth) return;
    evento.preventDefault();
    estadoRecorteAvatar.arraste = {
      pointerId: evento.pointerId,
      x: evento.clientX,
      y: evento.clientY,
      offsetX: estadoRecorteAvatar.offsetX,
      offsetY: estadoRecorteAvatar.offsetY
    };
    if (typeof area.setPointerCapture === "function") area.setPointerCapture(evento.pointerId);
  });
  area.addEventListener("pointermove", function (evento) {
    const arraste = estadoRecorteAvatar.arraste;
    if (!arraste || arraste.pointerId !== evento.pointerId) return;
    estadoRecorteAvatar.offsetX = arraste.offsetX + evento.clientX - arraste.x;
    estadoRecorteAvatar.offsetY = arraste.offsetY + evento.clientY - arraste.y;
    atualizarPosicaoImagemRecorte();
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (tipo) {
    area.addEventListener(tipo, function (evento) {
      if (estadoRecorteAvatar.arraste && estadoRecorteAvatar.arraste.pointerId === evento.pointerId) {
        estadoRecorteAvatar.arraste = null;
      }
    });
  });
  window.addEventListener("resize", atualizarPosicaoImagemRecorte);
  cancelar.addEventListener("click", cancelarRecorteAvatar);
  dialogo.addEventListener("cancel", function (evento) {
    evento.preventDefault();
    cancelarRecorteAvatar();
  });
  confirmar.addEventListener("click", async function () {
    const inputId = estadoRecorteAvatar.inputId;
    if (!inputId) return;
    const status = document.getElementById(inputId === "foto-cadastro"
      ? "status-foto-cadastro"
      : "status-foto-perfil");
    confirmar.disabled = true;
    document.getElementById("status-recorte-avatar").textContent = "Preparando a foto…";
    try {
      const arquivo = await gerarArquivoAvatarRecortado();
      arquivosAvatarRecortados[inputId] = arquivo;
      const input = document.getElementById(inputId);
      const preview = document.getElementById(inputId === "foto-cadastro"
        ? "preview-avatar-cadastro"
        : "preview-avatar-perfil");
      const nome = document.getElementById(inputId === "foto-cadastro" ? "nome-cadastro" : "nome-perfil");
      atualizarPreviaAvatar(input, preview, nome ? nome.value : "");
      if (status) {
        status.textContent = "Foto recortada e otimizada (" +
          (arquivo.type === "image/webp" ? "WebP" : "JPEG") + ", " +
          Math.round(arquivo.size / 1024) + " KB).";
      }
      estadoRecorteAvatar.inputId = null;
      estadoRecorteAvatar.arraste = null;
      if (estadoRecorteAvatar.objectUrl) URL.revokeObjectURL(estadoRecorteAvatar.objectUrl);
      estadoRecorteAvatar.objectUrl = "";
      imagem.removeAttribute("src");
      dialogo.close();
    } catch (erro) {
      document.getElementById("status-recorte-avatar").textContent = erro.message;
    } finally {
      confirmar.disabled = false;
    }
  });
}

function configurarUploadsAvatar() {
  [
    { inputId: "foto-cadastro", previewId: "preview-avatar-cadastro", nomeId: "nome-cadastro", statusId: "status-foto-cadastro" },
    { inputId: "foto-perfil", previewId: "preview-avatar-perfil", nomeId: "nome-perfil", statusId: "status-foto-perfil" }
  ].forEach(function (campos) {
    const input = document.getElementById(campos.inputId);
    const preview = document.getElementById(campos.previewId);
    const nome = document.getElementById(campos.nomeId);
    const status = document.getElementById(campos.statusId);
    if (!input || !preview || !nome) return;

    input.addEventListener("change", function () {
      delete arquivosAvatarRecortados[input.id];
      const arquivo = input.files && input.files[0];
      const erro = validarFotoAvatar(arquivo);
      if (erro) {
        input.value = "";
        atualizarPreviaAvatar(input, preview, nome.value);
        if (status) status.textContent = erro;
        return;
      }
      if (arquivo) abrirRecorteAvatar(input, arquivo, status);
    });

    nome.addEventListener("input", function () {
      if (!arquivosAvatarRecortados[input.id]) {
        atualizarPreviaAvatar(input, preview, nome.value, status);
      }
    });

    const form = input.closest("form");
    if (form) {
      form.addEventListener("reset", function () {
        window.setTimeout(function () {
          delete arquivosAvatarRecortados[input.id];
          preview.dataset.avatarUrl = "";
          atualizarPreviaAvatar(input, preview, nome.value);
          if (status) status.textContent = "Sem foto; suas iniciais serão exibidas.";
        }, 0);
      });
    }

    function obterArquivoAvatar(input) {
      if (!input) return null;
      return arquivosAvatarRecortados[input.id] || null;
    }

    function converterFotoAvatarParaDataUrl(arquivo) {
      return new Promise(function (resolve, reject) {
        const leitor = new FileReader();
        leitor.onload = function () {
          const resultado = leitor.result;
          if (
            typeof resultado !== "string" ||
            !/^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(resultado) ||
            resultado.length > 320000
          ) {
            reject(new Error("A foto recortada não pôde ser armazenada no navegador. Tente outra imagem."));
            return;
          }
          resolve(resultado);
        };
        leitor.onerror = function () {
          reject(new Error("Não foi possível ler a foto recortada no navegador."));
        };
        leitor.readAsDataURL(arquivo);
      });
    }

    atualizarPreviaAvatar(input, preview, nome.value, status);
  });
}

function normalizarUsuario(usuario, perfilLegado) {
  const dados = usuario || {};
  const perfil = dados.profile || dados.perfil || {};
  const localAtual = perfil.currentLocation || perfil.localizacaoAtual || {};
  const legado = perfilLegado || {};
  const privacidade = dados.privacy || dados.privacidade || {};
  const termos = privacidade.terms || privacidade.termos || {};
  const localizacao = privacidade.locationSharing || privacidade.compartilhamentoLocalizacao || {};
  const nome = dados.name || dados.nome || legado.nome || "";
  const email = dados.email || "";

  return {
    schemaVersion: 1,
    id: dados.id || email.toLowerCase() || String(Date.now()),
    name: nome,
    email: email,
    profile: {
      bio: perfil.bio || legado.bio || "",
      currentLocation: {
        country: localAtual.country || perfil.paisAtual || legado.paisAtual || "",
        city: localAtual.city || perfil.cidadeAtual || legado.cidadeAtual || ""
      },
      avatar: perfil.avatar || legado.avatar || "🌍",
      travelInterests: Array.isArray(perfil.travelInterests)
        ? perfil.travelInterests
        : (Array.isArray(perfil.interesses) ? perfil.interesses : (legado.interesses || [])),
      destination: perfil.destination || perfil.destino || legado.destino || "",
      goal: perfil.goal || perfil.objetivo || legado.objetivo || "",
      languages: perfil.languages || perfil.idiomas || legado.idiomas || "",
      role: perfil.role || perfil.tipo || legado.tipo || "viajante"
    },
    privacy: {
      terms: {
        accepted: termos.accepted === true || privacidade.termosAceitos === true || legado.termosAceitos === true,
        acceptedAt: termos.acceptedAt || privacidade.termosAceitosEm || legado.termosAceitosEm || null
      },
      locationSharing: {
        enabled: localizacao.enabled === true,
        status: localizacao.status || (localizacao.enabled === true ? "active" : "inactive"),
        latitude: typeof localizacao.latitude === "number" ? localizacao.latitude : null,
        longitude: typeof localizacao.longitude === "number" ? localizacao.longitude : null,
        accuracy: typeof localizacao.accuracy === "number" ? localizacao.accuracy : null,
        updatedAt: localizacao.updatedAt || null
      }
    }
  };
}

function obterUsuarioAtivo() {
  if (usarSupabase) return usuarioSupabase ? normalizarUsuario(usuarioSupabase) : null;
  const usuario = JSON.parse(localStorage.getItem("la_usuario") || "null");
  return usuario ? normalizarUsuario(usuario) : null;
}

function obterMetadadosPais(pais) {
  const paisNormalizado = normalizarTextoTurismo(pais);
  const viajante = viajantesMapaDemo.find(function (item) {
    return normalizarTextoTurismo(item.pais) === paisNormalizado ||
      normalizarTextoTurismo(item.paisCode) === paisNormalizado;
  });
  return viajante
    ? { pais_code: viajante.paisCode, regiao: viajante.regiao }
    : { pais_code: null, regiao: null };
}

function converterPerfilSupabaseParaUsuario(perfilRemoto, usuarioAuth) {
  const metadata = usuarioAuth.user_metadata || {};
  const localizacaoAtiva = perfilRemoto.compartilhando_localizacao === true;
  return normalizarUsuario({
    id: usuarioAuth.id,
    email: usuarioAuth.email || "",
    name: perfilRemoto.nome || metadata.nome || "",
    profile: {
      bio: perfilRemoto.bio || "",
      currentLocation: {
        country: perfilRemoto.pais || "",
        city: perfilRemoto.cidade || ""
      },
      avatar: perfilRemoto.avatar || "🌍",
      travelInterests: Array.isArray(perfilRemoto.interesses) ? perfilRemoto.interesses : [],
      destination: perfilRemoto.destino || "",
      goal: perfilRemoto.objetivo || "",
      languages: perfilRemoto.idiomas || "",
      role: perfilRemoto.tipo || "viajante"
    },
    privacy: {
      terms: {
        accepted: Boolean(perfilRemoto.termos_aceitos_em),
        acceptedAt: perfilRemoto.termos_aceitos_em || null
      },
      locationSharing: {
        enabled: localizacaoAtiva,
        status: localizacaoAtiva ? "active" : "inactive",
        latitude: localizacaoAtiva ? Number(perfilRemoto.latitude) : null,
        longitude: localizacaoAtiva ? Number(perfilRemoto.longitude) : null,
        accuracy: null,
        updatedAt: localizacaoAtiva ? perfilRemoto.updated_at : null
      }
    }
  });
}

function converterPerfilLegado(usuario) {
  return {
    bio: usuario.profile.bio,
    paisAtual: usuario.profile.currentLocation.country,
    cidadeAtual: usuario.profile.currentLocation.city,
    avatar: usuario.profile.avatar,
    interesses: usuario.profile.travelInterests,
    destino: usuario.profile.destination,
    objetivo: usuario.profile.goal,
    idiomas: usuario.profile.languages,
    tipo: usuario.profile.role,
    termosAceitos: usuario.privacy.terms.accepted,
    termosAceitosEm: usuario.privacy.terms.acceptedAt
  };
}

function persistirUsuario(usuario) {
  const registro = normalizarUsuario(usuario);
  if (usarSupabase) {
    usuarioSupabase = registro;
    return registro;
  }

  localStorage.setItem("la_usuario", JSON.stringify(registro));
  localStorage.setItem("la_perfil", JSON.stringify(converterPerfilLegado(registro)));

  const contas = JSON.parse(localStorage.getItem("la_contas") || "[]");
  const conta = contas.find(function (item) {
    return item.email && item.email.toLowerCase() === registro.email.toLowerCase();
  });
  if (conta) {
    conta.nome = registro.name;
    conta.usuario = registro;
    localStorage.setItem("la_contas", JSON.stringify(contas));
  }

  return registro;
}

function restaurarUsuarioAtivo() {
  if (usarSupabase) return;
  const usuario = JSON.parse(localStorage.getItem("la_usuario") || "null");
  if (!usuario) return;

  const perfilLegado = JSON.parse(localStorage.getItem("la_perfil") || "null");
  const registro = normalizarUsuario(usuario, perfilLegado);
  const compartilhamento = registro.privacy.locationSharing;
  if (compartilhamento.enabled || compartilhamento.status === "active" || compartilhamento.status === "requesting") {
    registro.privacy.locationSharing = {
      enabled: false,
      status: "paused",
      latitude: null,
      longitude: null,
      accuracy: null,
      updatedAt: null
    };
  }
  persistirUsuario(registro);
}

function criarPerfilLegadoDoFormulario(form, prefixo, nome) {
  const interesses = Array.from(form.querySelectorAll('input[name="' + prefixo + '"]:checked'))
    .map(function (campo) { return campo.value; });
  return {
    nome: nome,
    bio: document.getElementById(prefixo === "interesse-cadastro" ? "bio-cadastro" : "bio-perfil").value.trim(),
    currentLocation: {
      country: document.getElementById(prefixo === "interesse-cadastro" ? "pais-cadastro" : "pais-atual").value.trim(),
      city: document.getElementById(prefixo === "interesse-cadastro" ? "cidade-cadastro" : "cidade-atual").value.trim()
    },
    avatar: obterIniciaisAvatar(nome),
    travelInterests: interesses
  };
}

function configurarModalTermos() {
  const modal = document.getElementById("modal-termos");
  const fechar = document.getElementById("fechar-termos");
  if (!modal || !fechar) return;

  document.querySelectorAll("[data-abrir-termos]").forEach(function (botao) {
    botao.addEventListener("click", function (evento) {
      const destino = botao.getAttribute("href");
      if (destino && destino.charAt(0) === "#") {
        evento.preventDefault();
      }
      if (typeof modal.showModal === "function") {
        modal.showModal();
      } else {
        modal.setAttribute("open", "");
      }
      if (destino && destino.charAt(0) === "#") {
        window.setTimeout(function () {
          const secao = document.getElementById(destino.slice(1));
          if (secao) secao.scrollIntoView({ block: "start" });
        }, 0);
      }
    });
  });

  fechar.addEventListener("click", function () {
    if (typeof modal.close === "function") {
      modal.close();
    } else {
      modal.removeAttribute("open");
    }
  });
}

function configurarConsentimentoCookies() {
  const banner = document.getElementById("aviso-cookies");
  const status = document.getElementById("status-cookies");
  const linkConfiguracoes = document.getElementById("abrir-configuracoes-cookies");
  if (!banner || !status) return;

  const chave = "la_cookie_consent_v1";
  try {
    const salvo = localStorage.getItem(chave);
    if (salvo) {
      const preferencia = JSON.parse(salvo);
      if (
        preferencia &&
        preferencia.version === 1 &&
        (preferencia.choice === "accepted" || preferencia.choice === "rejected")
      ) {
        banner.hidden = true;
      } else {
        status.textContent = "A escolha salva não pôde ser reconhecida. Selecione uma opção novamente.";
        banner.hidden = false;
      }
    } else {
      banner.hidden = false;
    }
  } catch (erro) {
    banner.hidden = false;
    status.textContent = "Não foi possível ler a preferência de cookies neste navegador: " + erro.message;
  }

  banner.querySelectorAll("[data-escolha-cookies]").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const escolha = botao.dataset.escolhaCookies;
      try {
        localStorage.setItem(chave, JSON.stringify({
          version: 1,
          choice: escolha,
          savedAt: new Date().toISOString()
        }));
      } catch (erro) {
        status.textContent = "Não foi possível salvar sua escolha neste navegador: " + erro.message;
        return;
      }
      status.textContent = "";
      banner.hidden = true;
    });
  });

  if (linkConfiguracoes) {
    linkConfiguracoes.addEventListener("click", function (evento) {
      evento.preventDefault();
      banner.hidden = false;
      status.textContent = "Atualize sua escolha de cookies para este navegador.";
      banner.scrollIntoView({ behavior: "smooth", block: "end" });
      banner.querySelector("[data-escolha-cookies='accepted']").focus();
    });
  }
}

function definirStatusSupabase(mensagem, erro) {
  estadoStatusSupabase = mensagem;
  const status = document.getElementById("status-supabase");
  if (!status) return;
  status.hidden = !erro;
  status.textContent = erro ? mensagem : "";
  status.classList.toggle("status-supabase-erro", Boolean(erro));
  if (erro) {
    status.dataset.modo = "erro";
  } else {
    status.removeAttribute("data-modo");
  }
}

function mostrarErroChat(erro) {
  const aviso = document.getElementById("aviso-chat");
  if (aviso) aviso.textContent = "Não foi possível carregar ou enviar a mensagem: " + erro.message;
}

async function cadastrarUsuarioSupabase(email, senha, perfil, arquivoFoto, formCadastro, botaoCadastrar, mensagem) {
  if (!supabaseClient) {
    if (mensagem) mensagem.textContent = erroConfiguracaoSupabase || "O Supabase não está disponível.";
    return;
  }

  const metadadosPais = obterMetadadosPais(perfil.currentLocation.country);
  const aceiteEm = new Date().toISOString();
  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email: email,
      password: senha,
      options: {
        data: {
          nome: perfil.nome,
          bio: perfil.bio,
          pais: perfil.currentLocation.country,
          cidade: perfil.currentLocation.city,
          avatar: perfil.avatar,
          interesses: perfil.travelInterests,
          pais_code: metadadosPais.pais_code,
          regiao: metadadosPais.regiao,
          termos_aceitos_em: aceiteEm
        }
      }
    });
    if (error) throw error;

    if (!data.user) throw new Error("O Supabase não retornou os dados da conta criada.");
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      if (mensagem) mensagem.textContent = "Este e-mail já está cadastrado. Entre na sua conta ou use outro e-mail.";
      return;
    }

    if (data.session) {
      formCadastro.reset();
      botaoCadastrar.disabled = true;
      let erroFoto = "";
      try {
        erroFoto = await salvarPerfilInicialSupabase(data.session.user, perfil, aceiteEm, arquivoFoto);
        await aplicarSessaoSupabase(data.session);
      } catch (erro) {
        if (mensagem) {
          mensagem.textContent = "Conta criada, mas não foi possível carregar o perfil: " + erro.message;
        }
        definirStatusSupabase("Verifique se schema.sql foi executado e se as tabelas estão acessíveis.", true);
        return;
      }
      if (mensagem) {
        mensagem.textContent = erroFoto
          ? "Conta criada, mas a foto não foi enviada: " + erroFoto + " Seu perfil está com iniciais."
          : "Conta criada e conectada com sucesso.";
      }
    } else {
      formCadastro.reset();
      botaoCadastrar.disabled = true;
      if (mensagem) {
        mensagem.textContent = arquivoFoto
          ? "Conta criada. Confirme seu e-mail e entre para enviar a foto pelo perfil; por enquanto, as iniciais serão exibidas."
          : "Conta criada. Confirme seu e-mail para entrar; o trigger do schema cria o perfil no Supabase.";
      }
      definirStatusSupabase("Modo nuvem: conta criada. Confirme o e-mail para entrar e sincronizar.");
    }
  } catch (erro) {
    if (mensagem) mensagem.textContent = "Não foi possível criar a conta: " + erro.message;
    definirStatusSupabase("Falha ao criar a conta no Supabase.", true);
  }
}

async function salvarPerfilInicialSupabase(usuarioAuth, perfil, aceiteEm, arquivoFoto) {
  if (!supabaseClient || !usuarioAuth || !usuarioAuth.id) {
    throw new Error("A sessão necessária para salvar o perfil não está disponível.");
  }
  const metadadosPais = obterMetadadosPais(perfil.currentLocation.country);
  let fotoEnviada = null;
  let erroFoto = "";
  if (arquivoFoto) {
    try {
      fotoEnviada = await enviarFotoAvatar(arquivoFoto, usuarioAuth.id);
      perfil.avatar = fotoEnviada.url;
    } catch (erro) {
      erroFoto = erro.message;
      perfil.avatar = obterIniciaisAvatar(perfil.nome);
    }
  }

  const { error } = await supabaseClient
    .from("profiles")
    .upsert({
      id: usuarioAuth.id,
      nome: perfil.nome,
      bio: perfil.bio,
      pais: perfil.currentLocation.country,
      cidade: perfil.currentLocation.city,
      avatar: perfil.avatar || obterIniciaisAvatar(perfil.nome),
      pais_code: metadadosPais.pais_code,
      regiao: metadadosPais.regiao,
      interesses: perfil.travelInterests,
      termos_aceitos_em: aceiteEm,
      destino: "",
      objetivo: "",
      idiomas: "",
      tipo: "viajante",
      compartilhando_localizacao: false,
      latitude: null,
      longitude: null
    }, { onConflict: "id" })
    .select("id")
    .single();
  if (error) {
    if (fotoEnviada) {
      try {
        await removerFotoAvatar(fotoEnviada.caminho);
      } catch (erroRemocao) {
        throw new Error(error.message + " A limpeza do arquivo enviado também falhou: " + erroRemocao.message);
      }
    }
    throw error;
  }
  return erroFoto;
}

async function entrarComSupabase(email, senha, mensagem) {
  if (!supabaseClient) {
    if (mensagem) mensagem.textContent = erroConfiguracaoSupabase || "O Supabase não está disponível.";
    return;
  }

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: senha
    });
    if (error) throw error;
    try {
      await aplicarSessaoSupabase(data.session);
    } catch (erro) {
      if (mensagem) mensagem.textContent = "Autenticação concluída, mas não foi possível carregar o perfil: " + erro.message;
      definirStatusSupabase("Verifique se schema.sql foi executado e se as tabelas estão acessíveis.", true);
      return;
    }
    if (mensagem) mensagem.textContent = "Login realizado. Olá, " + (usuarioSupabase.name || email) + ".";
  } catch (erro) {
    if (mensagem) mensagem.textContent = "Não foi possível entrar: " + erro.message;
    definirStatusSupabase("Falha ao autenticar no Supabase.", true);
  }
}

async function salvarPerfilNoSupabase(usuario, arquivoFoto, avatarAnterior) {
  if (!supabaseClient || !usuarioSupabase) {
    throw new Error("Entre na sua conta Supabase antes de salvar o perfil.");
  }
  let fotoEnviada = null;
  if (arquivoFoto) {
    fotoEnviada = await enviarFotoAvatar(arquivoFoto, usuario.id);
    usuario.profile.avatar = fotoEnviada.url;
  }
  const metadadosPais = obterMetadadosPais(usuario.profile.currentLocation.country);
  const compartilhamento = usuario.privacy.locationSharing;
  const ativo = compartilhamento.enabled &&
    Number.isFinite(compartilhamento.latitude) &&
    Number.isFinite(compartilhamento.longitude);
  const payload = {
    id: usuario.id,
    nome: usuario.name,
    bio: usuario.profile.bio,
    pais: usuario.profile.currentLocation.country,
    cidade: usuario.profile.currentLocation.city,
    avatar: usuario.profile.avatar || obterIniciaisAvatar(usuario.name),
    pais_code: metadadosPais.pais_code,
    regiao: metadadosPais.regiao,
    interesses: usuario.profile.travelInterests,
    termos_aceitos_em: usuario.privacy.terms.acceptedAt,
    destino: usuario.profile.destination,
    objetivo: usuario.profile.goal,
    idiomas: usuario.profile.languages,
    tipo: usuario.profile.role,
    compartilhando_localizacao: ativo,
    latitude: ativo ? compartilhamento.latitude : null,
    longitude: ativo ? compartilhamento.longitude : null
  };
  const { data, error } = await supabaseClient
    .from("profiles")
    .update(payload)
    .eq("id", usuario.id)
    .select("*")
    .single();
  if (error) {
    if (fotoEnviada) {
      try {
        await removerFotoAvatar(fotoEnviada.caminho);
      } catch (erroRemocao) {
        throw new Error(error.message + " A limpeza do arquivo enviado também falhou: " + erroRemocao.message);
      }
    }
    throw error;
  }

  const authUser = { id: usuario.id, email: usuario.email, user_metadata: { nome: usuario.name } };
  const salvo = converterPerfilSupabaseParaUsuario(data, authUser);
  usuarioSupabase = salvo;
  let aviso = "";
  if (fotoEnviada) {
    const caminhoAnterior = obterCaminhoAvatarDoUsuario(avatarAnterior, usuario.id);
    if (caminhoAnterior && caminhoAnterior !== fotoEnviada.caminho) {
      try {
        await removerFotoAvatar(caminhoAnterior);
      } catch (erroRemocao) {
        aviso = "Perfil salvo, mas a foto anterior não pôde ser removida: " + erroRemocao.message;
      }
    }
  }
  return { usuario: salvo, aviso: aviso };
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
  const aceiteCadastro = document.getElementById("aceita-termos-cadastro");
  const botaoCadastrar = document.getElementById("botao-cadastrar");
  const mensagemCadastro = document.getElementById("mensagem-cadastro");
  const statusTermosCadastro = document.getElementById("status-termos-cadastro");
  if (formCadastro && aceiteCadastro && botaoCadastrar) {
    const atualizarStatusTermos = function () {
      botaoCadastrar.disabled = !aceiteCadastro.checked;
      if (statusTermosCadastro) {
        statusTermosCadastro.textContent = aceiteCadastro.checked
          ? "Termos aceitos. O cadastro pode ser enviado."
          : "Aceite os termos para habilitar o botão de cadastro.";
      }
    };
    aceiteCadastro.addEventListener("change", function () {
      atualizarStatusTermos();
    });
    formCadastro.addEventListener("reset", function () {
      window.setTimeout(atualizarStatusTermos, 0);
    });
    atualizarStatusTermos();

    formCadastro.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!aceiteCadastro.checked) {
        if (mensagemCadastro) mensagemCadastro.textContent = "Aceite os termos para criar sua conta.";
        return;
      }

      const nome = document.getElementById("nome-cadastro").value.trim();
      const email = document.getElementById("email-cadastro").value.trim().toLowerCase();
      const senha = document.getElementById("senha-cadastro").value;
      const perfil = criarPerfilLegadoDoFormulario(formCadastro, "interesse-cadastro", nome);
      const campoFotoCadastro = document.getElementById("foto-cadastro");
      const arquivoFoto = obterArquivoAvatar(campoFotoCadastro);
      const erroFoto = validarFotoAvatar(arquivoFoto);
      if (erroFoto) {
        document.getElementById("status-foto-cadastro").textContent = erroFoto;
        return;
      }
      if (usarSupabase) {
        await cadastrarUsuarioSupabase(email, senha, perfil, arquivoFoto, formCadastro, botaoCadastrar, mensagemCadastro);
        return;
      }

      if (arquivoFoto) {
        try {
          perfil.avatar = await converterFotoAvatarParaDataUrl(arquivoFoto);
        } catch (erro) {
          if (mensagemCadastro) mensagemCadastro.textContent = "Não foi possível salvar a foto: " + erro.message;
          return;
        }
      }

      const contas = JSON.parse(localStorage.getItem("la_contas") || "[]");
      const emailExistente = contas.some(function (conta) {
        return conta.email && conta.email.toLowerCase() === email;
      });
      if (emailExistente) {
        if (mensagemCadastro) mensagemCadastro.textContent = "Este e-mail já possui uma conta. Entre ou use outro e-mail.";
        return;
      }

      const agora = new Date().toISOString();
      const usuario = normalizarUsuario({
        schemaVersion: 1,
        id: email,
        name: nome,
        email: email,
        profile: perfil,
        privacy: {
          terms: { accepted: true, acceptedAt: agora },
          locationSharing: criarEstadoLocalizacao("inactive")
        }
      });

      contas.push({ nome: nome, email: email, senha: senha, usuario: usuario });
      try {
        localStorage.setItem("la_contas", JSON.stringify(contas));
        persistirUsuario(usuario);
      } catch (erro) {
        if (mensagemCadastro) mensagemCadastro.textContent =
          "Não foi possível salvar o cadastro neste navegador: " + erro.message;
        return;
      }

      if (mensagemCadastro) {
        mensagemCadastro.textContent = "Conta criada com sucesso! Bem-vindo(a), " + nome + ".";
      }
      atualizarStatusConta();
      carregarPerfilSalvo();
      renderizarConexoes();
      formCadastro.reset();
      botaoCadastrar.disabled = true;
    });
  }

  const formLogin = document.getElementById("form-login");
  if (formLogin) {
    formLogin.addEventListener("submit", async function (e) {
      e.preventDefault();
      const email = document.getElementById("email-login").value.trim().toLowerCase();
      const senha = document.getElementById("senha-login").value;
      const mensagem = document.getElementById("mensagem-login");
      if (usarSupabase) {
        await entrarComSupabase(email, senha, mensagem);
        if (usuarioSupabase) formLogin.reset();
        return;
      }

      const contas = JSON.parse(localStorage.getItem("la_contas") || "[]");
      const contaEncontrada = contas.find(function (conta) {
        return conta.email && conta.email.toLowerCase() === email && conta.senha === senha;
      });
      let usuario;

      if (contaEncontrada) {
        const perfilLegado = JSON.parse(localStorage.getItem("la_perfil") || "null");
        usuario = normalizarUsuario(contaEncontrada.usuario || contaEncontrada, perfilLegado);
        if (mensagem) mensagem.textContent = "Login realizado! Olá, " + usuario.name + ".";
      } else {
        const nomePadrao = email.split("@")[0];
        usuario = normalizarUsuario({ name: nomePadrao, email: email });
        if (mensagem) mensagem.textContent = "Sessão iniciada como " + nomePadrao + "!";
      }

      persistirUsuario(usuario);
      atualizarStatusConta();
      carregarPerfilSalvo();
      renderizarConexoes();
      formLogin.reset();
    });
  }

  const formPerfil = document.getElementById("form-perfil");
  const aceitePerfil = document.getElementById("aceita-termos-perfil");
  if (formPerfil && aceitePerfil) {
    formPerfil.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!aceitePerfil.checked) {
        const mensagem = document.getElementById("mensagem-perfil");
        if (mensagem) mensagem.textContent = "Aceite os termos antes de salvar seu perfil.";
        return;
      }

      const nome = document.getElementById("nome-perfil").value.trim();
      const perfil = criarPerfilLegadoDoFormulario(formPerfil, "interesse-perfil", nome);
      perfil.destination = document.getElementById("destino-perfil").value.trim();
      perfil.goal = document.getElementById("objetivo-perfil").value;
      perfil.languages = document.getElementById("idiomas-perfil").value.trim();
      perfil.role = document.getElementById("tipo-perfil").value;
      const campoFotoPerfil = document.getElementById("foto-perfil");
      const arquivoFoto = obterArquivoAvatar(campoFotoPerfil);
      const erroFoto = validarFotoAvatar(arquivoFoto);
      if (erroFoto) {
        document.getElementById("status-foto-perfil").textContent = erroFoto;
        return;
      }

      const usuario = obterUsuarioAtivo();
      const previewFotoPerfil = document.getElementById("preview-avatar-perfil");
      const avatarAnterior = usuario
        ? usuario.profile.avatar
        : (previewFotoPerfil ? previewFotoPerfil.dataset.avatarUrl : "");
      let avisoSalvamento = "";
      if (usarSupabase && !usuario) {
        const mensagem = document.getElementById("mensagem-perfil");
        if (mensagem) mensagem.textContent = "Entre na sua conta para salvar alterações no perfil.";
        return;
      }
      if (usuario) {
        if (usarSupabase) {
          perfil.avatar = arquivoFoto ? obterIniciaisAvatar(nome) : (avatarAnterior || obterIniciaisAvatar(nome));
        } else if (arquivoFoto) {
          try {
            perfil.avatar = await converterFotoAvatarParaDataUrl(arquivoFoto);
          } catch (erro) {
            const mensagem = document.getElementById("mensagem-perfil");
            if (mensagem) mensagem.textContent = "Não foi possível salvar a foto: " + erro.message;
            return;
          }
        } else {
          perfil.avatar = avatarAnterior || obterIniciaisAvatar(nome);
        }
        usuario.name = nome;
        usuario.profile = perfil;
        usuario.privacy.terms.accepted = true;
        usuario.privacy.terms.acceptedAt = usuario.privacy.terms.acceptedAt || new Date().toISOString();
        if (usarSupabase) {
          try {
            const resultado = await salvarPerfilNoSupabase(usuario, arquivoFoto, avatarAnterior);
            persistirUsuario(resultado.usuario);
            avisoSalvamento = resultado.aviso;
          } catch (erro) {
            const mensagem = document.getElementById("mensagem-perfil");
            if (mensagem) mensagem.textContent = "Não foi possível salvar o perfil: " + erro.message;
            definirStatusSupabase("Falha ao sincronizar o perfil.", true);
            return;
          }
        } else {
          try {
            persistirUsuario(usuario);
          } catch (erro) {
            const mensagem = document.getElementById("mensagem-perfil");
            if (mensagem) mensagem.textContent = "Não foi possível salvar o perfil neste navegador: " + erro.message;
            return;
          }
        }
        atualizarStatusConta();
      } else {
        if (arquivoFoto) {
          try {
            perfil.avatar = await converterFotoAvatarParaDataUrl(arquivoFoto);
          } catch (erro) {
            const mensagem = document.getElementById("mensagem-perfil");
            if (mensagem) mensagem.textContent = "Não foi possível salvar a foto: " + erro.message;
            return;
          }
        } else {
          perfil.avatar = avatarAnterior || obterIniciaisAvatar(nome);
        }
        try {
          localStorage.setItem("la_perfil", JSON.stringify({
            nome: nome,
            bio: perfil.bio,
            paisAtual: perfil.currentLocation.country,
            cidadeAtual: perfil.currentLocation.city,
            avatar: perfil.avatar,
            interesses: perfil.travelInterests,
            destino: perfil.destination,
            objetivo: perfil.goal,
            idiomas: perfil.languages,
            tipo: perfil.role,
            termosAceitos: true,
            termosAceitosEm: new Date().toISOString()
          }));
        } catch (erro) {
          const mensagem = document.getElementById("mensagem-perfil");
          if (mensagem) mensagem.textContent = "Não foi possível salvar o perfil neste navegador: " + erro.message;
          return;
        }
      }

      if (!usarSupabase && perfil.role === "morador" && perfil.currentLocation.city) {
        const cidade = perfil.currentLocation.city;
        const extras = JSON.parse(localStorage.getItem("la_moradores_extras") || "[]")
          .filter(function (morador) { return morador.nome !== nome; });
        extras.push({
          id: Date.now(),
          nome: nome,
          cidade: cidade,
          objetivo: perfil.goal || "morar",
          temas: perfil.travelInterests.length ? perfil.travelInterests : ["cultura"],
          bio: perfil.bio || ("Moro em " + cidade + " (" + perfil.languages + ") e quero ajudar quem está chegando!")
        });
        localStorage.setItem("la_moradores_extras", JSON.stringify(extras));
        renderizarMoradores();
      }

      carregarPerfilSalvo();
      const mensagem = document.getElementById("mensagem-perfil");
      if (mensagem) {
        mensagem.textContent = avisoSalvamento || "Perfil salvo com sucesso.";
      }
    });
  }

  const botaoLocalizacao = document.getElementById("botao-localizacao");
  if (botaoLocalizacao) {
    botaoLocalizacao.addEventListener("click", function () {
      const usuario = obterUsuarioAtivo();
      if (usuario && (usuario.privacy.locationSharing.enabled || erroPausaLocalizacaoSupabase)) {
        pausarCompartilhamentoLocalizacao().catch(function (erro) {
          document.getElementById("status-localizacao").textContent = "Não foi possível pausar o compartilhamento: " + erro.message;
        });
      } else {
        iniciarCompartilhamentoLocalizacao();
      }
    });
  }

  const botaoSair = document.getElementById("botao-sair");
  if (botaoSair) {
    botaoSair.addEventListener("click", async function () {
      const pausaConcluida = await pausarCompartilhamentoLocalizacao();
      if (usarSupabase && !pausaConcluida) return;
      if (usarSupabase && supabaseClient) {
        try {
          const { error } = await supabaseClient.auth.signOut();
          if (error) throw error;
        } catch (erro) {
          definirStatusSupabase("Não foi possível encerrar a sessão: " + erro.message, true);
          return;
        }
        usuarioSupabase = null;
        conversasSupabase = [];
        contatosConversasSupabase = {};
        renderizarViajantesMapa();
        renderizarListaConversas();
        atualizarStatusConta();
        renderizarConexoes();
        definirStatusSupabase("Sessão encerrada.");
        return;
      }
      localStorage.removeItem("la_usuario");
      atualizarStatusConta();
      renderizarConexoes();
    });
  }

  const botaoAtualizar = document.getElementById("atualizar-conexoes");
  if (botaoAtualizar) {
    botaoAtualizar.addEventListener("click", renderizarConexoes);
  }

  window.addEventListener("pagehide", function () {
    if (watcherLocalizacao !== null) pausarCompartilhamentoLocalizacao();
  });
}

function carregarPerfilSalvo() {
  const usuario = obterUsuarioAtivo();
  const perfilLegado = usarSupabase ? null : JSON.parse(localStorage.getItem("la_perfil") || "null");
  const perfil = usuario ? usuario.profile : normalizarUsuario({}, perfilLegado).profile;
  const nome = usuario ? usuario.name : (perfilLegado && perfilLegado.nome) || "";

  document.getElementById("nome-perfil").value = nome;
  document.getElementById("bio-perfil").value = perfil.bio || "";
  document.getElementById("pais-atual").value = perfil.currentLocation.country || "";
  document.getElementById("cidade-atual").value = perfil.currentLocation.city || "";
  const campoFotoPerfil = document.getElementById("foto-perfil");
  if (campoFotoPerfil) campoFotoPerfil.value = "";
  const previewAvatarPerfil = document.getElementById("preview-avatar-perfil");
  if (previewAvatarPerfil) {
    previewAvatarPerfil.dataset.avatarUrl = perfil.avatar || "";
    atualizarPreviaAvatar(campoFotoPerfil, previewAvatarPerfil, nome, document.getElementById("status-foto-perfil"));
  }
  document.getElementById("destino-perfil").value = perfil.destination || "";
  document.getElementById("objetivo-perfil").value = perfil.goal || "";
  document.getElementById("idiomas-perfil").value = perfil.languages || "";
  document.getElementById("tipo-perfil").value = perfil.role || "viajante";
  document.querySelectorAll('input[name="interesse-perfil"]').forEach(function (checkbox) {
    checkbox.checked = perfil.travelInterests.includes(checkbox.value);
  });
  document.getElementById("aceita-termos-perfil").checked = Boolean(
    usuario ? usuario.privacy.terms.accepted : perfilLegado && perfilLegado.termosAceitos
  );
}

function textoStatusLocalizacao(usuario) {
  if (!usuario.privacy.terms.accepted) {
    return "Aceite os termos no formulário de perfil antes de ativar o compartilhamento.";
  }

  const compartilhamento = usuario.privacy.locationSharing;
  if (compartilhamento.status === "requesting") {
    return "Aguardando a permissão de localização do navegador...";
  }
  if (compartilhamento.status === "syncing") {
    return "Localização recebida. Sincronizando com o Supabase...";
  }
  if (compartilhamento.status === "active" && compartilhamento.enabled) {
    return usarSupabase
      ? "Localização ativa e sincronizada. Usuários autenticados podem vê-la enquanto o compartilhamento estiver ligado."
      : "Localização ativa. As coordenadas estão salvas somente neste dispositivo.";
  }
  if (compartilhamento.status === "denied") {
    return "Permissão recusada. Você pode permitir o acesso nas configurações do navegador e tentar novamente.";
  }
  if (compartilhamento.status === "unavailable") {
    return "Não foi possível obter localização. Verifique o GPS e a conexão segura do navegador.";
  }
  if (compartilhamento.status === "timeout") {
    return "A localização demorou para responder. Verifique o sinal e tente novamente.";
  }
  if (compartilhamento.status === "error") {
    return "O navegador não conseguiu iniciar a localização. Tente novamente.";
  }
  if (compartilhamento.status === "paused") {
    return usarSupabase
      ? "Compartilhamento pausado. As coordenadas foram removidas do perfil na nuvem."
      : "Compartilhamento pausado. As coordenadas salvas foram apagadas.";
  }
  return "Compartilhamento desativado.";
}

function atualizarStatusConta() {
  const statusEl = document.getElementById("status-conta");
  const botaoSair = document.getElementById("botao-sair");
  const cartaoPerfil = document.getElementById("perfil-ativo");
  const botaoLocalizacao = document.getElementById("botao-localizacao");
  const statusLocalizacao = document.getElementById("status-localizacao");
  const usuario = obterUsuarioAtivo();

  if (!statusEl) return;
  if (!usuario) {
    statusEl.textContent = "Entre na sua conta ou crie seu perfil para compartilhar sua localização no mapa e conversar com outros viajantes.";
    cartaoPerfil.hidden = true;
    botaoSair.hidden = true;
    atualizarMarcadorUsuarioMapa();
    return;
  }

  statusEl.textContent = usarSupabase ? "Perfil conectado ao Supabase" : "Perfil ativo";
  cartaoPerfil.hidden = false;
  botaoSair.hidden = false;
  renderizarAvatarElemento(
    document.getElementById("avatar-perfil-ativo"),
    usuario.profile.avatar,
    usuario.name
  );
  document.getElementById("nome-perfil-ativo").textContent = usuario.name;
  document.getElementById("email-perfil-ativo").textContent = usuario.email;
  document.getElementById("bio-perfil-ativo").textContent = usuario.profile.bio;

  const local = usuario.profile.currentLocation;
  document.getElementById("localizacao-perfil-ativo").textContent = [local.city, local.country]
    .filter(Boolean)
    .join(", ") || "País e cidade ainda não informados.";
  document.getElementById("interesses-perfil-ativo").textContent = usuario.profile.travelInterests.length
    ? "Interesses: " + usuario.profile.travelInterests.join(", ")
    : "Interesses de viagem ainda não informados.";

  statusLocalizacao.textContent = textoStatusLocalizacao(usuario);
  botaoLocalizacao.textContent = usuario.privacy.locationSharing.enabled
    ? "Pausar compartilhamento"
    : "Compartilhar minha localização em tempo real";
  if (erroPausaLocalizacaoSupabase) botaoLocalizacao.textContent = "Tentar concluir pausa";
  atualizarMarcadorUsuarioMapa();
}

function atualizarConversasSupabase() {
  if (!supabaseClient || !usuarioSupabase) {
    conversasSupabase = [];
    contatosConversasSupabase = {};
    renderizarListaConversas();
    return Promise.resolve();
  }

  return supabaseClient
    .from("messages")
    .select("id,sender_id,receiver_id,content,created_at")
    .or("sender_id.eq." + usuarioSupabase.id + ",receiver_id.eq." + usuarioSupabase.id)
    .order("created_at", { ascending: false })
    .limit(500)
    .then(async function (resultado) {
      if (resultado.error) throw resultado.error;
      const contatos = new Map();
      resultado.data.forEach(function (mensagem) {
        const idContato = mensagem.sender_id === usuarioSupabase.id
          ? mensagem.receiver_id
          : mensagem.sender_id;
        if (!contatos.has(idContato)) contatos.set(idContato, mensagem);
      });

      const ids = Array.from(contatos.keys());
      if (!ids.length) {
        conversasSupabase = [];
        contatosConversasSupabase = {};
        renderizarListaConversas();
        return;
      }

      const respostaPerfis = await supabaseClient
        .from("profiles")
        .select("id,nome,cidade,avatar")
        .in("id", ids);
      if (respostaPerfis.error) throw respostaPerfis.error;

      const perfis = {};
      respostaPerfis.data.forEach(function (perfil) { perfis[perfil.id] = perfil; });
      contatosConversasSupabase = {};
      conversasSupabase = ids.map(function (id) {
        const perfil = perfis[id] || {};
        const ultimaMensagem = contatos.get(id);
        const contato = {
          id: id,
          nome: perfil.nome || "Viajante",
          cidade: perfil.cidade || "",
          avatar: perfil.avatar || "🌍",
          ultimaMensagem: ultimaMensagem.content,
          updatedAt: ultimaMensagem.created_at
        };
        contatosConversasSupabase[id] = contato;
        return contato;
      }).sort(function (a, b) {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
      renderizarListaConversas();
    });
}

async function atualizarViajantesSupabase() {
  if (!usarSupabase || !usuarioSupabase || !supabaseClient) {
    viajantesMapa = [];
    renderizarMarcadoresMapa();
    renderizarViajantesMapa();
    return;
  }

  const desde = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,nome,bio,pais,cidade,avatar,latitude,longitude,compartilhando_localizacao,pais_code,regiao,interesses,updated_at")
    .eq("compartilhando_localizacao", true)
    .not("latitude", "is", null)
    .not("longitude", "is", null)
    .gte("updated_at", desde)
    .limit(500);
  if (error) throw error;

  viajantesMapa = data
    .filter(function (perfil) {
      return perfil.id !== usuarioSupabase.id &&
        Number.isFinite(Number(perfil.latitude)) &&
        Number.isFinite(Number(perfil.longitude));
    })
    .map(function (perfil) {
      return {
        id: perfil.id,
        nome: perfil.nome,
        bio: perfil.bio || "",
        pais: perfil.pais,
        cidade: perfil.cidade,
        avatar: perfil.avatar || "🌍",
        paisCode: perfil.pais_code,
        regiao: perfil.regiao,
        interesses: Array.isArray(perfil.interesses) ? perfil.interesses : [],
        coordenadas: [Number(perfil.latitude), Number(perfil.longitude)],
        online: Date.now() - new Date(perfil.updated_at).getTime() < 5 * 60 * 1000
      };
    });
  renderizarMarcadoresMapa();
  renderizarViajantesMapa();
}

function tratarEventoRealtimeSupabase(payload) {
  if (payload.table === "profiles") {
    atualizarViajantesSupabase().catch(function (erro) {
      definirStatusSupabase("Não foi possível atualizar o mapa: " + erro.message, true);
    });
    return;
  }
  const mensagem = payload.new || {};
  if (
    payload.eventType !== "INSERT" ||
    !usuarioSupabase ||
    mensagem.receiver_id !== usuarioSupabase.id ||
    !mensagem.sender_id ||
    mensagem.sender_id === usuarioSupabase.id ||
    (mensagem.id && idsMensagensVistas.has(mensagem.id))
  ) return;

  if (mensagem.id) {
    idsMensagensVistas.add(mensagem.id);
    if (idsMensagensVistas.size > 500) {
      idsMensagensVistas.delete(idsMensagensVistas.values().next().value);
    }
  }
  Promise.resolve().then(async function () {
    const contato = await obterContatoMensagem(mensagem.sender_id);
    const conversaVisivel = tratarMensagemRecebida(contato, mensagem);
    const tarefas = [atualizarConversasSupabase()];
    if (conversaVisivel) tarefas.push(renderizarMensagensSupabase(contato.id));
    await Promise.all(tarefas);
  }).catch(function (erro) {
    definirStatusSupabase("Mensagem recebida, mas não foi possível atualizar o chat: " + erro.message, true);
  });
}

function configurarRealtimeSupabase() {
  if (!supabaseClient || !usuarioSupabase) return;
  if (canalRealtimeSupabase) {
    supabaseClient.removeChannel(canalRealtimeSupabase).catch(function (erro) {
      definirStatusSupabase("Não foi possível substituir a conexão em tempo real: " + erro.message, true);
    });
  }
  canalRealtimeSupabase = supabaseClient
    .channel("la-live-" + usuarioSupabase.id)
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, tratarEventoRealtimeSupabase)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "messages",
      filter: "receiver_id=eq." + usuarioSupabase.id
    }, tratarEventoRealtimeSupabase)
    .subscribe(function (status) {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        definirStatusSupabase("A conexão em tempo real falhou. O mapa e o chat ainda podem ser atualizados manualmente.", true);
      }
    });

  if (intervaloMapaSupabase !== null) window.clearInterval(intervaloMapaSupabase);
  intervaloMapaSupabase = window.setInterval(function () {
    atualizarViajantesSupabase().catch(function (erro) {
      definirStatusSupabase("Não foi possível atualizar o mapa: " + erro.message, true);
    });
  }, 45000);
}

async function aplicarSessaoSupabase(sessao) {
  if (!sessao || !sessao.user) {
    usuarioSupabase = null;
    conversasSupabase = [];
    contatosConversasSupabase = {};
    viajantesMapa = [];
    conversaAtivaId = null;
    Object.keys(contagemNaoLidas).forEach(function (id) { delete contagemNaoLidas[id]; });
    idsMensagensVistas.clear();
    atualizarBadgeMenuNaoLidas();
    if (canalRealtimeSupabase && supabaseClient) {
      await supabaseClient.removeChannel(canalRealtimeSupabase);
      canalRealtimeSupabase = null;
    }
    if (intervaloMapaSupabase !== null) {
      window.clearInterval(intervaloMapaSupabase);
      intervaloMapaSupabase = null;
    }
    carregarPerfilSalvo();
    atualizarStatusConta();
    renderizarConexoes();
    renderizarMarcadoresMapa();
    renderizarViajantesMapa();
    renderizarListaConversas();
    definirStatusSupabase("", false);
    return;
  }

  if (usuarioSupabase && usuarioSupabase.id !== sessao.user.id) {
    Object.keys(contagemNaoLidas).forEach(function (id) { delete contagemNaoLidas[id]; });
    idsMensagensVistas.clear();
    atualizarBadgeMenuNaoLidas();
  }

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", sessao.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Perfil não encontrado. Execute o arquivo schema.sql no SQL Editor do Supabase.");

  if (data.compartilhando_localizacao) {
    const { error: pauseError } = await supabaseClient
      .from("profiles")
      .update({ compartilhando_localizacao: false, latitude: null, longitude: null })
      .eq("id", sessao.user.id);
    if (pauseError) throw pauseError;
    data.compartilhando_localizacao = false;
    data.latitude = null;
    data.longitude = null;
  }

  usuarioSupabase = converterPerfilSupabaseParaUsuario(data, sessao.user);
  erroPausaLocalizacaoSupabase = false;
  carregarPerfilSalvo();
  atualizarStatusConta();
  renderizarConexoes();
  definirStatusSupabase("Modo nuvem conectado. Perfil, mapa e conversas sincronizados.");
  configurarRealtimeSupabase();

  const resultados = await Promise.allSettled([
    atualizarViajantesSupabase(),
    atualizarConversasSupabase()
  ]);
  const falhas = resultados.filter(function (resultado) { return resultado.status === "rejected"; });
  if (falhas.length) {
    definirStatusSupabase("Conectado, mas houve falha ao carregar dados: " + falhas[0].reason.message, true);
  }
}

async function inicializarSupabase() {
  if (!usarSupabase) {
    definirStatusSupabase("Modo local. Nenhuma chave pública configurada; os dados ficam neste navegador.");
    return;
  }
  if (erroConfiguracaoSupabase) {
    definirStatusSupabase(erroConfiguracaoSupabase, true);
    return;
  }
  if (!supabaseClient) {
    definirStatusSupabase("O cliente Supabase não foi iniciado.", true);
    return;
  }

  definirStatusSupabase("Conectando ao Supabase...");
  if (!listenerAuthSupabaseConfigurado) {
    supabaseClient.auth.onAuthStateChange(function (evento, sessao) {
      if (evento === "INITIAL_SESSION") return;
      if (evento === "SIGNED_OUT") {
        window.setTimeout(function () {
          aplicarSessaoSupabase(null).catch(function (erro) {
            definirStatusSupabase("Não foi possível atualizar a sessão: " + erro.message, true);
          });
        }, 0);
      } else if (evento === "SIGNED_IN" && sessao && (!usuarioSupabase || usuarioSupabase.id !== sessao.user.id)) {
        window.setTimeout(function () {
          aplicarSessaoSupabase(sessao).catch(function (erro) {
            definirStatusSupabase("Não foi possível carregar o perfil: " + erro.message, true);
          });
        }, 0);
      }
    });
    listenerAuthSupabaseConfigurado = true;
  }

  const { data, error } = await supabaseClient.auth.getSession();
  if (error) throw error;
  await aplicarSessaoSupabase(data.session);
}

function criarEstadoLocalizacao(status) {
  return {
    enabled: false,
    status: status,
    latitude: null,
    longitude: null,
    accuracy: null,
    updatedAt: null
  };
}

function iniciarCompartilhamentoLocalizacao() {
  const usuario = obterUsuarioAtivo();
  if (!usuario) return;
  if (!usuario.privacy.terms.accepted) {
    document.getElementById("status-localizacao").textContent = textoStatusLocalizacao(usuario);
    navegarParaHash("perfil");
    document.getElementById("aceita-termos-perfil").focus();
    return;
  }

  if (!navigator.geolocation) {
    usuario.privacy.locationSharing = criarEstadoLocalizacao("unavailable");
    persistirUsuario(usuario);
    atualizarStatusConta();
    return;
  }

  usuario.privacy.locationSharing = {
    enabled: true,
    status: "requesting",
    latitude: null,
    longitude: null,
    accuracy: null,
    updatedAt: null
  };
  ultimaSincronizacaoLocalizacao = 0;
  persistirUsuario(usuario);
  atualizarStatusConta();

  try {
    watcherLocalizacao = navigator.geolocation.watchPosition(
      function (posicao) {
        const agora = Date.now();
        if (usarSupabase && agora - ultimaSincronizacaoLocalizacao < 15000) return;
        const usuarioAtual = obterUsuarioAtivo();
        if (!usuarioAtual || !usuarioAtual.privacy.locationSharing.enabled) return;
        usuarioAtual.privacy.locationSharing = {
          enabled: true,
          status: usarSupabase ? "syncing" : "active",
          latitude: posicao.coords.latitude,
          longitude: posicao.coords.longitude,
          accuracy: posicao.coords.accuracy,
          updatedAt: new Date(posicao.timestamp).toISOString()
        };
        persistirUsuario(usuarioAtual);
        atualizarStatusConta();
        if (usarSupabase) {
          ultimaSincronizacaoLocalizacao = agora;
          sincronizarLocalizacaoSupabase(usuarioAtual).catch(async function (erro) {
            if (watcherLocalizacao !== null && navigator.geolocation) {
              navigator.geolocation.clearWatch(watcherLocalizacao);
            }
            watcherLocalizacao = null;
            usuarioAtual.privacy.locationSharing = criarEstadoLocalizacao("error");
            persistirUsuario(usuarioAtual);
            erroPausaLocalizacaoSupabase = true;
            try {
              await removerLocalizacaoSupabase(usuarioAtual.id);
              erroPausaLocalizacaoSupabase = false;
            } catch (erroLimpeza) {
              definirStatusSupabase("Falha ao sincronizar localização e ao removê-la: " + erro.message + " " + erroLimpeza.message, true);
            }
            atualizarStatusConta();
            document.getElementById("status-localizacao").textContent =
              "Não foi possível sincronizar a localização. " + erro.message +
              (erroPausaLocalizacaoSupabase ? " Tente novamente pausar o compartilhamento." : "");
          });
        }
      },
      async function (erro) {
        const usuarioAtual = obterUsuarioAtivo();
        if (!usuarioAtual || !usuarioAtual.privacy.locationSharing.enabled) return;
        watcherLocalizacao = null;
        const estado = erro.code === 1
          ? "denied"
          : (erro.code === 2 ? "unavailable" : (erro.code === 3 ? "timeout" : "error"));
        usuarioAtual.privacy.locationSharing = criarEstadoLocalizacao(estado);
        persistirUsuario(usuarioAtual);
        if (usarSupabase) {
          try {
            await removerLocalizacaoSupabase(usuarioAtual.id);
            erroPausaLocalizacaoSupabase = false;
          } catch (erroLimpeza) {
            erroPausaLocalizacaoSupabase = true;
            definirStatusSupabase("Não foi possível remover a localização da nuvem: " + erroLimpeza.message, true);
          }
        }
        atualizarStatusConta();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  } catch (erro) {
    watcherLocalizacao = null;
    usuario.privacy.locationSharing = criarEstadoLocalizacao("unavailable");
    persistirUsuario(usuario);
    atualizarStatusConta();
    document.getElementById("status-localizacao").textContent =
      "Não foi possível solicitar a localização: " + erro.message;
  }
}

async function sincronizarLocalizacaoSupabase(usuario) {
  const localizacao = usuario.privacy.locationSharing;
  await enfileirarOperacaoLocalizacaoSupabase(async function () {
    const { data, error } = await supabaseClient
      .from("profiles")
      .update({
        compartilhando_localizacao: true,
        latitude: localizacao.latitude,
        longitude: localizacao.longitude
      })
      .eq("id", usuario.id)
      .select("id")
      .single();
    if (error) throw error;
    if (!data) throw new Error("O Supabase não confirmou a atualização da localização.");
  });
  const usuarioAtual = obterUsuarioAtivo();
  if (!usuarioAtual || !usuarioAtual.privacy.locationSharing.enabled) return;
  usuarioAtual.privacy.locationSharing.status = "active";
  persistirUsuario(usuarioAtual);
  erroPausaLocalizacaoSupabase = false;
  definirStatusSupabase("Localização sincronizada. Apenas usuários autenticados podem vê-la enquanto ativa.");
  atualizarStatusConta();
  await atualizarViajantesSupabase();
}

function enfileirarOperacaoLocalizacaoSupabase(operacao) {
  const atual = filaOperacoesLocalizacaoSupabase.then(operacao, operacao);
  filaOperacoesLocalizacaoSupabase = atual.then(function () {}, function () {});
  return atual;
}

async function removerLocalizacaoSupabase(id) {
  if (!supabaseClient || !id) return;
  await enfileirarOperacaoLocalizacaoSupabase(async function () {
    const { data, error } = await supabaseClient
      .from("profiles")
      .update({
        compartilhando_localizacao: false,
        latitude: null,
        longitude: null
      })
      .eq("id", id)
      .select("id")
      .single();
    if (error) throw error;
    if (!data) throw new Error("O Supabase não confirmou a remoção das coordenadas.");
  });
}

async function pausarCompartilhamentoLocalizacao() {
  if (watcherLocalizacao !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watcherLocalizacao);
  }
  watcherLocalizacao = null;
  ultimaSincronizacaoLocalizacao = 0;

  const usuario = obterUsuarioAtivo();
  if (!usuario) return true;
  const precisaPausarNoSupabase =
    usuario.privacy.locationSharing.enabled ||
    usuario.privacy.locationSharing.status === "syncing" ||
    erroPausaLocalizacaoSupabase;
  usuario.privacy.locationSharing = criarEstadoLocalizacao("paused");
  persistirUsuario(usuario);
  atualizarStatusConta();
  if (!usarSupabase) return true;
  if (!precisaPausarNoSupabase) return true;

  try {
    await removerLocalizacaoSupabase(usuario.id);
    erroPausaLocalizacaoSupabase = false;
    atualizarStatusConta();
    return true;
  } catch (erro) {
    erroPausaLocalizacaoSupabase = true;
    atualizarStatusConta();
    document.getElementById("status-localizacao").textContent =
      "Compartilhamento pausado neste dispositivo, mas não foi possível remover as coordenadas da nuvem: " +
      erro.message + " Tente novamente quando a conexão voltar.";
    definirStatusSupabase("Não foi possível confirmar a pausa da localização no Supabase.", true);
    return false;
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
if (usarSupabase) {
listaDiv.textContent = usuarioSupabase
  ? "No modo conectado, abra o mapa e inicie uma conversa com um perfil que esteja compartilhando a localização."
  : "Entre para conversar com viajantes pelo mapa.";
return;
}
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
function obterArmazenamentoConversasMapa() {
  const dados = JSON.parse(localStorage.getItem("la_chat_viajantes") || "null");
  if (!dados) return { schemaVersion: 1, conversations: {} };
  if (
    dados.schemaVersion !== 1 ||
    !dados.conversations ||
    typeof dados.conversations !== "object" ||
    Array.isArray(dados.conversations)
  ) {
    throw new Error("O histórico de conversas salvo tem um formato inválido.");
  }
  return dados;
}

function salvarArmazenamentoConversasMapa(dados) {
  localStorage.setItem("la_chat_viajantes", JSON.stringify(dados));
}

function formatarDataHoraChat(valor) {
  return new Date(valor).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function renderizarListaConversas() {
  const lista = document.getElementById("lista-conversas");
  const busca = document.getElementById("buscar-conversa");
  if (!lista) return;

  if (usarSupabase) {
    renderizarListaConversasSupabase();
    return;
  }

  const dados = obterArmazenamentoConversasMapa();
  const consulta = normalizarTextoTurismo(busca ? busca.value.trim() : "");
  const conversas = Object.keys(dados.conversations).map(function (id) {
    return { id: id, conversa: dados.conversations[id] };
  }).sort(function (a, b) {
    const dataA = new Date(a.conversa.updatedAt || a.conversa.createdAt).getTime();
    const dataB = new Date(b.conversa.updatedAt || b.conversa.createdAt).getTime();
    return dataB - dataA;
  }).filter(function (item) {
    const nomeLocal = normalizarTextoTurismo(item.conversa.nome + " " + item.conversa.cidade);
    return !consulta || nomeLocal.includes(consulta);
  });

  if (conversas.length === 0) {
    lista.innerHTML = consulta
      ? '<p class="estado-lista-conversas">Nenhuma conversa corresponde à busca.</p>'
      : '<p class="estado-lista-conversas">Suas conversas iniciadas pelo mapa aparecerão aqui.</p>';
    return;
  }

  lista.innerHTML = conversas.map(function (item) {
    const conversa = item.conversa;
    const mensagens = Array.isArray(conversa.mensagens) ? conversa.mensagens : [];
    const ultimaMensagem = mensagens.length ? mensagens[mensagens.length - 1].texto : "Conversa iniciada";
    const resumo = ultimaMensagem.length > 44 ? ultimaMensagem.slice(0, 41) + "…" : ultimaMensagem;
    const data = conversa.updatedAt || conversa.createdAt;
    const ativo = item.id === conversaAtivaId;

    return (
      '<button type="button" class="linha-conversa' + (ativo ? " ativo" : "") + '"' +
        ' data-id-conversa="' + escaparHTML(item.id) + '"' +
        ' aria-current="' + (ativo ? "true" : "false") + '">' +
        criarAvatarMarkup(conversa.avatar, conversa.nome, "avatar-conversa") +
        '<span class="resumo-conversa">' +
          '<strong>' + escaparHTML(conversa.nome) + '</strong>' +
          '<span>' + escaparHTML(resumo) + '</span>' +
        '</span>' +
        criarBadgeNaoLidas(obterContagemNaoLidas(item.id), "badge-conversa") +
        '<time datetime="' + escaparHTML(data) + '">' + escaparHTML(formatarDataHoraChat(data)) + '</time>' +
      '</button>'
    );
  }).join("");
}

function renderizarListaConversasSupabase() {
  const lista = document.getElementById("lista-conversas");
  const busca = document.getElementById("buscar-conversa");
  if (!lista) return;
  if (!usuarioSupabase) {
    lista.innerHTML = '<p class="estado-lista-conversas">Entre para carregar suas conversas do Supabase.</p>';
    return;
  }

  const consulta = normalizarTextoTurismo(busca ? busca.value.trim() : "");
  const conversas = conversasSupabase.filter(function (conversa) {
    return !consulta || normalizarTextoTurismo(conversa.nome + " " + conversa.cidade).includes(consulta);
  });
  if (!conversas.length) {
    lista.innerHTML = consulta
      ? '<p class="estado-lista-conversas">Nenhuma conversa corresponde à busca.</p>'
      : '<p class="estado-lista-conversas">Inicie uma conversa pelo marcador de um viajante no mapa.</p>';
    return;
  }

  lista.innerHTML = conversas.map(function (conversa) {
    const resumo = conversa.ultimaMensagem.length > 44
      ? conversa.ultimaMensagem.slice(0, 41) + "…"
      : conversa.ultimaMensagem;
    const ativo = conversa.id === conversaAtivaId;
    return (
      '<button type="button" class="linha-conversa' + (ativo ? " ativo" : "") + '"' +
        ' data-id-conversa="' + escaparHTML(conversa.id) + '"' +
        ' aria-current="' + (ativo ? "true" : "false") + '">' +
        criarAvatarMarkup(conversa.avatar, conversa.nome, "avatar-conversa") +
        '<span class="resumo-conversa">' +
          '<strong>' + escaparHTML(conversa.nome) + '</strong>' +
          '<span>' + escaparHTML(resumo) + '</span>' +
        '</span>' +
        criarBadgeNaoLidas(obterContagemNaoLidas(conversa.id), "badge-conversa") +
        '<time datetime="' + escaparHTML(conversa.updatedAt) + '">' +
          escaparHTML(formatarDataHoraChat(conversa.updatedAt)) +
        '</time>' +
      '</button>'
    );
  }).join("");
}

function atualizarBotaoSomNotificacoes() {
  const botao = document.getElementById("botao-som-notificacoes");
  if (!botao) return;
  botao.textContent = somNotificacoesAtivo ? "🔊" : "🔇";
  botao.setAttribute("aria-pressed", somNotificacoesAtivo ? "true" : "false");
  botao.setAttribute(
    "aria-label",
    somNotificacoesAtivo ? "Silenciar notificações sonoras" : "Ativar som de notificações"
  );
  botao.title = somNotificacoesAtivo ? "Som de notificações ativado" : "Som de notificações silenciado";
}

function alternarSomNotificacoes() {
  const AudioContextDisponivel = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextDisponivel) {
    const botao = document.getElementById("botao-som-notificacoes");
    if (botao) {
      botao.disabled = true;
      botao.setAttribute("aria-label", "Som não disponível neste navegador");
      botao.title = "Som não disponível neste navegador";
    }
    return;
  }

  if (somNotificacoesAtivo) {
    somNotificacoesAtivo = false;
    atualizarBotaoSomNotificacoes();
    return;
  }

  contextoAudioNotificacoes = contextoAudioNotificacoes || new AudioContextDisponivel();
  contextoAudioNotificacoes.resume().then(function () {
    somNotificacoesAtivo = true;
    atualizarBotaoSomNotificacoes();
  }).catch(function () {
    const botao = document.getElementById("botao-som-notificacoes");
    if (botao) botao.title = "Não foi possível ativar o áudio; tente novamente.";
  });
}

function tocarSomNotificacao() {
  if (!somNotificacoesAtivo || !contextoAudioNotificacoes) return;
  const tocar = function () {
    const agora = contextoAudioNotificacoes.currentTime;
    const oscilador = contextoAudioNotificacoes.createOscillator();
    const volume = contextoAudioNotificacoes.createGain();
    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(660, agora);
    oscilador.frequency.exponentialRampToValueAtTime(520, agora + 0.16);
    volume.gain.setValueAtTime(0.0001, agora);
    volume.gain.exponentialRampToValueAtTime(0.07, agora + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, agora + 0.2);
    oscilador.connect(volume);
    volume.connect(contextoAudioNotificacoes.destination);
    oscilador.start(agora);
    oscilador.stop(agora + 0.21);
  };
  if (contextoAudioNotificacoes.state === "suspended") {
    contextoAudioNotificacoes.resume().then(tocar).catch(function () {
      somNotificacoesAtivo = false;
      atualizarBotaoSomNotificacoes();
    });
    return;
  }
  tocar();
}

function mostrarToastMensagem(contato, mensagem) {
  const container = document.getElementById("toast-notificacoes");
  if (!container) return;
  while (container.children.length >= 3) container.firstElementChild.remove();

  const toast = document.createElement("button");
  const titulo = document.createElement("strong");
  const trecho = document.createElement("span");
  toast.type = "button";
  toast.className = "toast-mensagem";
  toast.dataset.contactId = String(contato.id);
  titulo.textContent = "Nova mensagem de " + contato.nome;
  trecho.textContent = String(mensagem.content || mensagem.texto || "Abra a conversa para ler.")
    .replace(/\s+/g, " ")
    .slice(0, 120);
  toast.appendChild(titulo);
  toast.appendChild(trecho);
  toast.setAttribute("aria-label", titulo.textContent + ": " + trecho.textContent);
  toast.addEventListener("click", function () {
    window.clearTimeout(toast.dataset.timeoutId);
    toast.remove();
    abrirConversa(contato.nome, contato.cidade, contato.avatar, contato.id)
      .catch(mostrarErroChat);
  });
  container.appendChild(toast);
  toast.dataset.timeoutId = String(window.setTimeout(function () {
    toast.remove();
  }, 6500));
}

function limparToastsDaConversa(id) {
  document.querySelectorAll(".toast-mensagem").forEach(function (toast) {
    if (toast.dataset.contactId === String(id)) {
      window.clearTimeout(Number(toast.dataset.timeoutId));
      toast.remove();
    }
  });
}

function tratarMensagemRecebida(contato, mensagem) {
  const chat = document.getElementById("chat");
  const conversaVisivel = conversaAtivaId === contato.id &&
    chat && !chat.hidden && document.visibilityState === "visible";
  if (conversaVisivel) {
    marcarConversaComoLida(contato.id);
    return true;
  }
  registrarMensagemNaoLida(contato.id);
  mostrarToastMensagem(contato, mensagem);
  tocarSomNotificacao();
  return false;
}

async function obterContatoMensagem(senderId) {
  const viajante = viajantesMapa.find(function (item) { return item.id === senderId; });
  if (viajante) {
    return { id: viajante.id, nome: viajante.nome, cidade: viajante.cidade, avatar: viajante.avatar };
  }
  const contatoSalvo = contatosConversasSupabase[senderId];
  if (contatoSalvo) return contatoSalvo;
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("profiles")
      .select("id,nome,cidade,avatar")
      .eq("id", senderId)
      .maybeSingle();
    if (!error && data) {
      return { id: data.id, nome: data.nome, cidade: data.cidade, avatar: data.avatar || "🌍" };
    }
    if (error) {
      definirStatusSupabase("Mensagem recebida, mas não foi possível carregar o perfil do remetente: " + error.message, true);
    }
  }
  return { id: senderId, nome: "Viajante", cidade: "", avatar: "🌍" };
}

function simularRespostaLocal(id) {
  const dados = obterArmazenamentoConversasMapa();
  const conversa = dados.conversations[id];
  if (!conversa) return;
  const mensagem = {
    id: "local-sim-" + Date.now() + "-" + Math.random().toString(36).slice(2),
    remetente: "viajante",
    texto: "Resposta demonstrativa — este chat está em modo local e não envia mensagens a viajantes reais.",
    enviadaEm: new Date().toISOString()
  };
  conversa.mensagens.push(mensagem);
  conversa.updatedAt = mensagem.enviadaEm;
  salvarArmazenamentoConversasMapa(dados);

  const contato = {
    id: id,
    nome: conversa.nome,
    cidade: conversa.cidade,
    avatar: conversa.avatar
  };
  const conversaVisivel = tratarMensagemRecebida(contato, mensagem);
  if (conversaVisivel) renderizarMensagensConversa(id);
  renderizarListaConversas();
  renderizarViajantesMapa();
}

function renderizarMensagensConversa(id) {
  const lista = document.getElementById("lista-mensagens");
  if (!lista) return;

  lista.textContent = "";
  const dados = obterArmazenamentoConversasMapa();
  const conversa = dados.conversations[id];
  if (!conversa || !conversa.mensagens.length) {
    const vazio = document.createElement("p");
    vazio.className = "estado-conversa";
    vazio.textContent = "Ainda não há mensagens. Escreva para iniciar a conversa.";
    lista.appendChild(vazio);
    return;
  }

  conversa.mensagens.forEach(function (mensagem) {
    const item = document.createElement("article");
    item.className = "mensagem-chat " + (mensagem.remetente === "eu" ? "mensagem-minha" : "mensagem-recebida");
    const texto = document.createElement("p");
    texto.textContent = mensagem.texto;
    const horario = document.createElement("time");
    horario.dateTime = mensagem.enviadaEm;
    horario.textContent = (mensagem.remetente === "eu" ? "Você · " : conversa.nome + " · ") +
      formatarDataHoraChat(mensagem.enviadaEm);
    item.appendChild(texto);
    item.appendChild(horario);
    lista.appendChild(item);
  });

  lista.scrollTop = lista.scrollHeight;
}

async function renderizarMensagensSupabase(id) {
  const lista = document.getElementById("lista-mensagens");
  if (!lista || !usuarioSupabase || !supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("messages")
    .select("id,sender_id,receiver_id,content,created_at")
    .or("sender_id.eq." + usuarioSupabase.id + ",receiver_id.eq." + usuarioSupabase.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;

  const mensagens = data.filter(function (mensagem) {
    return (
      (mensagem.sender_id === usuarioSupabase.id && mensagem.receiver_id === id) ||
      (mensagem.sender_id === id && mensagem.receiver_id === usuarioSupabase.id)
    );
  }).reverse();
  lista.textContent = "";
  if (!mensagens.length) {
    const vazio = document.createElement("p");
    vazio.className = "estado-conversa";
    vazio.textContent = "Ainda não há mensagens. Escreva para iniciar a conversa.";
    lista.appendChild(vazio);
    return;
  }

  mensagens.forEach(function (mensagem) {
    const item = document.createElement("article");
    item.className = "mensagem-chat " +
      (mensagem.sender_id === usuarioSupabase.id ? "mensagem-minha" : "mensagem-recebida");
    const texto = document.createElement("p");
    texto.textContent = mensagem.content;
    const horario = document.createElement("time");
    horario.dateTime = mensagem.created_at;
    horario.textContent = (mensagem.sender_id === usuarioSupabase.id ? "Você · " : "") +
      formatarDataHoraChat(mensagem.created_at);
    item.appendChild(texto);
    item.appendChild(horario);
    lista.appendChild(item);
  });
  lista.scrollTop = lista.scrollHeight;
}

async function abrirConversa(nome, cidade, avatar, id) {
  if (usarSupabase && (!usuarioSupabase || !supabaseClient)) {
    navegarParaHash("login");
    throw new Error("Entre para iniciar uma conversa.");
  }
  if (obterTelaParaHash(window.location.hash) !== "conversas") {
    navegarParaHash("conversas");
  }
  limparToastsDaConversa(id);
  const viajante = viajantesMapa.find(function (item) {
    return item.id === id || (item.nome === nome && item.cidade === cidade);
  });
  if (usarSupabase) {
    let contato = viajante || contatosConversasSupabase[id];
    if (!contato) {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("id,nome,cidade,avatar")
        .eq("id", id)
        .single();
      if (error) throw error;
      contato = {
        id: data.id,
        nome: data.nome,
        cidade: data.cidade,
        avatar: data.avatar || "🌍"
      };
    }
    conversaAtivaId = contato.id;
    marcarConversaComoLida(contato.id);
    document.getElementById("estado-chat-vazio").hidden = true;
    document.getElementById("chat").hidden = false;
    document.getElementById("titulo-chat").textContent = "Conversando com " + contato.nome;
    renderizarAvatarElemento(
      document.getElementById("avatar-chat"),
      contato.avatar || avatar,
      contato.nome
    );
    document.getElementById("aviso-chat").textContent =
      "Mensagens sincronizadas com o Supabase e visíveis aos participantes da conversa.";
    await renderizarMensagensSupabase(contato.id);
    renderizarListaConversas();
    document.getElementById("texto-mensagem").focus({ preventScroll: true });
    return;
  }

  if (!viajante) return;

  const dados = obterArmazenamentoConversasMapa();
  let conversa = dados.conversations[viajante.id];
  if (!conversa) {
    conversa = {
      viajanteId: viajante.id,
      nome: viajante.nome,
      cidade: viajante.cidade,
      avatar: viajante.avatar || avatar || "🌍",
      mensagens: [],
      createdAt: new Date().toISOString(),
      updatedAt: null
    };
    dados.conversations[viajante.id] = conversa;
  }
  if (!Array.isArray(conversa.mensagens)) {
    throw new Error("O histórico desta conversa tem um formato inválido.");
  }
  conversa.nome = viajante.nome;
  conversa.cidade = viajante.cidade;
  conversa.avatar = viajante.avatar || avatar || conversa.avatar || "🌍";
  salvarArmazenamentoConversasMapa(dados);

  conversaAtivaId = viajante.id;
  marcarConversaComoLida(viajante.id);
  document.getElementById("estado-chat-vazio").hidden = true;
  document.getElementById("chat").hidden = false;
  document.getElementById("titulo-chat").textContent = "Conversando com " + viajante.nome;
  renderizarAvatarElemento(document.getElementById("avatar-chat"), conversa.avatar, conversa.nome);
  document.getElementById("aviso-chat").textContent =
    "Modo local: mensagens ficam neste navegador; respostas demonstrativas não são enviadas a pessoas reais.";
  renderizarListaConversas();
  renderizarMensagensConversa(conversaAtivaId);
  document.getElementById("texto-mensagem").focus({ preventScroll: true });
}

async function enviarMensagemSupabase(texto) {
  if (!usuarioSupabase || !supabaseClient || !conversaAtivaId) {
    throw new Error("Entre e abra uma conversa antes de enviar mensagens.");
  }
  const { error } = await supabaseClient.from("messages").insert({
    sender_id: usuarioSupabase.id,
    receiver_id: conversaAtivaId,
    content: texto
  });
  if (error) throw error;
  document.getElementById("texto-mensagem").value = "";
  document.getElementById("aviso-chat").textContent = "Mensagem enviada e sincronizada.";
  await Promise.all([
    renderizarMensagensSupabase(conversaAtivaId),
    atualizarConversasSupabase()
  ]);
  document.getElementById("texto-mensagem").focus();
}

function configurarChat() {
  const lista = document.getElementById("lista-conversas");
  const busca = document.getElementById("buscar-conversa");
  const botaoAtualizar = document.getElementById("atualizar-conversas");
  const botaoSom = document.getElementById("botao-som-notificacoes");
  const form = document.getElementById("form-mensagem");
  const campoMensagem = document.getElementById("texto-mensagem");
  const botaoFechar = document.getElementById("fechar-chat");

  if (botaoSom) {
    botaoSom.addEventListener("click", alternarSomNotificacoes);
    atualizarBotaoSomNotificacoes();
  }
  atualizarBadgeMenuNaoLidas();
  document.addEventListener("visibilitychange", function () {
    const chat = document.getElementById("chat");
    if (document.visibilityState !== "visible" || !chat || chat.hidden || !conversaAtivaId) return;
    marcarConversaComoLida(conversaAtivaId);
    limparToastsDaConversa(conversaAtivaId);
    if (usarSupabase) {
      renderizarMensagensSupabase(conversaAtivaId).catch(mostrarErroChat);
    } else {
      renderizarMensagensConversa(conversaAtivaId);
    }
  });

  if (lista) {
    lista.addEventListener("click", function (evento) {
      const botao = evento.target.closest("[data-id-conversa]");
      if (!botao || !lista.contains(botao)) return;
      if (usarSupabase) {
        const contato = contatosConversasSupabase[botao.dataset.idConversa];
        if (contato) {
          abrirConversa(contato.nome, contato.cidade, contato.avatar, contato.id)
            .catch(mostrarErroChat);
        }
        return;
      }
      const dados = obterArmazenamentoConversasMapa();
      const conversa = dados.conversations[botao.dataset.idConversa];
      if (conversa) {
        abrirConversa(conversa.nome, conversa.cidade, conversa.avatar, botao.dataset.idConversa);
      }
    });
  }

  if (busca) busca.addEventListener("input", renderizarListaConversas);
  if (botaoAtualizar) {
    botaoAtualizar.addEventListener("click", function () {
      if (usarSupabase) {
        Promise.all([atualizarConversasSupabase(), atualizarViajantesSupabase()])
          .catch(mostrarErroChat);
      } else {
        renderizarListaConversas();
      }
    });
  }

  if (botaoFechar) {
    botaoFechar.addEventListener("click", function () {
      document.getElementById("chat").hidden = true;
      document.getElementById("estado-chat-vazio").hidden = false;
      document.getElementById("aviso-chat").textContent = "";
      conversaAtivaId = null;
      renderizarListaConversas();
    });
  }

  if (form && campoMensagem) {
    form.addEventListener("submit", async function (evento) {
      evento.preventDefault();
      const texto = campoMensagem.value.trim();
      if (!texto || !conversaAtivaId) return;
      if (usarSupabase) {
        try {
          await enviarMensagemSupabase(texto);
        } catch (erro) {
          mostrarErroChat(erro);
        }
        return;
      }

      const dados = obterArmazenamentoConversasMapa();
      const conversa = dados.conversations[conversaAtivaId];
      if (!conversa) {
        throw new Error("A conversa ativa não foi encontrada no armazenamento local.");
      }

      const enviadaEm = new Date().toISOString();
      conversa.mensagens.push({
        remetente: "eu",
        texto: texto,
        enviadaEm: enviadaEm
      });
      conversa.updatedAt = enviadaEm;
      salvarArmazenamentoConversasMapa(dados);
      campoMensagem.value = "";
      const idConversaResposta = conversaAtivaId;
      document.getElementById("aviso-chat").textContent =
        "Modo local: resposta demonstrativa em instantes; nada será enviado a viajantes reais.";
      renderizarMensagensConversa(conversaAtivaId);
      renderizarListaConversas();
      window.setTimeout(function () {
        try {
          simularRespostaLocal(idConversaResposta);
        } catch (erro) {
          mostrarErroChat(erro);
        }
      }, 1800);
      campoMensagem.focus();
    });
  }

  renderizarListaConversas();
}

function normalizarTextoTurismo(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function encontrarPaisNaPergunta(pergunta) {
  const texto = normalizarTextoTurismo(pergunta);
  const aliases = [
    { code: "BR", terms: ["brasil", "brazil", "rio de janeiro", "joao pessoa"] },
    { code: "CL", terms: ["chile", "santiago"] },
    { code: "PT", terms: ["portugal", "lisboa", "sintra"] },
    { code: "IE", terms: ["irlanda", "ireland", "dublin", "galway"] },
    { code: "TW", terms: ["taiwan", "taipei"] },
    { code: "JP", terms: ["japao", "japan", "toquio", "tokyo", "kyoto", "osaka"] }
  ];
  const pais = aliases.find(function (item) {
    return item.terms.some(function (termo) { return texto.includes(termo); });
  });
  return pais ? pais.code : null;
}

function nomePaisPorCodigo(codigo) {
  const viajante = viajantesMapa.find(function (item) {
    return item.paisCode === codigo;
  }) || viajantesMapaDemo.find(function (item) {
    return item.paisCode === codigo;
  });
  return viajante ? viajante.pais : null;
}

function preposicaoPaisPorCodigo(codigo) {
  return {
    BR: "no Brasil",
    CL: "no Chile",
    PT: "em Portugal",
    IE: "na Irlanda",
    TW: "em Taiwan",
    JP: "no Japão"
  }[codigo] || "";
}

function gerarRespostaAssistenteTurismo(pergunta) {
  const texto = normalizarTextoTurismo(pergunta);
  const filtroPais = filtroAtualMapa.tipo === "country" ? filtroAtualMapa.valor : null;
  const codigoPais = encontrarPaisNaPergunta(pergunta) || filtroPais;
  const pais = codigoPais ? nomePaisPorCodigo(codigoPais) : null;
  const nomeRegiao = filtroAtualMapa.tipo === "region"
    ? ({ "south-america": "América do Sul", europe: "Europa", "east-asia": "Ásia Oriental" }[filtroAtualMapa.valor])
    : null;
  const menciona = function (termos) {
    return termos.some(function (termo) { return texto.includes(termo); });
  };

  if (menciona(["como usar o mapa", "usar o mapa", "mapa", "marcador", "localizacao"])) {
    if (pais) {
      return "O mapa está filtrado por " + pais + ". Use “Ver no mapa” para centralizar um viajante e abra o marcador para ver o perfil ou iniciar uma conversa. " +
        (usarSupabase
          ? "Sua localização fica visível a outros usuários autenticados enquanto o compartilhamento estiver ativo."
          : "Seu marcador pessoal só aparece neste navegador quando o compartilhamento está ativo.");
    }
    if (nomeRegiao) {
      return "O mapa está destacando " + nomeRegiao + ". Escolha um país para filtrar os viajantes, ou clique em “Mundo” para ver todos os destinos.";
    }
    return usarSupabase
      ? "Use os filtros acima do mapa para escolher uma região ou país. Os marcadores mostram perfis autenticados com localização ativa; clique em um marcador para ver o perfil e iniciar uma conversa."
      : "Use os filtros acima do mapa para escolher uma região ou país. Os cartões e marcadores mostram viajantes de exemplo; clique em um marcador para ver o perfil e iniciar uma conversa.";
  }

  if (menciona(["visto", "documento", "passaporte", "imigracao", "entrada", "fronteira"])) {
    const destino = pais ? " para " + pais : " do destino escolhido";
    return "Sobre documentos" + destino + ": as exigências variam conforme sua nacionalidade, motivo e duração da viagem. Confira validade do passaporte, autorização ou visto aplicável e regras de trânsito diretamente nos canais oficiais de imigração e consulado antes de comprar passagens.";
  }

  if (menciona(["seguranca", "seguro", "golpe", "perigo"])) {
    const contexto = pais ? " " + preposicaoPaisPorCodigo(codigoPais) : " durante a viagem";
    const dicaLocal = codigoPais === "TW"
      ? " Em Taiwan, acompanhe alertas de clima e transporte e siga as orientações locais."
      : (codigoPais === "BR"
        ? " No Brasil, prefira transporte confiável, guarde objetos de valor e confirme a segurança do trajeto com fontes locais."
        : "");
    return "Dicas de segurança" + contexto + ": mantenha documentos e cópias em locais separados, use transporte identificado, cuide de seus pertences em áreas movimentadas e compartilhe seu roteiro com alguém de confiança." + dicaLocal + " Consulte também os avisos oficiais mais recentes.";
  }

  if (menciona(["costume", "cultura", "etiqueta", "cumpriment", "respeito", "tradicao"])) {
    const dicas = {
      TW: " Em Taiwan, observe as regras de cada templo e retire os sapatos quando houver indicação ou convite.",
      BR: " No Brasil, costumes variam bastante por região; pergunte antes de fotografar pessoas e respeite as normas de cada espaço.",
      CL: " No Chile, siga as orientações locais em áreas naturais e respeite as regras de conservação dos parques.",
      PT: " Em Portugal, respeite filas e o patrimônio histórico, especialmente em bairros residenciais e locais religiosos.",
      IE: " Na Irlanda, respeite filas e horários e peça autorização antes de fotografar pessoas ou propriedades privadas.",
      JP: " No Japão, é comum manter a voz baixa no transporte público, formar filas e seguir as regras de calçados indicadas em cada local."
    };
    return "Para costumes e etiqueta" + (pais ? " " + preposicaoPaisPorCodigo(codigoPais) : "") + ": observe o comportamento local, respeite regras em espaços religiosos e peça permissão antes de fotografar pessoas." + (codigoPais && dicas[codigoPais] ? dicas[codigoPais] : "");
  }

  if (menciona(["roteiro", "itinerario", "visitar", "dias", "passeio", "conhecer"])) {
    const roteiros = {
      BR: "No Brasil, um roteiro curto pode combinar João Pessoa e Recife; para outros lugares, considere as grandes distâncias e o clima regional.",
      CL: "No Chile, reserve dias para Santiago e Valparaíso; se incluir o Atacama, planeje deslocamentos e aclimatação à altitude.",
      PT: "Em Portugal, combine Lisboa com um dia em Sintra; acrescente Porto se tiver mais tempo.",
      IE: "Na Irlanda, combine Dublin com Galway e reserve tempo para deslocamentos e mudanças de clima.",
      TW: "Em Taiwan, comece por Taipei, explore mercados noturnos e reserve um dia para um passeio fora da capital.",
      JP: "No Japão, um primeiro roteiro pode combinar Tóquio, Kyoto e Osaka, conferindo tempos de trem antes de definir cada dia."
    };
    return pais && roteiros[codigoPais]
      ? "Sugestão de roteiro — " + pais + ": " + roteiros[codigoPais] + " Ajuste o ritmo à duração da viagem."
      : "Para montar um roteiro, escolha uma cidade-base, agrupe atrações por região e deixe margem para deslocamentos. Selecione um país no mapa ou cite o destino para receber uma sugestão mais específica.";
  }

  if (pais) {
    const dicas = {
      BR: "No Brasil, confira distâncias e clima antes de combinar cidades: as regiões são muito diferentes. João Pessoa é uma boa base para explorar praias e gastronomia local.",
      CL: "Em Santiago, o metrô ajuda a circular pela cidade. Para passeios fora dela, verifique horários e condições de transporte com antecedência.",
      PT: "Em Lisboa, considere o relevo ao planejar caminhadas e use transporte público para conectar bairros. Sintra é uma opção de passeio de um dia.",
      IE: "Em Dublin, leve roupas em camadas e confira o clima e os horários antes de passeios fora da cidade.",
      TW: "Em Taipei, o metrô facilita os deslocamentos e os mercados noturnos são uma forma popular de experimentar a culinária local.",
      JP: "No Japão, planeje os deslocamentos de trem com antecedência e confira as regras de cada atração e hospedagem."
    };
    return "Dica para " + pais + ": " + dicas[codigoPais] + " Quer saber sobre segurança, documentos, costumes ou roteiro?";
  }

  return "Posso ajudar com destinos, segurança, documentos e vistos, costumes locais ou roteiros. Cite um país do mapa — Brasil, Chile, Portugal, Irlanda, Taiwan ou Japão — ou filtre um país para receber dicas contextualizadas.";
}

function adicionarMensagemAssistente(texto, tipo) {
  const caixa = document.getElementById("ia-mensagens");
  const mensagem = document.createElement("div");
  mensagem.className = "ia-mensagem ia-mensagem-" + tipo;
  const conteudo = document.createElement("p");
  conteudo.textContent = texto;
  mensagem.appendChild(conteudo);
  caixa.appendChild(mensagem);
  caixa.scrollTop = caixa.scrollHeight;
}

function perguntarIA() {
  const input = document.getElementById("ia-input");
  const pergunta = input.value.trim();
  if (!pergunta) return;

  adicionarMensagemAssistente(pergunta, "usuario");
  input.value = "";
  adicionarMensagemAssistente(gerarRespostaAssistenteTurismo(pergunta), "assistente");
  input.focus();
}

function configurarAssistenteTurismo() {
  const form = document.getElementById("ia-formulario");
  const sugestoes = document.getElementById("ia-perguntas-rapidas");
  const input = document.getElementById("ia-input");

  if (form) {
    form.addEventListener("submit", function (evento) {
      evento.preventDefault();
      perguntarIA();
    });
  }

  if (sugestoes) {
    sugestoes.addEventListener("click", function (evento) {
      const botao = evento.target.closest("[data-pergunta-rapida]");
      if (!botao || !sugestoes.contains(botao)) return;
      input.value = botao.dataset.perguntaRapida;
      perguntarIA();
    });
  }
}
function abrirTela(nomeTela) {
  // 1. Esconde todas as telas
  document.querySelectorAll('.tela').forEach(tela => {
    tela.classList.remove('ativa');
  });

  // 2. Mostra a tela escolhida
  const telaAlvo = document.querySelector(`[data-tela="${nomeTela}"]`);
  if (telaAlvo) {
    telaAlvo.classList.add('ativa');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 3. Atualiza o destaque no menu
  document.querySelectorAll('[data-ir-para]').forEach(botao => {
    botao.classList.toggle('ativo', botao.dataset.irPara === nomeTela);
  });
}

// Conecta todos os botões de navegação (menu, botões do banner, links de login/cadastro)
document.addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-ir-para]');
  if (botao) {
    evento.preventDefault();
    abrirTela(botao.dataset.irPara);
  }
});

// Funções para abrir e fechar modais
function abrirModal(idModal) {
  document.getElementById(idModal)?.classList.add('aberto');
}

function fecharModal(idModal) {
  document.getElementById(idModal)?.classList.remove('aberto');
}
