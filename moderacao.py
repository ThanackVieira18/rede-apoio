
import re
import unicodedata


OFENSAS = [
    "idiota",
    "imbecil",
    "burro",
    "retardado",
    "desgraçado",
    "otario",
    "babaca",
    "inutil",
    "jumento",
    "incapaz",
    "filho da puta",
    "deficiente",
    "incompetente",
    "ridiculo",
    "nojento",
    "lixo",
    "fracassado",
    "covarde",
    "vagabundo",
    "estupido",
    "maldito",
    "escroto",
    "palhaco",
    "safado",
    "verme",
    "bosta"
]

PALAVRAS_DE_RISCO = [
    "quero me matar",
    "vou me matar",
    "suicidio",
    "tirar minha vida",
    "nao quero viver",
    "quero morrer",
    "vou acabar com tudo",
    "quero me machucar",
    "quero me cortar",
    "nao aguento mais viver"
]


def normalizar(texto):
    texto = texto.lower()

    texto = unicodedata.normalize("NFD", texto)

    texto = "".join(
        caractere
        for caractere in texto
        if unicodedata.category(caractere) != "Mn"
    )

    return texto


def contem_termo(texto, termos):
    for termo in termos:
        padrao = r"(?<!\w)" + re.escape(termo) + r"(?!\w)"

        if re.search(padrao, texto):
            return True

    return False


def verificar_mensagem(mensagem):
    texto = normalizar(mensagem)

    risco = contem_termo(texto, PALAVRAS_DE_RISCO)
    abuso = contem_termo(texto, OFENSAS)

    return {
        "bloqueada": abuso,
        "risco": risco,
        "alerta": (
            "Percebemos que sua mensagem pode indicar "
            "uma situação difícil. Você não precisa enfrentar "
            "isso sozinho(a). Procure alguém de confiança, "
            "um profissional ou o CVV pelo telefone 188, "
            "gratuitamente, 24 horas por dia. "
            "Também existe atendimento pelo chat em cvv.org.br. "
            "Se houver perigo imediato, procure um serviço "
            "de emergência."
        ) if risco else None
    }
