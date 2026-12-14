import { useLocation, useNavigate } from "react-router";
import "../css/paginaNaoEncontrada.css";

export default function PaginaNaoEncontrada() {
    const navegar = useNavigate();
    const { pathname } = useLocation();

    return (
        <div className="erro404 main">
            <header className="erro404-topo">
                <span>SECTRAN</span>
                <span>Gestão de Frotas</span>
            </header>

            <main className="erro404-conteudo cs-fade-in">
                <p className="erro404-etiqueta">Erro 404</p>
                <h1>Página não encontrada</h1>
                <p className="erro404-texto">
                    O endereço informado não existe ou foi movido. Verifique o link ou retorne à página anterior.
                </p>

                <code className="erro404-caminho">{pathname}</code>

                <div className="erro404-acoes display-flex">
                    <button type="button" className="erro404-inicio btn-cs-primaria-grad" onClick={() => navegar("/")}>
                        Ir para o início
                    </button>
                    <button type="button" className="erro404-voltar btn-cs-contorno" onClick={() => navegar(-1)}>
                        Voltar
                    </button>
                </div>
            </main>

            <footer className="erro404-rodape">
                Prefeitura de Santa Maria de Jetibá · Secretaria de Transportes
            </footer>
        </div>
    );
}