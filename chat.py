
from armazenamento import (
    conectar,
    listar_mensagens,
    salvar_mensagem,
    excluir_conversa
)

from moderacao import verificar_mensagem


def obter_conversa(usuario_id):

    with conectar() as banco:

        conversa = banco.execute("""
            SELECT conversa_id
            FROM usuarios
            WHERE id = ?
            AND status = 'conversando'
        """, (usuario_id,)).fetchone()

        if conversa:
            return conversa["conversa_id"]

        return None


def obter_mensagens(conversa_id):
    return listar_mensagens(conversa_id)


def enviar_mensagem(usuario_id, conversa_id, mensagem):

    mensagem = mensagem.strip()

    if not mensagem:
        return {
            "enviada": False,
            "erro": "Digite uma mensagem."
        }

    if len(mensagem) > 1000:
        return {
            "enviada": False,
            "erro": "A mensagem deve ter no máximo 1000 caracteres."
        }

    moderacao = verificar_mensagem(mensagem)

    # Bloqueia mensagens ofensivas e mensagens identificadas como risco.
    if moderacao["bloqueada"] or moderacao["risco"]:
        return {
            "enviada": False,
            "erro": "Mensagem bloqueada: identificada pela moderação.",
            "risco": moderacao["risco"],
            "alerta": moderacao["alerta"]
        }

    salva = salvar_mensagem(
        conversa_id,
        usuario_id,
        mensagem
    )

    if not salva:
        return {
            "enviada": False,
            "erro": "A conversa foi encerrada ou não está mais disponível."
        }

    return {
        "enviada": True,
        "risco": False,
        "alerta": None
    }


def encerrar_atendimento(usuario_id):
    excluir_conversa(usuario_id)
