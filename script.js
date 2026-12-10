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

const viajantesMapa = [
  { id: "camila-torres", nome: "Camila Torres", avatar: "👩🏻‍💻", cidade: "Santiago", pais: "Chile", paisCode: "CL", regiao: "south-america", coordenadas: [-33.4489, -70.6693], interesses: ["Estudos", "Cultura", "Trilhas"], bio: "Estudante em Santiago e guia de cafés, trilhas e vida universitária.", online: true },
  { id: "mariana-costa", nome: "Mariana Costa", avatar: "👩🏽‍🌿", cidade: "João Pessoa", pais: "Brasil", paisCode: "BR", regiao: "south-america", coordenadas: [-7.1195, -34.8450], interesses: ["Praias", "Gastronomia", "Natureza"], bio: "Trabalho remotamente perto da praia e adoro compartilhar dicas locais.", online: true },
  { id: "lucas-mendes", nome: "Lucas Mendes", avatar: "🧑🏻‍🎓", cidade: "Lisboa", pais: "Portugal", paisCode: "PT", regiao: "europe", coordenadas: [38.7223, -9.1393], interesses: ["História", "Estudos", "Gastronomia"], bio: "Estudante em Lisboa, sempre em busca de um novo miradouro.", online: false },
  { id: "rafael-souza", nome: "Rafael Souza", avatar: "🧑🏽‍💻", cidade: "Dublin", pais: "Irlanda", paisCode: "IE", regiao: "europe", coordenadas: [53.3498, -6.2603], interesses: ["Tecnologia", "Música", "Cultura"], bio: "Desenvolvedor em Dublin. Posso ajudar com dicas de trabalho e bairros.", online: true },
  { id: "mei-lin", nome: "Mei Lin", avatar: "👩🏻‍🎨", cidade: "Taipei", pais: "Taiwan", paisCode: "TW", regiao: "east-asia", coordenadas: [25.0330, 121.5654], interesses: ["Arte", "Comida de rua", "Cultura"], bio: "Artista local apaixonada pelos mercados noturnos e pela cultura de Taipei.", online: true },
  { id: "aya-nakamura", nome: "Aya Nakamura", avatar: "👩🏻‍🏫", cidade: "Tóquio", pais: "Japão", paisCode: "JP", regiao: "east-asia", coordenadas: [35.6762, 139.6503], interesses: ["Design", "Culinária", "Trens"], bio: "Professora em Tóquio. Compartilho passeios tranquilos e lugares favoritos.", online: false }
];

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

let contatoAtivo = null;
let watcherLocalizacao = null;
let mapaDestinosLeaflet = null;
let marcadoresViajantesMapa = [];
let marcadorUsuarioMapa = null;
let filtroAtualMapa = { tipo: "all", valor: "all" };

document.addEventListener("DOMContentLoaded", function () {
  iniciarMapa();
  renderizarMoradores();
  renderizarCreators();
  restaurarUsuarioAtivo();
  carregarPerfilSalvo();
  atualizarStatusConta();
  renderizarConexoes();
  configurarModalTermos();
  configurarFormularios();
  configurarChat();
});

function iniciarMapa() {
  const containerMapa = document.getElementById("mapa-destinos");
  if (!containerMapa) return;
  if (typeof L === "undefined") {
    document.getElementById("status-mapa").textContent =
      "Não foi possível carregar o mapa. Verifique a conexão e recarregue a página.";
    return;
  }

  mapaDestinosLeaflet = L.map(containerMapa, {
    scrollWheelZoom: true,
    zoomControl: true
  }).setView(vistasMapa.all.centro, vistasMapa.all.zoom);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap contributors</a>"
  }).addTo(mapaDestinosLeaflet);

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
          abrirConversa(viajante.nome, viajante.cidade, viajante.avatar);
        });
      }
    });

    return { viajante: viajante, marcador: marcador };
  });

  configurarFiltrosMapa();
  renderizarViajantesMapa();
  atualizarMarcadorUsuarioMapa();
}

