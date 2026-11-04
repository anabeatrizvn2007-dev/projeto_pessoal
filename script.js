// Elementos da página.
const formulario = document.getElementById("form-busca");
const listaMoradores = document.getElementById("lista-moradores");

const formularioCadastro = document.getElementById("form-cadastro");
const mensagemCadastro = document.getElementById("mensagem-cadastro");

const formularioLogin = document.getElementById("form-login");
const mensagemLogin = document.getElementById("mensagem-login");

const statusConta = document.getElementById("status-conta");
const botaoSair = document.getElementById("botao-sair");

const formularioPerfil = document.getElementById("form-perfil");
const mensagemPerfil = document.getElementById("mensagem-perfil");

const listaConexoes = document.getElementById("lista-conexoes");
const atualizarConexoes = document.getElementById("atualizar-conexoes");

const listaConversas = document.getElementById("lista-conversas");
const buscaConversa = document.getElementById("buscar-conversa");
const atualizarConversas = document.getElementById("atualizar-conversas");

const areaChat = document.getElementById("chat");
const tituloChat = document.getElementById("titulo-chat");
const avatarChat = document.getElementById("avatar-chat");
const listaMensagens = document.getElementById("lista-mensagens");
const formularioMensagem = document.getElementById("form-mensagem");
const textoMensagem = document.getElementById("texto-mensagem");
const avisoChat = document.getElementById("aviso-chat");
const botaoFecharChat = document.getElementById("fechar-chat");
const botaoEnviar = formularioMensagem.querySelector('button[type="submit"]');

let consultaConexoes = 0;
let versaoConversas = 0;
let conversasSalvas = [];

let conexaoAberta = null;
let versaoChat = 0;
let atualizandoChat = false;
let trocandoConta = false;


// Funções auxiliares.
function normalizarTexto(texto) {
    return texto
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function criarTexto(tag, texto) {
    const elemento = document.createElement(tag);
    elemento.textContent = texto;
    return elemento;
}

function iniciais(nome) {
    return nome
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(function (parte) {
            return parte[0];
        })
        .join("")
        .toUpperCase();
}

// O SQLite armazena estas datas em UTC.
function dataMensagem(valor) {
    if (!valor) {
        return null;
    }

    const data = new Date(valor.replace(" ", "T") + "Z");

    return Number.isNaN(data.getTime()) ? null : data;
}

function formatarHora(data) {
    return data.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    });
}


// Moradores.
function mostrarMoradores(resultados) {
    listaMoradores.replaceChildren();

    if (resultados.length === 0) {
        listaMoradores.appendChild(
            criarTexto("p", "Nenhum morador encontrado para essa busca.")
        );
        return;
    }

    resultados.forEach(function (morador) {
        const cartao = document.createElement("article");
        cartao.className = "cartao-morador";

        cartao.appendChild(criarTexto("h3", morador.nome));
        cartao.appendChild(criarTexto("p", "📍 " + morador.cidade));

        cartao.appendChild(
            criarTexto("p", "Idiomas: " + morador.idiomas.join(", "))
        );

        cartao.appendChild(
            criarTexto("p", "Assuntos: " + morador.interesses.join(", "))
        );

        const botaoConexao = criarTexto("button", "Solicitar conexão");
        botaoConexao.type = "button";

        const mensagemConexao = criarTexto("p", "");
        mensagemConexao.setAttribute("role", "status");

        botaoConexao.addEventListener("click", async function () {
            botaoConexao.disabled = true;
            mensagemConexao.textContent = "Enviando solicitação...";

            try {
                const resposta = await fetch("/api/conexoes", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        destinatario_id: morador.id
                    })
                });

                const resultado = await resposta.json();
                mensagemConexao.textContent = resultado.mensagem;

                if (resposta.ok) {
                    botaoConexao.textContent = "Solicitação enviada";
                } else {
                    botaoConexao.disabled = false;
                }
            } catch (erro) {
                mensagemConexao.textContent =
                    "Não foi possível enviar. Confira o terminal do servidor.";

                botaoConexao.disabled = false;
            }
        });

        cartao.append(mensagemConexao, botaoConexao);
        listaMoradores.appendChild(cartao);
    });
}

formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const cidadeBuscada = normalizarTexto(
        document.getElementById("cidade").value
    );

    const interessesSelecionados = Array.from(
        document.querySelectorAll('input[name="interesse"]:checked')
    ).map(function (campo) {
        return normalizarTexto(campo.value);
    });

    listaMoradores.textContent = "Buscando moradores...";

    try {
        const resposta = await fetch("/api/moradores");

        if (!resposta.ok) {
            throw new Error("Erro ao buscar moradores.");
        }

        const moradores = await resposta.json();

        const resultados = moradores.filter(function (morador) {
            const mesmaCidade =
                normalizarTexto(morador.cidade) === cidadeBuscada;

            const temInteresseEmComum =
                interessesSelecionados.length === 0 ||
                interessesSelecionados.some(function (interesse) {
                    return morador.interesses.some(function (assunto) {
                        return normalizarTexto(assunto) === interesse;
                    });
                });

            return mesmaCidade && temInteresseEmComum;
        });

        mostrarMoradores(resultados);
    } catch (erro) {
        listaMoradores.textContent =
            "Não foi possível carregar os moradores. Confira o terminal.";
    }

    document.getElementById("moradores").scrollIntoView({
        behavior: "smooth"
    });
});


// Cadastro.
formularioCadastro.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const dados = {
        nome: document.getElementById("nome-cadastro").value,
        email: document.getElementById("email-cadastro").value,
        senha: document.getElementById("senha-cadastro").value
    };

    mensagemCadastro.textContent = "Criando conta...";

    try {
        const resposta = await fetch("/api/cadastro", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();
        mensagemCadastro.textContent = resultado.mensagem;

        if (resposta.ok) {
           const emailCriado = document.getElementById("email-cadastro").value;

formularioCadastro.reset();

document.getElementById("email-login").value = emailCriado;
mensagemLogin.textContent = "Conta criada! Digite sua senha para entrar.";

window.location.hash = "tela-login";
mostrarTela("login");

document.getElementById("senha-login").focus();
        }
    } catch (erro) {
        mensagemCadastro.textContent =
            "Não foi possível criar a conta. Confira o terminal.";
    }
});


// Conta conectada.
async function atualizarConta() {
    try {
        const resposta = await fetch("/api/sessao");

        if (!resposta.ok) {
            throw new Error("Erro ao consultar a sessão.");
        }

        const resultado = await resposta.json();
        document.querySelectorAll(
    'nav a[href="#tela-login"], nav a[href="#tela-cadastro"]'
).forEach(function (link) {
    link.hidden = resultado.conectado;
});

        if (resultado.conectado) {
            statusConta.textContent =
                "Você está na conta de " + resultado.nome + ".";

            botaoSair.hidden = false;
        } else {
            statusConta.textContent =
                "Você ainda não entrou em uma conta.";

            botaoSair.hidden = true;
        }
    } catch (erro) {
        statusConta.textContent = "Não foi possível verificar sua conta.";
        botaoSair.hidden = true;
    }
}

function limparConversasDaConta() {
    fecharConversa();

    versaoConversas++;
    consultaConexoes++;

    conversasSalvas = [];
    buscaConversa.value = "";

    listaConversas.replaceChildren();
    listaConexoes.replaceChildren();
    listaMoradores.textContent =
        "Faça uma busca para encontrar moradores.";
}


// Login.
formularioLogin.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    if (trocandoConta) {
        return;
    }

    trocandoConta = true;
    limparConversasDaConta();

    const dados = {
        email: document.getElementById("email-login").value,
        senha: document.getElementById("senha-login").value
    };

    mensagemLogin.textContent = "Entrando...";

    try {
        const resposta = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();
        mensagemLogin.textContent = resultado.mensagem;

        if (resposta.ok) {
            formularioLogin.reset();

            await atualizarConta();
            await carregarConexoes();
            await carregarConversas();
            await carregarPerfil();
            window.location.hash = "tela-inicio";
mostrarTela("inicio");

window.scrollTo({
    top: 0,
    behavior: "smooth"
});
        }
    } catch (erro) {
        mensagemLogin.textContent =
            "Não foi possível entrar. Confira o terminal.";
    } finally {
        trocandoConta = false;
    }
});


