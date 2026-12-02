
import os

from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    session,
    jsonify
)

from anonimato import gerar_id

from armazenamento import (
    inicializar_banco,
    limpar_sessoes_expiradas,
    criar_usuario,
    buscar_usuario,
    cancelar_usuario,
    registrar_avaliacao
)

from pareamento import tentar_parear

from chat import (
    obter_conversa,
    obter_mensagens,
    enviar_mensagem,
    encerrar_atendimento
)


app = Flask(__name__)

app.secret_key = os.environ.get(
    "SECRET_KEY",
    "chave-temporaria-apenas-para-desenvolvimento"
)

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# Inicializa o banco de dados.
inicializar_banco()

# Realiza uma limpeza inicial de usuários expirados.
limpar_sessoes_expiradas()


@app.route("/")
def inicio():
    session.clear()
    return render_template("index.html")


@app.route("/entrar/<papel>", methods=["POST"])
def entrar(papel):

    if papel not in ["estudante", "ouvinte"]:
        return redirect(url_for("inicio"))

    session.clear()

    usuario_id = gerar_id()

    criar_usuario(usuario_id, papel)

    session["usuario_id"] = usuario_id

    return redirect(
        url_for("aguardando", papel=papel)
    )


@app.route("/aguardando/<papel>")
def aguardando(papel):

    usuario_id = session.get("usuario_id")

    if not usuario_id:
        return redirect(url_for("inicio"))

    usuario = buscar_usuario(usuario_id)

    if usuario is None or usuario["papel"] != papel:
        session.clear()
        return redirect(url_for("inicio"))

    if usuario["status"] == "conversando":
        return redirect(url_for("sala_chat"))

    if papel == "estudante":
        return render_template("estudante.html")

    return render_template("ouvinte.html")


@app.route("/chat")
def sala_chat():

    usuario_id = session.get("usuario_id")

    if not usuario_id:
        return redirect(url_for("inicio"))

    usuario = buscar_usuario(usuario_id)

    if usuario is None:
        session.clear()
        return redirect(url_for("inicio"))

    if not obter_conversa(usuario_id):
        return redirect(
            url_for("aguardando", papel=usuario["papel"])
        )

    return render_template(
        "chat.html",
        usuario_id=usuario_id,
        papel=usuario["papel"]
    )


@app.route("/api/status")
def status():

    # Verifica e exclui sessões com mais de duas horas.
    limpar_sessoes_expiradas()

    usuario_id = session.get("usuario_id")

    if not usuario_id:
        return jsonify({"status": "encerrado"})

    tentar_parear(usuario_id)

    usuario = buscar_usuario(usuario_id)

    if usuario is None:
        session.clear()
        return jsonify({"status": "encerrado"})

    return jsonify({
        "status": usuario["status"],
        "papel": usuario["papel"]
    })


@app.route("/api/mensagens", methods=["GET", "POST"])
def api_mensagens():

    usuario_id = session.get("usuario_id")

    if not usuario_id:
        return jsonify({
            "erro": "Sessão não encontrada."
        }), 401

    conversa_id = obter_conversa(usuario_id)

    if not conversa_id:
        return jsonify({
            "erro": "Conversa não encontrada."
        }), 404

    if request.method == "GET":

        return jsonify({
            "mensagens": obter_mensagens(conversa_id)
        })

    dados = request.get_json(silent=True) or {}

    mensagem = dados.get("mensagem", "")

    if not isinstance(mensagem, str):
        return jsonify({
            "erro": "Mensagem inválida."
        }), 400

    resultado = enviar_mensagem(
        usuario_id,
        conversa_id,
        mensagem
    )

    if not resultado["enviada"]:
        return jsonify(resultado), 400

    return jsonify(resultado)


@app.route("/api/avaliacao", methods=["POST"])
def api_avaliacao():

    usuario_id = session.get("usuario_id")

    if not usuario_id:
        return jsonify({
            "erro": "Sessão não encontrada."
        }), 401

    dados = request.get_json(silent=True) or {}

    resposta = dados.get("resposta")

    if resposta not in ["sim", "nao"]:
        return jsonify({
            "erro": "Avaliação inválida."
        }), 400

    # Registra somente a resposta, sem associar ao usuário.
    registrada = registrar_avaliacao(resposta)

    if not registrada:
        return jsonify({
            "erro": "Não foi possível registrar sua avaliação."
        }), 400

    # Encerra o atendimento e exclui os dados temporários.
    encerrar_atendimento(usuario_id)

    session.clear()

    return jsonify({
        "sucesso": True,
        "mensagem": "Obrigado por avaliar nossa conversa!"
    })


@app.route("/encerrar", methods=["POST"])
def encerrar():

    usuario_id = session.get("usuario_id")

    if usuario_id:
        encerrar_atendimento(usuario_id)

    session.clear()

    return jsonify({
        "sucesso": True
    })


@app.route("/cancelar", methods=["POST"])
def cancelar():

    usuario_id = session.get("usuario_id")

    if usuario_id:
        cancelar_usuario(usuario_id)

    session.clear()

    return redirect(url_for("inicio"))


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
