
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

    const alerta = document.getElementById("alerta-risco");

    const textoAlerta = document.getElementById("texto-alerta");

    const usuarioId = document.body.dataset.userId;

    let ultimaMensagem = 0;


    /* Exibe orientação de segurança */

    function mostrarAlerta(texto) {

        if (!texto) return;

        textoAlerta.textContent = texto;

        alerta.hidden = false;

        alerta.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    }


    /* Adiciona uma mensagem na tela */

    function adicionarMensagem(mensagem) {

        if (mensagem.id <= ultimaMensagem) {
            return;
        }

        const elemento = document.createElement("div");

        const minhaMensagem =
            mensagem.remetente_id === usuarioId;

        elemento.className = minhaMensagem
            ? "mensagem minha"
            : "mensagem outra";

        const conteudo = document.createElement("div");

        conteudo.textContent = mensagem.conteudo;

        const horario = document.createElement("small");

        horario.textContent = new Date(
            mensagem.criada_em * 1000
        ).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit"
        });

        elemento.appendChild(conteudo);

        elemento.appendChild(horario);

        mensagens.appendChild(elemento);

        ultimaMensagem = mensagem.id;

        mensagens.scrollTop = mensagens.scrollHeight;

    }


    /* Busca mensagens novas */

    async function carregarMensagens() {

        try {

            const respostaStatus = await fetch("/api/status");

            const dadosStatus = await respostaStatus.json();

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


    /* Envia uma mensagem */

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

            if (dados.risco) {
                mostrarAlerta(dados.alerta);
            }

            if (!resposta.ok) {

                alert(dados.erro || "Não foi possível enviar a mensagem.");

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


    /* Encerra e apaga a conversa */

    botaoEncerrar.addEventListener("click", async function() {

        const confirmar = confirm(
            "Deseja encerrar o atendimento? O histórico será apagado."
        );

        if (!confirmar) return;

        botaoEncerrar.disabled = true;

        try {

            const resposta = await fetch("/encerrar", {
                method: "POST"
            });

            if (!resposta.ok) {
                throw new Error("Falha ao encerrar.");
            }

            window.location.href = "/";

        } catch (erro) {

            alert("Não foi possível encerrar. Tente novamente.");

            botaoEncerrar.disabled = false;

        }

    });


    carregarMensagens();

    setInterval(carregarMensagens, 2000);

}