// Sair da conta.
botaoSair.addEventListener("click", async function () {
    if (trocandoConta) {
        return;
    }

    trocandoConta = true;
    limparConversasDaConta();

    try {
        const resposta = await fetch("/api/sair", {
            method: "POST"
        });

        if (!resposta.ok) {
            throw new Error("Erro ao sair.");
        }

        await atualizarConta();
        await carregarConexoes();
        await carregarConversas();
        await carregarPerfil();

        mensagemLogin.textContent = "Você saiu da sua conta.";
        window.location.hash = "tela-login";
    } catch (erro) {
        statusConta.textContent = "Não foi possível sair da conta.";
    } finally {
        trocandoConta = false;
    }
});


// Perfil.
async function carregarPerfil() {
    formularioPerfil.reset();
    formulario.reset();
    mensagemPerfil.textContent = "";

    try {
        const resposta = await fetch("/api/perfil");

        if (resposta.status === 401) {
            mensagemPerfil.textContent =
                "Entre na sua conta para usar o perfil.";
            return;
        }

        if (!resposta.ok) {
            throw new Error("Erro ao carregar perfil.");
        }

        const resultado = await resposta.json();

        if (!resultado.perfil) {
            return;
        }

        const perfil = resultado.perfil;

        document.getElementById("cidade-atual").value =
            perfil.cidade_atual;

        document.getElementById("destino-perfil").value =
            perfil.destino;

        document.getElementById("objetivo-perfil").value =
            perfil.objetivo;

        document.getElementById("idiomas-perfil").value =
            perfil.idiomas;

        document.getElementById("tipo-perfil").value =
            perfil.tipo_perfil;

        document.getElementById("cidade").value =
            perfil.destino;

        document.getElementById("objetivo").value =
            perfil.objetivo;

        document.querySelectorAll(
            'input[name="interesse"], input[name="interesse-perfil"]'
        ).forEach(function (campo) {
            campo.checked = perfil.interesses.includes(campo.value);
        });
    } catch (erro) {
        mensagemPerfil.textContent =
            "Não foi possível carregar o perfil.";
    }
}

formularioPerfil.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const dados = {
        cidade_atual: document.getElementById("cidade-atual").value,
        destino: document.getElementById("destino-perfil").value,
        objetivo: document.getElementById("objetivo-perfil").value,
        idiomas: document.getElementById("idiomas-perfil").value,
        tipo_perfil: document.getElementById("tipo-perfil").value,
        interesses: Array.from(
            document.querySelectorAll(
                'input[name="interesse-perfil"]:checked'
            )
        ).map(function (campo) {
            return campo.value;
        })
    };

    mensagemPerfil.textContent = "Salvando perfil...";

    try {
        const resposta = await fetch("/api/perfil", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();
        mensagemPerfil.textContent = resultado.mensagem;
    } catch (erro) {
        mensagemPerfil.textContent =
            "Não foi possível salvar. Confira o terminal.";
    }
});


