
import uuid
import time

from armazenamento import conectar


def tentar_parear(usuario_id):

    with conectar() as banco:

        banco.execute("BEGIN IMMEDIATE")

        usuario = banco.execute("""
            SELECT *
            FROM usuarios
            WHERE id = ?
            AND status = 'aguardando'
        """, (usuario_id,)).fetchone()

        if usuario is None:
            return None

        outro_papel = (
            "ouvinte"
            if usuario["papel"] == "estudante"
            else "estudante"
        )

        outro = banco.execute("""
            SELECT *
            FROM usuarios
            WHERE papel = ?
            AND status = 'aguardando'
            AND id != ?
            ORDER BY criado_em
            LIMIT 1
        """, (outro_papel, usuario_id)).fetchone()

        if outro is None:
            return None

        conversa_id = str(uuid.uuid4())

        banco.execute("""
            INSERT INTO conversas (id, ativa, criada_em)
            VALUES (?, 1, ?)
        """, (conversa_id, time.time()))

        banco.execute("""
            UPDATE usuarios
            SET status = 'conversando',
                conversa_id = ?
            WHERE id IN (?, ?)
        """, (conversa_id, usuario_id, outro["id"]))

        return conversa_id
