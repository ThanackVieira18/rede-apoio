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


    /* ---------- Elementos dos popups ---------- */

    const modalModeracao = document.getElementById("modal-moderacao");
    const modalRisco = document.getElementById("modal-risco");
    const fecharModeracao = document.getElementById("fechar-moderacao");
    const fecharRisco = document.getElementById("fechar-risco");
    const fundoModalModeracao = document.getElementById("fundo-modal-moderacao");
    const fundoModalRisco = document.getElementById("fundo-modal-risco");
    const textoRisco = document.getElementById("texto-risco");


    /* ---------- Elementos da avaliação ---------- */

    const modalAvaliacao = document.getElementById("modal-avaliacao");
    const botaoVoltarAvaliacao = document.getElementById("voltar-avaliacao");
    const botoesAvaliacao = document.querySelectorAll("[data-avaliacao]");
    const mensagemAvaliacao = document.getElementById("mensagem-avaliacao");


    /* ---------- Novos elementos ---------- */

    const modalAgradecimento = document.getElementById("modal-agradecimento");
    const modalDialogo = document.getElementById("modal-dialogo");
    const dialogoTitulo = document.getElementById("dialogo-titulo");
    const dialogoTexto = document.getElementById("dialogo-texto");
    const dialogoConfirmar = document.getElementById("dialogo-confirmar");
    const dialogoCancelar = document.getElementById("dialogo-cancelar");
    const contador = document.getElementById("contador-caracteres");
    const estadoConexao = document.getElementById("estado-conexao");


    /* =================================
       DIÁLOGO PRÓPRIO (no lugar de alert e confirm)
    ================================= */

    let acaoConfirmar = null;
    let acaoCancelar = null;

    function abrirDialogo(opcoes) {

        dialogoTitulo.textContent = opcoes.titulo;
        dialogoTexto.textContent = opcoes.texto;

        dialogoConfirmar.textContent = opcoes.confirmar || "Entendi";
        dialogoCancelar.textContent = opcoes.cancelar || "";
        dialogoCancelar.hidden = !opcoes.cancelar;

        acaoConfirmar = opcoes.aoConfirmar || null;
        acaoCancelar = opcoes.aoCancelar || null;

        modalDialogo.hidden = false;

        dialogoConfirmar.focus();

    }

    function fecharDialogo(confirmado) {

        const acao = confirmado ? acaoConfirmar : acaoCancelar;

        modalDialogo.hidden = true;

        acaoConfirmar = null;
        acaoCancelar = null;

        if (acao) acao();

    }

    dialogoConfirmar.addEventListener("click", function() {
        fecharDialogo(true);
    });

    dialogoCancelar.addEventListener("click", function() {
        fecharDialogo(false);
    });


    /* =================================
       POPUP DE MODERAÇÃO
    ================================= */

    function mostrarPopupModeracao() {
        modalModeracao.hidden = false;
    }


    /* =================================
       POPUP DE RISCO (CVV 188)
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
       FECHAR OS POPUPS
    ================================= */

    function fecharPopupModeracao() {
        modalModeracao.hidden = true;
    }

    function fecharPopupRisco() {
        modalRisco.hidden = true;
    }

    fecharModeracao.addEventListener("click", fecharPopupModeracao);
    fundoModalModeracao.addEventListener("click", fecharPopupModeracao);
    fecharRisco.addEventListener("click", fecharPopupRisco);
    fundoModalRisco.addEventListener("click", fecharPopupRisco);


    /* =================================
       BOTÃO "AJUDA AGORA" DO MENU LATERAL
    ================================= */

    document.querySelectorAll("[data-abrir-risco]").forEach(function(item) {

        item.addEventListener("click", function(evento) {

            evento.preventDefault();

            textoRisco.textContent =
                "Se você está passando por um momento difícil, " +
                "o CVV atende de graça, 24 horas por dia.";

            modalRisco.hidden = false;

        });

    });


    /* =================================
       AVALIAÇÃO
    ================================= */

    function mostrarAvaliacao() {
        modalAvaliacao.hidden = false;
    }

    // Volta para a conversa.
    botaoVoltarAvaliacao.addEventListener("click", function() {

        modalAvaliacao.hidden = true;

        encerrando = false;

        botaoEncerrar.disabled = false;

    });

    // Envia a avaliação.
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

            mensagemAvaliacao.textContent = "Registrando sua avaliação...";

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

                // Mostra a tela de agradecimento.
                modalAvaliacao.hidden = true;
                modalAgradecimento.hidden = false;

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

        elemento.classList.add("mensagem");

        // Identifica o papel de quem enviou a mensagem.
        const papelRemetente = String(
            mensagem.papel || ""
        ).trim().toLowerCase();

        // Define o alinhamento de acordo com o participante.
        if (papelRemetente === "ouvinte") {

            elemento.classList.add("outra", "ouvinte");
            elemento.style.alignSelf = "flex-start";

        } else if (papelRemetente === "estudante") {

            elemento.classList.add("minha", "estudante");
            elemento.style.alignSelf = "flex-end";

        } else {

            elemento.classList.add("outra");
            elemento.style.alignSelf = "flex-start";

            console.warn("Papel da mensagem não reconhecido:", mensagem);

        }


        // Identificação do participante.
        const identificacao = document.createElement("span");

        identificacao.className = "identificacao-mensagem";

        if (papelRemetente === "estudante") {
            identificacao.textContent = "Estudante";
        } else if (papelRemetente === "ouvinte") {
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

                // Para de atualizar o chat e avisa a pessoa.
                encerrando = true;

                abrirDialogo({
                    titulo: "Atendimento encerrado",
                    texto: "Este atendimento foi encerrado e a conversa foi apagada.",
                    confirmar: "Voltar ao início",
                    aoConfirmar: function() {
                        window.location.href = "/";
                    }
                });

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

                    abrirDialogo({
                        titulo: "Mensagem não enviada",
                        texto: dados.erro || "Não foi possível enviar a mensagem."
                    });

                }

                return;

            }

            campo.value = "";
            campo.dispatchEvent(new Event("input"));

            await carregarMensagens();

        } catch (erro) {

            abrirDialogo({
                titulo: "Sem conexão",
                texto: "Não foi possível enviar. Verifique sua conexão e tente de novo."
            });

        } finally {

            botao.disabled = false;

            campo.focus();

        }

    });


    /* =================================
       ENCERRA E ABRE A AVALIAÇÃO
    ================================= */

    botaoEncerrar.addEventListener("click", function() {

        abrirDialogo({
            titulo: "Encerrar o atendimento?",
            texto: "Antes de sair, gostaríamos de saber como foi sua experiência.",
            confirmar: "Encerrar",
            cancelar: "Continuar conversando",
            aoConfirmar: function() {

                encerrando = true;

                botaoEncerrar.disabled = true;

                mostrarAvaliacao();

            }
        });

    });


    /* =================================
       CONTADOR DE CARACTERES E STATUS
    ================================= */

    function atualizarContador() {

        const tamanho = campo.value.length;

        contador.textContent = tamanho + " / " + campo.maxLength;

        contador.classList.toggle(
            "perto-do-limite",
            tamanho >= campo.maxLength * 0.9
        );

    }

    campo.addEventListener("input", atualizarContador);

    atualizarContador();

    estadoConexao.textContent =
        document.body.dataset.role === "ouvinte"
            ? "Estudante conectado"
            : "Ouvinte conectado";


    carregarMensagens();

    setInterval(carregarMensagens, 2000);

}