// Pedidos de conexão.
async function carregarConexoes() {
    const consultaAtual = ++consultaConexoes;

    listaConexoes.textContent = "Carregando solicitações...";

    try {
        const resposta = await fetch("/api/conexoes/recebidas");
        const resultado = await resposta.json();

        if (consultaAtual !== consultaConexoes) {
            return;
        }

        if (!resposta.ok) {
            listaConexoes.textContent = resultado.mensagem;
            return;
        }

        const pendentes = resultado.filter(function (pedido) {
            return pedido.status === "pendente";
        });

        listaConexoes.replaceChildren();

        if (pendentes.length === 0) {
            listaConexoes.textContent =
                "Você não tem solicitações pendentes. As conexões aceitas ficam em Conversas.";
            return;
        }

        pendentes.forEach(function (pedido) {
            const cartao = document.createElement("article");
            cartao.className = "cartao-morador";

            cartao.appendChild(criarTexto("h3", pedido.nome));

            if (pedido.recebida) {
                cartao.appendChild(
                    criarTexto("p", "Quer se conectar com você.")
                );

                const botaoAceitar = criarTexto(
                    "button",
                    "Aceitar conexão"
                );

                botaoAceitar.type = "button";

                const aviso = criarTexto("p", "");
                aviso.setAttribute("role", "status");

                botaoAceitar.addEventListener("click", async function () {
                    const consultaDoPedido = consultaConexoes;
                    botaoAceitar.disabled = true;

                    try {
                        const respostaAceite = await fetch(
                            "/api/conexoes/" + pedido.id + "/aceitar",
                            {
                                method: "POST"
                            }
                        );

                        const dados = await respostaAceite.json();

                        if (consultaDoPedido !== consultaConexoes) {
                            return;
                        }

                        if (respostaAceite.ok) {
                            await carregarConexoes();
                            await carregarConversas();
                        } else {
                            aviso.textContent = dados.mensagem;
                            botaoAceitar.disabled = false;
                        }
                    } catch (erro) {
                        aviso.textContent =
                            "Não foi possível aceitar o pedido.";

                        botaoAceitar.disabled = false;
                    }
                });

                cartao.append(botaoAceitar, aviso);
            } else {
                cartao.appendChild(
                    criarTexto("p", "Aguardando a outra pessoa aceitar.")
                );
            }

            listaConexoes.appendChild(cartao);
        });
    } catch (erro) {
        if (consultaAtual === consultaConexoes) {
            listaConexoes.textContent =
                "Não foi possível carregar as solicitações.";
        }
    }
}

atualizarConexoes.addEventListener("click", carregarConexoes);


// Lista de conversas.
function mostrarConversas() {
    listaConversas.replaceChildren();

    const nomeBuscado = normalizarTexto(buscaConversa.value);

    const filtradas = conversasSalvas.filter(function (conversa) {
        return normalizarTexto(conversa.nome).includes(nomeBuscado);
    });

    if (filtradas.length === 0) {
        const texto = conversasSalvas.length
            ? "Nenhuma conversa com esse nome."
            : "Suas conexões aceitas aparecerão aqui. Encontre pessoas em Explorar!";

        const vazio = criarTexto("p", texto);
        vazio.className = "estado-conversa";

        listaConversas.appendChild(vazio);
        return;
    }

    filtradas.forEach(function (conversa) {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "linha-conversa";

        const avatar = criarTexto("span", iniciais(conversa.nome));
        avatar.className = "avatar-conversa";
        avatar.setAttribute("aria-hidden", "true");

        const resumo = document.createElement("span");
        resumo.className = "resumo-conversa";

        resumo.appendChild(criarTexto("strong", conversa.nome));

        resumo.appendChild(
            criarTexto(
                "span",
                conversa.ultima_mensagem || "Diga oi à sua nova conexão"
            )
        );

        const data = dataMensagem(conversa.ultima_data);
        const hora = criarTexto("time", "");

        if (data) {
            hora.dateTime = data.toISOString();

            const hoje = new Date().toDateString();

            hora.textContent = data.toDateString() === hoje
                ? formatarHora(data)
                : data.toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit"
                });
        }

        botao.append(avatar, resumo, hora);

        botao.addEventListener("click", function () {
            abrirChat(conversa.id, conversa.nome);
        });

        listaConversas.appendChild(botao);
    });
}

async function carregarConversas() {
    const versaoAtual = ++versaoConversas;

    try {
        const resposta = await fetch("/api/conversas");
        const dados = await resposta.json();

        if (versaoAtual !== versaoConversas) {
            return;
        }

        if (!resposta.ok) {
            conversasSalvas = [];
            listaConversas.textContent = dados.mensagem;
            return;
        }

        // Evita reconstruir a lista quando nada mudou.
        const mudou =
            JSON.stringify(conversasSalvas) !== JSON.stringify(dados);

        conversasSalvas = dados;

        if (mudou || listaConversas.children.length === 0) {
            mostrarConversas();
        }
    } catch (erro) {
        if (versaoAtual === versaoConversas) {
            listaConversas.textContent =
                "Não foi possível atualizar as conversas. Tente novamente.";
        }
    }
}

buscaConversa.addEventListener("input", mostrarConversas);
atualizarConversas.addEventListener("click", carregarConversas);


