
const pagina = document.body.dataset.page;


/* =================================
   ESPERA E PAREAMENTO
================================= */

if (pagina === "espera") {

    const statusEspera = document.getElementById("status-espera");

    async function verificarPareamento() {

        try {

            const resposta = await fetch("/api/status");
            const dados = await resposta.json();

            if (dados.status === "conversando") {
                window.location.href = "/chat";
                return;
            }

            if (dados.status === "encerrado") {
                window.location.href = "/";
                return;
            }

            statusEspera.textContent =
                "Aguardando alguém disponível para conversar...";

        } catch (erro) {

            statusEspera.textContent =
                "Problema de conexão. Tentando novamente...";

        }

    }

    verificarPareamento();

    setInterval(verificarPareamento, 2000);

}


/* =================================
   FUNCIONAMENTO DO CHAT
================================= */

if (pagina === "chat") {

    const mensagens = document.getElementById("mensagens");
    const formulario = document.getElementById("form-mensagem");
    const campo = document.getElementById("campo-mensagem");
    const botaoEncerrar = document.getElementById("botao-encerrar");

    const usuarioId = document.body.dataset.userId;

    let ultimaMensagem = 0;
    let encerrando = false;


    /* =================================
       ELEMENTOS DOS POPUPS
    ================================= */

    const modalModeracao =
        document.getElementById("modal-moderacao");

    const modalRisco =
        document.getElementById("modal-risco");

    const fecharModeracao =
        document.getElementById("fechar-moderacao");

    const fecharRisco =
        document.getElementById("fechar-risco");

    const fundoModalModeracao =
        document.getElementById("fundo-modal-moderacao");

    const fundoModalRisco =
        document.getElementById("fundo-modal-risco");

    const textoRisco =
        document.getElementById("texto-risco");


    /* =================================
       ELEMENTOS DA AVALIAÇÃO
    ================================= */

    const modalAvaliacao =
        document.getElementById("modal-avaliacao");

    const botaoVoltarAvaliacao =
        document.getElementById("voltar-avaliacao");

    const botoesAvaliacao =
        document.querySelectorAll("[data-avaliacao]");

    const mensagemAvaliacao =
        document.getElementById("mensagem-avaliacao");


    /* =================================
       MOSTRA POPUP DE MODERAÇÃO
    ================================= */

    function mostrarPopupModeracao() {

        modalModeracao.hidden = false;

    }


    /* =================================
       MOSTRA POPUP DE RISCO
    ================================= */

    function mostrarPopupRisco(mensagemBloqueada) {

        if (mensagemBloqueada) {

            textoRisco.textContent =
                "Sua mensagem foi identificada pela moderação automática " +
                "e não foi enviada. Percebemos também que ela pode indicar " +
                "uma situação difícil. Você não precisa enfrentar isso sozinho(a).";

        } else {

            textoRisco.textContent =
                "Percebemos que sua mensagem pode indicar uma situação " +
                "difícil. Você não precisa enfrentar isso sozinho(a).";

        }

        modalRisco.hidden = false;

    }


    /* =================================
       FECHA OS POPUPS
    ================================= */

    function fecharPopupModeracao() {
        modalModeracao.hidden = true;
    }

    function fecharPopupRisco() {
        modalRisco.hidden = true;
    }

    fecharModeracao.addEventListener(
        "click",
        fecharPopupModeracao
    );

    fundoModalModeracao.addEventListener(
        "click",
        fecharPopupModeracao
    );

    fecharRisco.addEventListener(
        "click",
        fecharPopupRisco
    );

    fundoModalRisco.addEventListener(
        "click",
        fecharPopupRisco
    );


    /* =================================
       ABRE A AVALIAÇÃO
    ================================= */

    function mostrarAvaliacao() {

        modalAvaliacao.hidden = false;

    }


    /* =================================
       VOLTA PARA A CONVERSA
    ================================= */

    botaoVoltarAvaliacao.addEventListener("click", function() {

        modalAvaliacao.hidden = true;

        encerrando = false;

        botaoEncerrar.disabled = false;

    });


    /* =================================
       ENVIA A AVALIAÇÃO
    ================================= */

    botoesAvaliacao.forEach(function(botao) {

        botao.addEventListener("click", async function() {

            const respostaAvaliacao = botao.dataset.avaliacao;

            if (!["sim", "nao"].includes(respostaAvaliacao)) {
                return;
            }

            botoesAvaliacao.forEach(function(item) {
                item.disabled = true;
            });

            botaoVoltarAvaliacao.disabled = true;

            mensagemAvaliacao.textContent =
                "Registrando sua avaliação...";

            try {

                const resposta = await fetch("/api/avaliacao", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        resposta: respostaAvaliacao
                    })

                });

                const dados = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(
                        dados.erro || "Não foi possível registrar sua avaliação."
                    );
                }

                mensagemAvaliacao.textContent =
                    "Obrigado por compartilhar sua opinião!";

                setTimeout(function() {
                    window.location.href = "/";
                }, 1200);

            } catch (erro) {

                mensagemAvaliacao.textContent =
                    erro.message || "Erro ao enviar sua avaliação.";

                botoesAvaliacao.forEach(function(item) {
                    item.disabled = false;
                });

                botaoVoltarAvaliacao.disabled = false;

            }

        });

    });


    /* =================================
       ADICIONA UMA MENSAGEM NA TELA
    ================================= */

    function adicionarMensagem(mensagem) {

        if (mensagem.id <= ultimaMensagem) {
            return;
        }

        const elemento = document.createElement("div");

        // Identifica se a mensagem foi enviada por você.
        const minhaMensagem =
            mensagem.remetente_id === usuarioId;

        elemento.className = minhaMensagem
            ? "mensagem minha"
            : "mensagem outra";

        // Identificação do participante.
        const identificacao = document.createElement("span");

        identificacao.className = "identificacao-mensagem";

        if (mensagem.papel === "estudante") {

            identificacao.textContent = "Estudante";

        } else if (mensagem.papel === "ouvinte") {

            identificacao.textContent = "Ouvinte";

        } else {

            identificacao.textContent = "Participante";

        }

        // Texto da mensagem.
        const conteudo = document.createElement("div");

        conteudo.className = "conteudo-mensagem";
        conteudo.textContent = mensagem.conteudo;

        // Horário da mensagem.
        const horario = document.createElement("small");

        horario.className = "horario-mensagem";

        horario.textContent = new Date(
            mensagem.criada_em * 1000
        ).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit"
        });

        elemento.appendChild(identificacao);
        elemento.appendChild(conteudo);
        elemento.appendChild(horario);

        mensagens.appendChild(elemento);

        ultimaMensagem = mensagem.id;

        mensagens.scrollTop = mensagens.scrollHeight;

    }


    /* =================================
       BUSCA MENSAGENS NOVAS
    ================================= */

    async function carregarMensagens() {

        // Não atualiza o chat enquanto a avaliação está aberta.
        if (encerrando) return;

        try {

            const respostaStatus = await fetch("/api/status");

            const dadosStatus = await respostaStatus.json();

            if (encerrando) return;

            if (dadosStatus.status === "encerrado") {

                alert("Este atendimento foi encerrado.");

                window.location.href = "/";

                return;

            }

            const resposta = await fetch("/api/mensagens");

            if (!resposta.ok) return;

            const dados = await resposta.json();

            dados.mensagens.forEach(adicionarMensagem);

        } catch (erro) {

            console.error("Erro ao carregar mensagens:", erro);

        }

    }


    /* =================================
       ENVIA UMA MENSAGEM
    ================================= */

    formulario.addEventListener("submit", async function(evento) {

        evento.preventDefault();

        const texto = campo.value.trim();

        if (!texto) return;

        const botao = formulario.querySelector("button");

        botao.disabled = true;

        try {

            const resposta = await fetch("/api/mensagens", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    mensagem: texto
                })

            });

            const dados = await resposta.json();

            const mensagemBloqueada =
                !resposta.ok &&
                typeof dados.erro === "string" &&
                dados.erro.startsWith("Mensagem bloqueada:");

            // Termos de risco: mostra o popup do CVV.
            if (dados.risco) {

                mostrarPopupRisco(mensagemBloqueada);

            }

            // Ofensa sem termo de risco: mostra só a moderação.
            else if (mensagemBloqueada) {

                mostrarPopupModeracao();

            }

            if (!resposta.ok) {

                if (!mensagemBloqueada) {

                    alert(
                        dados.erro ||
                        "Não foi possível enviar a mensagem."
                    );

                }

                return;

            }

            campo.value = "";

            await carregarMensagens();

        } catch (erro) {

            alert("Não foi possível enviar. Verifique sua conexão.");

        } finally {

            botao.disabled = false;

            campo.focus();

        }

    });


    /* =================================
       ENCERRA E ABRE A AVALIAÇÃO
    ================================= */

    botaoEncerrar.addEventListener("click", function() {

        const confirmar = confirm(
            "Deseja encerrar o atendimento? " +
            "Antes, gostaríamos de saber como foi sua experiência."
        );

        if (!confirmar) return;

        encerrando = true;

        botaoEncerrar.disabled = true;

        mostrarAvaliacao();

    });


    carregarMensagens();

    setInterval(carregarMensagens, 2000);

}
