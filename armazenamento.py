
import sqlite3
import os
import time


CAMINHO_BANCO = os.path.join(
    os.path.dirname(__file__),
    "database",
    "apoio.db"
)


def conectar():
    os.makedirs(os.path.dirname(CAMINHO_BANCO), exist_ok=True)

    conexao = sqlite3.connect(
        CAMINHO_BANCO,
        timeout=10
    )

    conexao.row_factory = sqlite3.Row
    conexao.execute("PRAGMA foreign_keys = ON")

    return conexao


def inicializar_banco():
    with conectar() as banco:

        banco.executescript("""
            CREATE TABLE IF NOT EXISTS conversas (
                id TEXT PRIMARY KEY,
                ativa INTEGER NOT NULL DEFAULT 1,
                criada_em REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS usuarios (
                id TEXT PRIMARY KEY,
                papel TEXT NOT NULL,
                status TEXT NOT NULL,
                conversa_id TEXT,
                criado_em REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS mensagens (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversa_id TEXT NOT NULL,
                remetente_id TEXT NOT NULL,
                conteudo TEXT NOT NULL,
                criada_em REAL NOT NULL,

                FOREIGN KEY (conversa_id)
                REFERENCES conversas(id)
                ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS indice_mensagens
            ON mensagens(conversa_id);

            CREATE TABLE IF NOT EXISTS avaliacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                resposta TEXT NOT NULL,
                criada_em REAL NOT NULL
            );
        """)


def limpar_sessoes_expiradas():
    """
    Exclui usuários e conversas com mais de duas horas.
    As mensagens são excluídas junto com suas conversas.
    """

    limite = time.time() - (2 * 60 * 60)

    with conectar() as banco:

        expiradas = banco.execute("""
            SELECT DISTINCT conversa_id
            FROM usuarios
            WHERE criado_em < ?
            AND conversa_id IS NOT NULL
        """, (limite,)).fetchall()

        for item in expiradas:

            conversa_id = item["conversa_id"]

            banco.execute("""
                DELETE FROM conversas
                WHERE id = ?
            """, (conversa_id,))

            banco.execute("""
                DELETE FROM usuarios
                WHERE conversa_id = ?
            """, (conversa_id,))

        banco.execute("""
            DELETE FROM usuarios
            WHERE criado_em < ?
        """, (limite,))


def criar_usuario(usuario_id, papel):
    with conectar() as banco:

        banco.execute("""
            INSERT INTO usuarios
            (id, papel, status, conversa_id, criado_em)
            VALUES (?, ?, 'aguardando', NULL, ?)
        """, (
            usuario_id,
            papel,
            time.time()
        ))


def buscar_usuario(usuario_id):
    with conectar() as banco:

        return banco.execute("""
            SELECT *
            FROM usuarios
            WHERE id = ?
        """, (usuario_id,)).fetchone()


def listar_mensagens(conversa_id):
    with conectar() as banco:

        mensagens = banco.execute("""
            SELECT
                mensagens.id,
                mensagens.remetente_id,
                mensagens.conteudo,
                mensagens.criada_em,
                usuarios.papel AS papel

            FROM mensagens

            INNER JOIN usuarios
            ON usuarios.id = mensagens.remetente_id
            AND usuarios.conversa_id = mensagens.conversa_id

            WHERE mensagens.conversa_id = ?

            ORDER BY mensagens.id
        """, (conversa_id,)).fetchall()

        return [
            dict(mensagem)
            for mensagem in mensagens
        ]


def salvar_mensagem(conversa_id, remetente_id, conteudo):
    """
    Salva a mensagem somente se a conversa estiver ativa
    e o usuário ainda pertencer a ela.
    """

    with conectar() as banco:

        resultado = banco.execute("""
            INSERT INTO mensagens
            (conversa_id, remetente_id, conteudo, criada_em)

            SELECT ?, ?, ?, ?

            WHERE EXISTS (
                SELECT 1
                FROM conversas
                WHERE id = ?
                AND ativa = 1
            )

            AND EXISTS (
                SELECT 1
                FROM usuarios
                WHERE id = ?
                AND conversa_id = ?
                AND status = 'conversando'
            )
        """, (
            conversa_id,
            remetente_id,
            conteudo,
            time.time(),
            conversa_id,
            remetente_id,
            conversa_id
        ))

        return resultado.rowcount > 0


def cancelar_usuario(usuario_id):
    """
    Cancela o usuário e exclui sua conversa, se existir.
    """

    excluir_conversa(usuario_id)


def excluir_conversa(usuario_id):
    """
    Exclui a conversa, suas mensagens e os participantes.
    """

    with conectar() as banco:

        usuario = banco.execute("""
            SELECT conversa_id
            FROM usuarios
            WHERE id = ?
        """, (usuario_id,)).fetchone()

        if usuario is None:
            return

        conversa_id = usuario["conversa_id"]

        if conversa_id:

            # Exclui a conversa e suas mensagens.
            banco.execute("""
                DELETE FROM conversas
                WHERE id = ?
            """, (conversa_id,))

            # Exclui os dois participantes.
            banco.execute("""
                DELETE FROM usuarios
                WHERE conversa_id = ?
            """, (conversa_id,))

        # Garante a exclusão do usuário que solicitou.
        banco.execute("""
            DELETE FROM usuarios
            WHERE id = ?
        """, (usuario_id,))


def registrar_avaliacao(resposta):
    """
    Registra uma avaliação sem armazenar dados do usuário
    ou identificar a conversa.
    """

    opcoes_validas = ["sim", "nao"]

    if resposta not in opcoes_validas:
        return False

    with conectar() as banco:

        banco.execute("""
            INSERT INTO avaliacoes
            (resposta, criada_em)
            VALUES (?, ?)
        """, (
            resposta,
            time.time()
        ))

    return True


def obter_avaliacoes():
    """
    Retorna a quantidade de avaliações positivas e negativas.
    """

    with conectar() as banco:

        resultado = banco.execute("""
            SELECT
                resposta,
                COUNT(*) AS quantidade
            FROM avaliacoes
            GROUP BY resposta
        """).fetchall()

        avaliacoes = {
            "sim": 0,
            "nao": 0
        }

        for item in resultado:
            avaliacoes[item["resposta"]] = item["quantidade"]

        return avaliacoes