// Conversa aberta.
function fecharConversa() {
    versaoChat++;
    conexaoAberta = null;

    areaChat.hidden = true;
    listaMensagens.replaceChildren();

    delete listaMensagens.dataset.assinatura;

    formularioMensagem.reset();
    botaoEnviar.disabled = false;
    avisoChat.textContent = "";
}

function mostrarMensagens(mensagens, forcarRolagem = false) {
    const pertoDoFim =
        listaMensagens.scrollHeight -
        listaMensagens.scrollTop -
        listaMensagens.clientHeight < 90;

    const primeiraCarga =
        !listaMensagens.querySelector(".mensagem-chat");

    const posicaoAnterior = listaMensagens.scrollTop;

    listaMensagens.replaceChildren();

    listaMensagens.dataset.assinatura = JSON.stringify(mensagens);

    if (mensagens.length === 0) {
        const vazio = criarTexto(
            "p",
            "Toda conexão começa com um oi. Envie a primeira mensagem!"
        );

        vazio.className = "estado-conversa";
        listaMensagens.appendChild(vazio);
        return;
    }

    let ultimoDia = "";

    mensagens.forEach(function (mensagem) {
        const data = dataMensagem(mensagem.criada_em);
        const dia = data ? data.toLocaleDateString("pt-BR") : "";

        if (dia && dia !== ultimoDia) {
            const divisor = criarTexto("p", dia);
            divisor.className = "dia-conversa";

            listaMensagens.appendChild(divisor);
            ultimoDia = dia;
        }

        const bloco = document.createElement("div");

        bloco.className = mensagem.minha
            ? "mensagem-chat mensagem-minha"
            : "mensagem-chat mensagem-recebida";

        bloco.setAttribute(
            "aria-label",
            mensagem.minha ? "Você" : mensagem.nome
        );

        bloco.appendChild(criarTexto("p", mensagem.texto));

        const hora = criarTexto(
            "time",
            data ? formatarHora(data) : ""
        );

        if (data) {
            hora.dateTime = data.toISOString();
        }

        bloco.appendChild(hora);
        listaMensagens.appendChild(bloco);
    });

    if (primeiraCarga || pertoDoFim || forcarRolagem) {
        listaMensagens.scrollTop = listaMensagens.scrollHeight;
    } else {
        listaMensagens.scrollTop = posicaoAnterior;
    }
}

async function abrirChat(conexaoId, nome) {
    fecharConversa();

    conexaoAberta = conexaoId;
    const versaoAtual = versaoChat;

    tituloChat.textContent = nome;
    avatarChat.textContent = iniciais(nome);

    mostrarTela("conversa");
    window.location.hash = "tela-conversa";

    listaMensagens.textContent = "Carregando mensagens...";

    try {
        const resposta = await fetch(
            "/api/conexoes/" + conexaoId + "/mensagens"
        );

        const resultado = await resposta.json();

        if (versaoAtual !== versaoChat) {
            return;
        }

        if (!resposta.ok) {
            listaMensagens.textContent = resultado.mensagem;
            return;
        }

        mostrarMensagens(resultado.mensagens, true);
        textoMensagem.focus();
    } catch (erro) {
        if (versaoAtual === versaoChat) {
            listaMensagens.textContent =
                "Não foi possível carregar a conversa. Confira o terminal.";
        }
    }
}


// Enviar mensagem.
formularioMensagem.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    if (conexaoAberta === null || botaoEnviar.disabled) {
        return;
    }

    const texto = textoMensagem.value.trim();

    if (!texto) {
        avisoChat.textContent = "Escreva uma mensagem.";
        return;
    }

    const conexaoId = conexaoAberta;
    const versaoAtual = versaoChat;

    botaoEnviar.disabled = true;
    avisoChat.textContent = "Enviando...";

    try {
        const resposta = await fetch(
            "/api/conexoes/" + conexaoId + "/mensagens",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    texto: texto
                })
            }
        );

        const resultado = await resposta.json();

        if (versaoAtual !== versaoChat) {
            return;
        }

        if (!resposta.ok) {
            avisoChat.textContent = resultado.mensagem;
            return;
        }

        mostrarMensagens(resultado.mensagens, true);

        if (textoMensagem.value.trim() === texto) {
            formularioMensagem.reset();
        }

        avisoChat.textContent = "Mensagem enviada!";
        textoMensagem.focus();
    } catch (erro) {
        if (versaoAtual === versaoChat) {
            avisoChat.textContent =
                "Não foi possível confirmar o envio. Feche e reabra a conversa antes de tentar novamente.";
        }
    } finally {
        if (versaoAtual === versaoChat) {
            botaoEnviar.disabled = false;
        }
    }
});

