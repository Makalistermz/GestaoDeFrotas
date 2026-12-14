import { useEffect, useRef, type ReactNode } from "react";
import "./css/modalConfirmacao.css";

interface ModalConfirmacaoProps {
    aberto: boolean;
    titulo: string;
    mensagem: ReactNode;
    textoConfirmar?: string;
    textoCancelar?: string;
    perigo?: boolean;      // botão de confirmar em vermelho (exclusões)
    carregando?: boolean;  // trava o modal enquanto a requisição roda
    aoConfirmar: () => void;
    aoCancelar: () => void;
}

export default function ModalConfirmacao({
    aberto,
    titulo,
    mensagem,
    textoConfirmar = "Confirmar",
    textoCancelar = "Cancelar",
    perigo = false,
    carregando = false,
    aoConfirmar,
    aoCancelar,
}: ModalConfirmacaoProps) {
    const botaoCancelar = useRef<HTMLButtonElement>(null);
    const botaoConfirmar = useRef<HTMLButtonElement>(null);

    // Ao abrir: trava a rolagem e foca um botão. Ao fechar: devolve o foco.
    useEffect(() => {
        if (!aberto) return;

        const anterior = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        // Em ações perigosas o foco começa em "Cancelar", para um Enter sem querer não apagar nada
        (perigo ? botaoCancelar : botaoConfirmar).current?.focus();

        return () => {
            document.body.style.overflow = overflow;
            anterior?.focus();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [aberto]);

    // Esc fecha; Tab fica preso entre os dois botões
    useEffect(() => {
        if (!aberto) return;

        const aoTeclar = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !carregando) {
                aoCancelar();
                return;
            }
            if (e.key !== "Tab") return;

            const botoes = [botaoCancelar.current, botaoConfirmar.current].filter(
                (b): b is HTMLButtonElement => !!b && !b.disabled
            );
            if (botoes.length === 0) return;

            const primeiro = botoes[0];
            const ultimo = botoes[botoes.length - 1];

            if (e.shiftKey && document.activeElement === primeiro) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primeiro.focus();
            }
        };

        window.addEventListener("keydown", aoTeclar);
        return () => window.removeEventListener("keydown", aoTeclar);
    }, [aberto, carregando, aoCancelar]);

    if (!aberto) return null;

    return (
        <div
            className="modal-confirmacao-fundo display-grid"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !carregando) aoCancelar();
            }}
        >
            <div
                className="modal-confirmacao cs-fade-in"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="modal-confirmacao-titulo"
                aria-describedby="modal-confirmacao-mensagem"
            >
                <h2 id="modal-confirmacao-titulo">{titulo}</h2>
                <p id="modal-confirmacao-mensagem">{mensagem}</p>

                <div className="modal-confirmacao-acoes display-flex">
                    <button
                        ref={botaoCancelar}
                        type="button"
                        className="modal-confirmacao-cancelar btn-cs-contorno"
                        disabled={carregando}
                        onClick={aoCancelar}
                    >
                        {textoCancelar}
                    </button>
                    <button
                        ref={botaoConfirmar}
                        type="button"
                        className={`modal-confirmacao-confirmar ${perigo ? "btn-cs-destaque" : "btn-cs-primaria-grad"}`}
                        disabled={carregando}
                        onClick={aoConfirmar}
                    >
                        {carregando ? "Aguarde..." : textoConfirmar}
                    </button>
                </div>
            </div>
        </div>
    );
}