function criarIconeViajanteMapa(viajante, proprio) {
  const classe = proprio ? "marcador-viajante marcador-proprio" : "marcador-viajante";
  const avatar = proprio ? (viajante.profile.avatar || "🌍") : viajante.avatar;
  const presenca = proprio
    ? '<span class="marcador-presenca marcador-presenca-proprio" aria-hidden="true"></span>'
    : '<span class="marcador-presenca ' + (viajante.online ? "online" : "offline") + '" aria-hidden="true"></span>';

  return L.divIcon({
    className: "icone-marcador-mapa",
    html: '<span class="' + classe + '"><span class="marcador-avatar">' + escaparHTML(avatar) + '</span>' + presenca + '</span>',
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
        '<span class="popup-viajante-avatar" aria-hidden="true">' + escaparHTML(viajante.avatar) + '</span>' +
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
        '<span class="popup-viajante-avatar" aria-hidden="true">' + escaparHTML(usuario.profile.avatar || "🌍") + '</span>' +
        '<div><h3>' + escaparHTML(usuario.name) + '</h3>' +
          '<p>' + (cidade || "Sua localização atual") + '</p></div>' +
      '</div>' +
      '<p class="popup-viajante-bio">' + escaparHTML(usuario.profile.bio || "Seu marcador privado está ativo.") + '</p>' +
      '<p class="popup-viajante-interesses">' + interesses + '</p>' +
      '<p class="nota-popup-privacidade">Este marcador só aparece para você neste navegador.</p>' +
    '</article>'
  );
}

function configurarFiltrosMapa() {
  const filtros = document.getElementById("filtros-mapa");
  const botaoMinhaLocalizacao = document.getElementById("botao-minha-localizacao");
  const lista = document.getElementById("lista-viajantes-mapa");

  if (filtros) {
    filtros.addEventListener("click", function (evento) {
      const botao = evento.target.closest("[data-tipo-filtro]");
      if (!botao || !filtros.contains(botao)) return;
      aplicarFiltroMapa(botao.dataset.tipoFiltro, botao.dataset.valorFiltro);
    });
  }

  if (lista) {
    lista.addEventListener("click", function (evento) {
      const botao = evento.target.closest("[data-centralizar-viajante]");
      if (!botao || !lista.contains(botao)) return;
      centralizarViajanteMapa(botao.dataset.centralizarViajante);
    });
  }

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

function renderizarViajantesMapa() {
  const lista = document.getElementById("lista-viajantes-mapa");
  const status = document.getElementById("status-mapa");
  const quantidade = document.getElementById("quantidade-viajantes-mapa");
  if (!lista || !status || !quantidade) return;

  const visiveis = viajantesMapa.filter(viajanteCorrespondeAoFiltro);
  const botaoAtivo = document.querySelector("#filtros-mapa .filtro-mapa.ativo");
  const tituloFiltro = botaoAtivo ? botaoAtivo.textContent.trim() : "Mundo";
  quantidade.textContent = visiveis.length + (visiveis.length === 1 ? " viajante" : " viajantes");
  status.textContent = visiveis.length + (visiveis.length === 1 ? " pessoa encontrada em " : " pessoas encontradas em ") + tituloFiltro + ".";

  lista.innerHTML = visiveis.map(function (viajante) {
    const interesses = viajante.interesses.map(function (interesse) {
      return '<span class="tag-interesse-mapa">' + escaparHTML(interesse) + '</span>';
    }).join("");

    return (
      '<article class="cartao-viajante-mapa">' +
        '<span class="avatar-viajante-mapa" aria-hidden="true">' + escaparHTML(viajante.avatar) + '</span>' +
        '<div class="dados-viajante-mapa">' +
          '<h4>' + escaparHTML(viajante.nome) + '</h4>' +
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

function centralizarViajanteMapa(id) {
  const item = marcadoresViajantesMapa.find(function (registro) {
    return registro.viajante.id === id;
  });
  if (!item || !mapaDestinosLeaflet) return;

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
  const usuario = JSON.parse(localStorage.getItem("la_usuario") || "null");
  return usuario ? normalizarUsuario(usuario) : null;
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
    avatar: document.getElementById(prefixo === "interesse-cadastro" ? "avatar-cadastro" : "avatar-perfil").value,
    travelInterests: interesses
  };
}

function configurarModalTermos() {
  const modal = document.getElementById("modal-termos");
  const fechar = document.getElementById("fechar-termos");
  if (!modal || !fechar) return;

  document.querySelectorAll("[data-abrir-termos]").forEach(function (botao) {
    botao.addEventListener("click", function () {
      if (typeof modal.showModal === "function") {
        modal.showModal();
      } else {
        modal.setAttribute("open", "");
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
  if (formCadastro && aceiteCadastro && botaoCadastrar) {
    aceiteCadastro.addEventListener("change", function () {
      botaoCadastrar.disabled = !aceiteCadastro.checked;
    });

    formCadastro.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!aceiteCadastro.checked) {
        if (mensagemCadastro) mensagemCadastro.textContent = "Aceite os termos para criar sua conta.";
        return;
      }

      const nome = document.getElementById("nome-cadastro").value.trim();
      const email = document.getElementById("email-cadastro").value.trim().toLowerCase();
      const senha = document.getElementById("senha-cadastro").value;
      const contas = JSON.parse(localStorage.getItem("la_contas") || "[]");
      const emailExistente = contas.some(function (conta) {
        return conta.email && conta.email.toLowerCase() === email;
      });
      if (emailExistente) {
        if (mensagemCadastro) mensagemCadastro.textContent = "Este e-mail já possui uma conta. Entre ou use outro e-mail.";
        return;
      }

      const perfil = criarPerfilLegadoDoFormulario(formCadastro, "interesse-cadastro", nome);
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
      localStorage.setItem("la_contas", JSON.stringify(contas));
      persistirUsuario(usuario);

      if (mensagemCadastro) mensagemCadastro.textContent = "Conta criada com sucesso! Bem-vindo(a), " + nome + ".";
      atualizarStatusConta();
      carregarPerfilSalvo();
      renderizarConexoes();
      formCadastro.reset();
      botaoCadastrar.disabled = true;
    });
  }

  const formLogin = document.getElementById("form-login");
  if (formLogin) {
    formLogin.addEventListener("submit", function (e) {
      e.preventDefault();
      const email = document.getElementById("email-login").value.trim().toLowerCase();
      const senha = document.getElementById("senha-login").value;
      const mensagem = document.getElementById("mensagem-login");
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
    formPerfil.addEventListener("submit", function (e) {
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

      const usuario = obterUsuarioAtivo();
      if (usuario) {
        usuario.name = nome;
        usuario.profile = perfil;
        usuario.privacy.terms.accepted = true;
        usuario.privacy.terms.acceptedAt = usuario.privacy.terms.acceptedAt || new Date().toISOString();
        persistirUsuario(usuario);
        atualizarStatusConta();
      } else {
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
      }

      if (perfil.role === "morador" && perfil.currentLocation.city) {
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

      const mensagem = document.getElementById("mensagem-perfil");
      if (mensagem) mensagem.textContent = "Perfil salvo com sucesso.";
    });
  }

  const botaoLocalizacao = document.getElementById("botao-localizacao");
  if (botaoLocalizacao) {
    botaoLocalizacao.addEventListener("click", function () {
      const usuario = obterUsuarioAtivo();
      if (usuario && usuario.privacy.locationSharing.enabled) {
        pausarCompartilhamentoLocalizacao();
      } else {
        iniciarCompartilhamentoLocalizacao();
      }
    });
  }

  const botaoSair = document.getElementById("botao-sair");
  if (botaoSair) {
    botaoSair.addEventListener("click", function () {
      pausarCompartilhamentoLocalizacao();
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
  const perfilLegado = JSON.parse(localStorage.getItem("la_perfil") || "null");
  const perfil = usuario ? usuario.profile : normalizarUsuario({}, perfilLegado).profile;
  const nome = usuario ? usuario.name : (perfilLegado && perfilLegado.nome) || "";

  document.getElementById("nome-perfil").value = nome;
  document.getElementById("bio-perfil").value = perfil.bio || "";
  document.getElementById("pais-atual").value = perfil.currentLocation.country || "";
  document.getElementById("cidade-atual").value = perfil.currentLocation.city || "";
  document.getElementById("avatar-perfil").value = perfil.avatar || "🌍";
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
  if (compartilhamento.status === "active" && compartilhamento.enabled) {
    return "Localização ativa. As coordenadas estão salvas somente neste dispositivo.";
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
    return "Compartilhamento pausado. As coordenadas salvas foram apagadas.";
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
    statusEl.textContent = "Você não está conectado. Crie uma conta ou entre abaixo.";
    cartaoPerfil.hidden = true;
    botaoSair.hidden = true;
    atualizarMarcadorUsuarioMapa();
    return;
  }

  statusEl.textContent = "Perfil ativo";
  cartaoPerfil.hidden = false;
  botaoSair.hidden = false;
  document.getElementById("avatar-perfil-ativo").textContent = usuario.profile.avatar || "🌍";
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
  atualizarMarcadorUsuarioMapa();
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
    document.getElementById("aceita-termos-perfil").focus();
    document.getElementById("perfil").scrollIntoView({ behavior: "smooth" });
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
  persistirUsuario(usuario);
  atualizarStatusConta();

  try {
    watcherLocalizacao = navigator.geolocation.watchPosition(
      function (posicao) {
        const usuarioAtual = obterUsuarioAtivo();
        if (!usuarioAtual || !usuarioAtual.privacy.locationSharing.enabled) return;
        usuarioAtual.privacy.locationSharing = {
          enabled: true,
          status: "active",
          latitude: posicao.coords.latitude,
          longitude: posicao.coords.longitude,
          accuracy: posicao.coords.accuracy,
          updatedAt: new Date(posicao.timestamp).toISOString()
        };
        persistirUsuario(usuarioAtual);
        atualizarStatusConta();
      },
      function (erro) {
        const usuarioAtual = obterUsuarioAtivo();
        if (!usuarioAtual || !usuarioAtual.privacy.locationSharing.enabled) return;
        watcherLocalizacao = null;
        const estado = erro.code === 1
          ? "denied"
          : (erro.code === 2 ? "unavailable" : (erro.code === 3 ? "timeout" : "error"));
        usuarioAtual.privacy.locationSharing = criarEstadoLocalizacao(estado);
        persistirUsuario(usuarioAtual);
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

function pausarCompartilhamentoLocalizacao() {
  if (watcherLocalizacao !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watcherLocalizacao);
  }
  watcherLocalizacao = null;

  const usuario = obterUsuarioAtivo();
  if (!usuario) return;
  usuario.privacy.locationSharing = criarEstadoLocalizacao("paused");
  persistirUsuario(usuario);
  atualizarStatusConta();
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
function abrirConversa(nome, cidade, avatar) {
contatoAtivo = { nome: nome, cidade: cidade };
const listaConversas = document.getElementById("conversas");
const secaoChat = document.getElementById("chat");
if (listaConversas) listaConversas.hidden = true;
if (!secaoChat) return;

secaoChat.hidden = false;
document.getElementById("titulo-chat").textContent = "Conversando com " + nome;
document.getElementById("avatar-chat").textContent = avatar || "🌍";
document.getElementById("aviso-chat").textContent = "";
secaoChat.scrollIntoView({ behavior: "smooth", block: "start" });
document.getElementById("texto-mensagem").focus();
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