botaoFecharChat.addEventListener("click", function () {
    fecharConversa();
    window.location.hash = "tela-conversas";
});


// Navegação entre telas.
const telasLA = {
    inicio: [".apresentacao", "#sobre"],
    explorar: ["#encontrar", "#moradores"],
    conexoes: ["#conexoes"],
    conversas: ["#conversas"],
    destinos: ["#destinos", "#creators"],
    assistente: ["#assistente"],
    perfil: ["#perfil"],
    cadastro: ["#cadastro"],
    login: ["#login"],
    conversa: ["#chat"]
};

function mostrarTela(nome) {
    if (!Object.prototype.hasOwnProperty.call(telasLA, nome)) {
        nome = "inicio";
    }

    document.querySelectorAll("main > section").forEach(function (secao) {
        secao.hidden = secao.id !== "area-conta";
    });

    telasLA[nome].forEach(function (seletor) {
        const secao = document.querySelector(seletor);

        if (secao) {
            secao.hidden = false;
        }
    });

    const menuAtivo = nome === "conversa" ? "conversas" : nome;

    document.querySelectorAll("nav a").forEach(function (link) {
        if (link.getAttribute("href") === "#tela-" + menuAtivo) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

function navegarPeloEndereco() {
    const hash = window.location.hash;

    const nome = hash.startsWith("#tela-")
        ? hash.replace("#tela-", "")
        : "inicio";

    if (nome === "conversa" && conexaoAberta === null) {
        window.location.hash = "tela-conversas";
        return;
    }

    if (nome !== "conversa" && conexaoAberta !== null) {
        fecharConversa();
    }

    mostrarTela(nome);

    if (!trocandoConta) {
        if (nome === "conversas") {
            carregarConversas();
        }

        if (nome === "conexoes") {
            carregarConexoes();
        }
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

window.addEventListener("hashchange", navegarPeloEndereco);


// Atualização automática a cada cinco segundos.
setInterval(async function () {
    if (document.hidden || atualizandoChat || trocandoConta) {
        return;
    }

    if (window.location.hash === "#tela-conversas") {
        carregarConversas();
    }

    if (conexaoAberta === null || botaoEnviar.disabled) {
        return;
    }

    const conexaoId = conexaoAberta;
    const versaoAtual = versaoChat;

    // Não aplica uma consulta iniciada antes de um novo envio.
    const assinaturaAnterior = listaMensagens.dataset.assinatura;

    atualizandoChat = true;

    try {
        const resposta = await fetch(
            "/api/conexoes/" + conexaoId + "/mensagens"
        );

        const resultado = await resposta.json();

        if (
            versaoAtual !== versaoChat ||
            botaoEnviar.disabled ||
            assinaturaAnterior !== listaMensagens.dataset.assinatura
        ) {
            return;
        }

        if (resposta.ok) {
            const assinatura = JSON.stringify(resultado.mensagens);

            if (listaMensagens.dataset.assinatura !== assinatura) {
                mostrarMensagens(resultado.mensagens);
            }

            if (avisoChat.textContent.startsWith("Conexão interrompida")) {
                avisoChat.textContent = "";
            }
        } 
        else if (resposta.status === 401 || resposta.status === 403) {
            fecharConversa();
            window.location.hash = "tela-conversas";
        } 
        else {
            avisoChat.textContent =
                "Não foi possível atualizar a conversa. Tentando novamente...";
        }
    } catch (erro) {
        if (versaoAtual === versaoChat) {
            avisoChat.textContent =
                "Conexão interrompida. Tentando atualizar...";
        }
    } finally {
        atualizandoChat = false;
    }
}, 5000);


// Carregamento inicial.
atualizarConta();
carregarPerfil();
carregarConexoes();
carregarConversas();
navegarPeloEndereco();