import json
import secrets
import sqlite3
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import generate_password_hash, check_password_hash


app = Flask(__name__)

# Chave temporária para os testes locais.
# Reiniciar o servidor pode exigir um novo login.
app.secret_key = secrets.token_hex(32)

PASTA_PROJETO = Path(__file__).resolve().parent
BANCO = PASTA_PROJETO / "la.db"


# Prepara o banco sem apagar os dados existentes.
def preparar_banco():
    with sqlite3.connect(BANCO) as conexao:
        conexao.execute("""
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                senha_hash TEXT NOT NULL
            )
        """)

        conexao.execute("""
            CREATE TABLE IF NOT EXISTS perfis (
                usuario_id INTEGER PRIMARY KEY,
                cidade_atual TEXT NOT NULL,
                destino TEXT NOT NULL,
                objetivo TEXT NOT NULL,
                idiomas TEXT NOT NULL,
                interesses TEXT NOT NULL DEFAULT '[]',
                tipo_perfil TEXT NOT NULL DEFAULT 'viajante'
            )
        """)

        conexao.execute("""
            CREATE TABLE IF NOT EXISTS conexoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                remetente_id INTEGER NOT NULL,
                destinatario_id INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'pendente',
                UNIQUE(remetente_id, destinatario_id),
                CHECK(remetente_id != destinatario_id)
            )
        """)

        conexao.execute("""
            CREATE TABLE IF NOT EXISTS mensagens (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conexao_id INTEGER NOT NULL,
                autor_id INTEGER NOT NULL,
                texto TEXT NOT NULL,
                criada_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        colunas = {
            coluna[1]
            for coluna in conexao.execute("PRAGMA table_info(perfis)")
        }

        if "interesses" not in colunas:
            conexao.execute(
                "ALTER TABLE perfis "
                "ADD COLUMN interesses TEXT NOT NULL DEFAULT '[]'"
            )

        if "tipo_perfil" not in colunas:
            conexao.execute(
                "ALTER TABLE perfis "
                "ADD COLUMN tipo_perfil TEXT NOT NULL DEFAULT 'viajante'"
            )


# Arquivos do site.
@app.route("/")
def inicio():
    return send_from_directory(PASTA_PROJETO, "index.html")


@app.route("/style.css")
def estilo():
    return send_from_directory(PASTA_PROJETO, "style.css")


@app.route("/script.js")
def javascript():
    return send_from_directory(PASTA_PROJETO, "script.js")


@app.route("/supabase-config.js")
def configuracao_supabase():
    return send_from_directory(PASTA_PROJETO, "supabase-config.js")


@app.route("/logo-la.png")
def logo():
    return send_from_directory(PASTA_PROJETO, "logo-la.png")


@app.route("/api/status")
def status():
    return jsonify({
        "projeto": "LÁ",
        "mensagem": "O servidor do LÁ está funcionando!"
    })


# Cadastro.
@app.route("/api/cadastro", methods=["POST"])
def cadastrar():
    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"mensagem": "Dados inválidos."}), 400

    nome = dados.get("nome")
    email = dados.get("email")
    senha = dados.get("senha")

    if not all(
        isinstance(campo, str)
        for campo in (nome, email, senha)
    ):
        return jsonify({
            "mensagem": "Preencha todos os campos."
        }), 400

    nome = nome.strip()
    email = email.strip().lower()

    if not nome or "@" not in email or len(senha) < 8:
        return jsonify({
            "mensagem": (
                "Confira o nome, o e-mail e a senha "
                "de pelo menos 8 caracteres."
            )
        }), 400

    senha_protegida = generate_password_hash(senha)

    try:
        with sqlite3.connect(BANCO) as conexao:
            conexao.execute(
                """
                INSERT INTO usuarios (nome, email, senha_hash)
                VALUES (?, ?, ?)
                """,
                (nome, email, senha_protegida)
            )
    except sqlite3.IntegrityError:
        return jsonify({
            "mensagem": "Este e-mail já está cadastrado."
        }), 409

    return jsonify({
        "mensagem": "Conta criada com sucesso!"
    }), 201


# Login.
@app.route("/api/login", methods=["POST"])
def login():
    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"mensagem": "Dados inválidos."}), 400

    email = dados.get("email")
    senha = dados.get("senha")

    if not isinstance(email, str) or not isinstance(senha, str):
        return jsonify({
            "mensagem": "Preencha o e-mail e a senha."
        }), 400

    email = email.strip().lower()

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        usuario = conexao.execute(
            "SELECT id, nome, senha_hash FROM usuarios WHERE email = ?",
            (email,)
        ).fetchone()

    if usuario is None or not check_password_hash(
        usuario["senha_hash"], senha
    ):
        return jsonify({
            "mensagem": "E-mail ou senha incorretos."
        }), 401

    session.clear()
    session["usuario_id"] = usuario["id"]

    return jsonify({
        "mensagem": f"Bem-vinda ou bem-vindo ao LÁ, {usuario['nome']}!"
    })


# Consulta a conta conectada.
@app.route("/api/sessao")
def consultar_sessao():
    usuario_id = session.get("usuario_id")

    if usuario_id is None:
        return jsonify({"conectado": False})

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        usuario = conexao.execute(
            "SELECT nome FROM usuarios WHERE id = ?",
            (usuario_id,)
        ).fetchone()

    if usuario is None:
        session.clear()
        return jsonify({"conectado": False})

    return jsonify({
        "conectado": True,
        "nome": usuario["nome"]
    })


# Saída da conta.
@app.route("/api/sair", methods=["POST"])
def sair():
    session.clear()

    return jsonify({
        "mensagem": "Você saiu da sua conta."
    })


# Consulta e gravação do perfil.
@app.route("/api/perfil", methods=["GET", "POST"])
def perfil():
    usuario_id = session.get("usuario_id")

    if usuario_id is None:
        return jsonify({
            "mensagem": "Entre na sua conta primeiro."
        }), 401

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        usuario = conexao.execute(
            "SELECT id FROM usuarios WHERE id = ?",
            (usuario_id,)
        ).fetchone()

        if usuario is None:
            session.clear()

            return jsonify({
                "mensagem": "Entre na sua conta novamente."
            }), 401

        if request.method == "GET":
            registro = conexao.execute(
                """
                SELECT cidade_atual, destino, objetivo,
                       idiomas, interesses, tipo_perfil
                FROM perfis
                WHERE usuario_id = ?
                """,
                (usuario_id,)
            ).fetchone()

            if registro is None:
                return jsonify({"perfil": None})

            dados_perfil = dict(registro)

            dados_perfil["interesses"] = json.loads(
                dados_perfil["interesses"]
            )

            return jsonify({"perfil": dados_perfil})

        dados = request.get_json(silent=True)

        if not isinstance(dados, dict):
            return jsonify({
                "mensagem": "Dados inválidos."
            }), 400

        campos = [
            "cidade_atual",
            "destino",
            "objetivo",
            "idiomas"
        ]

        if not all(
            isinstance(dados.get(campo), str)
            for campo in campos
        ):
            return jsonify({
                "mensagem": "Confira os dados do perfil."
            }), 400

        cidade = dados["cidade_atual"].strip()
        destino = dados["destino"].strip()
        objetivo = dados["objetivo"].strip()
        idiomas = dados["idiomas"].strip()

        interesses = dados.get("interesses")
        tipo_perfil = dados.get("tipo_perfil")

        objetivos_validos = [
            "viajar",
            "morar",
            "trabalhar",
            "estudar",
            "idioma",
            "amizades"
        ]

        interesses_validos = [
            "aluguel",
            "trabalho",
            "transporte",
            "custo de vida",
            "cultura",
            "estudos"
        ]

        if tipo_perfil not in ["viajante", "morador"]:
            return jsonify({
                "mensagem": "Escolha como você quer participar do LÁ."
            }), 400

        if not cidade or not destino or objetivo not in objetivos_validos:
            return jsonify({
                "mensagem": "Preencha a cidade, o destino e o objetivo."
            }), 400

        if not isinstance(interesses, list) or not all(
            isinstance(item, str) and item in interesses_validos
            for item in interesses
        ):
            return jsonify({
                "mensagem": "Confira os interesses escolhidos."
            }), 400

        conexao.execute(
            """
            INSERT INTO perfis (
                usuario_id, cidade_atual, destino, objetivo,
                idiomas, interesses, tipo_perfil
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(usuario_id) DO UPDATE SET
                cidade_atual = excluded.cidade_atual,
                destino = excluded.destino,
                objetivo = excluded.objetivo,
                idiomas = excluded.idiomas,
                interesses = excluded.interesses,
                tipo_perfil = excluded.tipo_perfil
            """,
            (
                usuario_id,
                cidade,
                destino,
                objetivo,
                idiomas,
                json.dumps(interesses, ensure_ascii=False),
                tipo_perfil
            )
        )

    return jsonify({
        "mensagem": "Perfil salvo com sucesso!"
    })


# Moradores disponíveis na busca.
@app.route("/api/moradores")
def listar_moradores():
    usuario_atual = session.get("usuario_id", -1)

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        registros = conexao.execute(
            """
            SELECT usuarios.id, usuarios.nome,
                   perfis.cidade_atual, perfis.idiomas,
                   perfis.interesses
            FROM perfis
            JOIN usuarios ON usuarios.id = perfis.usuario_id
            WHERE perfis.tipo_perfil = ?
              AND usuarios.id != ?
            ORDER BY usuarios.nome
            """,
            ("morador", usuario_atual)
        ).fetchall()

    moradores = []

    for registro in registros:
        moradores.append({
            "id": registro["id"],
            "nome": registro["nome"],
            "cidade": registro["cidade_atual"],
            "idiomas": [
                idioma.strip()
                for idioma in registro["idiomas"].split(",")
                if idioma.strip()
            ],
            "interesses": json.loads(registro["interesses"])
        })

    return jsonify(moradores)


# Solicitar conexão.
@app.route("/api/conexoes", methods=["POST"])
def solicitar_conexao():
    remetente_id = session.get("usuario_id")

    if remetente_id is None:
        return jsonify({
            "mensagem": "Entre na sua conta para solicitar uma conexão."
        }), 401

    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"mensagem": "Dados inválidos."}), 400

    destinatario_id = dados.get("destinatario_id")

    if type(destinatario_id) is not int:
        return jsonify({"mensagem": "Morador inválido."}), 400

    if destinatario_id == remetente_id:
        return jsonify({
            "mensagem": "Você não pode se conectar com sua própria conta."
        }), 400

    try:
        with sqlite3.connect(BANCO) as conexao:
            conexao.execute("BEGIN IMMEDIATE")

            remetente = conexao.execute(
                "SELECT id FROM usuarios WHERE id = ?",
                (remetente_id,)
            ).fetchone()

            if remetente is None:
                session.clear()

                return jsonify({
                    "mensagem": "Entre novamente na sua conta."
                }), 401

            destinatario = conexao.execute(
                """
                SELECT usuarios.id
                FROM usuarios
                JOIN perfis ON perfis.usuario_id = usuarios.id
                WHERE usuarios.id = ?
                  AND perfis.tipo_perfil = 'morador'
                """,
                (destinatario_id,)
            ).fetchone()

            if destinatario is None:
                return jsonify({
                    "mensagem": "Este morador não está disponível."
                }), 404

            existente = conexao.execute(
                """
                SELECT id FROM conexoes
                WHERE (remetente_id = ? AND destinatario_id = ?)
                   OR (remetente_id = ? AND destinatario_id = ?)
                """,
                (
                    remetente_id,
                    destinatario_id,
                    destinatario_id,
                    remetente_id
                )
            ).fetchone()

            if existente:
                return jsonify({
                    "mensagem": (
                        "Já existe um pedido ou uma conexão entre vocês."
                    )
                }), 409

            conexao.execute(
                """
                INSERT INTO conexoes (remetente_id, destinatario_id)
                VALUES (?, ?)
                """,
                (remetente_id, destinatario_id)
            )

    except sqlite3.IntegrityError:
        return jsonify({
            "mensagem": "Este pedido já existe."
        }), 409

    return jsonify({
        "mensagem": (
            "Solicitação enviada! Aguarde a outra pessoa aceitar."
        )
    }), 201


# Pedidos enviados e recebidos.
@app.route("/api/conexoes/recebidas")
def listar_conexoes_recebidas():
    usuario_id = session.get("usuario_id")

    if usuario_id is None:
        return jsonify({
            "mensagem": "Entre na sua conta para consultar as conexões."
        }), 401

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        registros = conexao.execute(
            """
            SELECT conexoes.id, conexoes.status,
                   conexoes.destinatario_id, usuarios.nome
            FROM conexoes
            JOIN usuarios ON usuarios.id =
                CASE
                    WHEN conexoes.remetente_id = ?
                    THEN conexoes.destinatario_id
                    ELSE conexoes.remetente_id
                END
            WHERE conexoes.remetente_id = ?
               OR conexoes.destinatario_id = ?
            ORDER BY conexoes.id DESC
            """,
            (usuario_id, usuario_id, usuario_id)
        ).fetchall()

    return jsonify([
        {
            "id": registro["id"],
            "nome": registro["nome"],
            "status": registro["status"],
            "recebida": registro["destinatario_id"] == usuario_id
        }
        for registro in registros
    ])


# Aceitar pedido.
@app.route("/api/conexoes/<int:conexao_id>/aceitar", methods=["POST"])
def aceitar_conexao(conexao_id):
    usuario_id = session.get("usuario_id")

    if usuario_id is None:
        return jsonify({
            "mensagem": "Entre na sua conta primeiro."
        }), 401

    with sqlite3.connect(BANCO) as conexao:
        resultado = conexao.execute(
            """
            UPDATE conexoes
            SET status = 'aceita'
            WHERE id = ?
              AND destinatario_id = ?
              AND status = 'pendente'
            """,
            (conexao_id, usuario_id)
        )

        if resultado.rowcount == 0:
            return jsonify({
                "mensagem": "Pedido indisponível ou já respondido."
            }), 409

    return jsonify({
        "mensagem": "Conexão aceita!"
    })


# Lista de conversas com a última mensagem.
@app.route("/api/conversas")
def listar_conversas():
    usuario_id = session.get("usuario_id")

    if usuario_id is None:
        return jsonify({
            "mensagem": "Entre na sua conta para ver as conversas."
        }), 401

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        registros = conexao.execute(
            """
            SELECT c.id, u.nome,
                   m.texto AS ultima_mensagem,
                   m.criada_em AS ultima_data
            FROM conexoes c
            JOIN usuarios u ON u.id =
                CASE
                    WHEN c.remetente_id = ?
                    THEN c.destinatario_id
                    ELSE c.remetente_id
                END
            LEFT JOIN mensagens m ON m.id = (
                SELECT MAX(id)
                FROM mensagens
                WHERE conexao_id = c.id
            )
            WHERE c.status = 'aceita'
              AND (c.remetente_id = ? OR c.destinatario_id = ?)
            ORDER BY m.criada_em DESC, m.id DESC, c.id DESC
            """,
            (usuario_id, usuario_id, usuario_id)
        ).fetchall()

    return jsonify([
        dict(registro)
        for registro in registros
    ])


# Consultar e enviar mensagens.
@app.route(
    "/api/conexoes/<int:conexao_id>/mensagens",
    methods=["GET", "POST"]
)
def mensagens_chat(conexao_id):
    usuario_id = session.get("usuario_id")

    if usuario_id is None:
        return jsonify({
            "mensagem": "Entre na sua conta para conversar."
        }), 401

    with sqlite3.connect(BANCO) as conexao:
        conexao.row_factory = sqlite3.Row

        # Só os participantes de uma conexão aceita podem acessar.
        permissao = conexao.execute(
            """
            SELECT id FROM conexoes
            WHERE id = ?
              AND status = 'aceita'
              AND (remetente_id = ? OR destinatario_id = ?)
            """,
            (conexao_id, usuario_id, usuario_id)
        ).fetchone()

        if permissao is None:
            return jsonify({
                "mensagem": "Conversa indisponível para esta conta."
            }), 403

        if request.method == "POST":
            dados = request.get_json(silent=True)

            if not isinstance(dados, dict):
                return jsonify({
                    "mensagem": "Dados inválidos."
                }), 400

            texto = dados.get("texto")

            if not isinstance(texto, str):
                return jsonify({
                    "mensagem": "Escreva uma mensagem."
                }), 400

            texto = texto.strip()

            if not texto or len(texto) > 2000:
                return jsonify({
                    "mensagem": (
                        "A mensagem deve ter de 1 a 2000 caracteres."
                    )
                }), 400

            conexao.execute(
                """
                INSERT INTO mensagens (conexao_id, autor_id, texto)
                VALUES (?, ?, ?)
                """,
                (conexao_id, usuario_id, texto)
            )

        # Carrega as 100 mensagens mais recentes.
        registros = conexao.execute(
            """
            SELECT mensagens.id, mensagens.autor_id,
                   usuarios.nome, mensagens.texto,
                   mensagens.criada_em
            FROM mensagens
            JOIN usuarios ON usuarios.id = mensagens.autor_id
            WHERE mensagens.conexao_id = ?
            ORDER BY mensagens.id DESC
            LIMIT 100
            """,
            (conexao_id,)
        ).fetchall()

        mensagens = []

        for registro in reversed(registros):
            mensagens.append({
                "id": registro["id"],
                "nome": registro["nome"],
                "texto": registro["texto"],
                "criada_em": registro["criada_em"],
                "minha": registro["autor_id"] == usuario_id
            })

    return jsonify({
        "mensagens": mensagens
    })


if __name__ == "__main__":
    preparar_banco()
    app.run(debug=True)