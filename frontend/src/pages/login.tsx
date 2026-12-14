import brasao from "../assets/brasao.webp"
import { useState } from 'react';
import { useNavigate } from "react-router";
import '../css/login.css';
import ModalFeedback from "../components/modalFeedback";

const icon = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
};

function Login() {
    const navigate = useNavigate();
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [feedback, setFeedback] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: "",
    });


    async function login(
        event: React.SubmitEvent<HTMLFormElement>
    ) {
        try {
            event.preventDefault();

            const formulario = event.currentTarget;

            const dadosFormulario = new FormData(formulario);

            const resposta = await fetch(`${import.meta.env.VITE_API_URL}/auth/sing-in`, {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    login: dadosFormulario.get("login"),
                    senha: dadosFormulario.get("senha"),
                }),
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                const mensagem =
                    resposta.status === 429
                        ? "Muitas tentativas. Aguarde 1 minuto e tente novamente."
                        : resultado.message || resultado.error || "Não foi possivel realizar o login";

                setFeedback({ aberto: true, tipo: "erro", mensagem });
                return;
            }

            localStorage.setItem("access_token", resultado.access_token);

            formulario.reset();
            navigate("/home");

        } catch (error) {
            setFeedback({
                aberto: true,
                tipo: "erro",
                mensagem: `Não foi possivel fazer login: ${error}`
            })
        }
    }

    return (
        <div className="auth-page display-grid main">
            <aside className="auth-brand display-flex position-relative">
                <svg className="auth-routes position-absolute" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <path id="rota-principal" className="route-line" d="M-20 620 C 120 560, 160 420, 300 440 S 480 300, 640 240" />
                    <path className="route-line" d="M-20 300 C 100 340, 200 220, 320 260 S 520 520, 640 480" />
                    <g>
                        <circle className="pin" cx="300" cy="440" r="5" />
                        <circle className="pulse" cx="300" cy="440" r="8" />
                        <circle className="pin" cx="320" cy="260" r="5" />
                        <circle className="pulse d2" cx="320" cy="260" r="8" />
                        <circle className="pin" cx="505" cy="330" r="5" />
                        <circle className="pulse d3" cx="505" cy="330" r="8" />
                    </g>
                    <circle className="vehicle" r="6">
                        <animateMotion dur="14s" repeatCount="indefinite">
                        <mpath href="#rota-principal" />
                        </animateMotion>
                    </circle>
                </svg>

                <div className="auth-brand-top display-flex position-relative">
                    <div className="auth-logo display-grid">
                        <img src={brasao} alt="Brasão da prefeitura" />
                    </div>
                    <div>
                        <strong className="display-block">Prefeitura Municipal de Santa Maria de Jetibá</strong>
                        <span>Secretaria de Transportes (SECTRAN)</span>
                    </div>
                </div>

                <div className="auth-brand-copy position-relative">
                    <h1 className="cs-titulo">Gestão de Frotas</h1>
                    <p>Controle de veículos, manutenções, abastecimentos e rotas da administração pública em um só lugar.</p>
                </div>
            </aside>

            <main className="auth-panel display-grid">
                <section className="auth-card cs-fade-in" aria-labelledby="auth-titulo">
                    <h2 id="auth-titulo">Acessar o sistema</h2>
                    <p className="auth-sub">Entre com suas credenciais institucionais.</p>

                    <form onSubmit={login}>
                        <div className={`auth-field`}>
                            <label htmlFor="usuario">Usuário</label>
                            <div className="auth-input-wrap position-relative">
                                <span className="auth-icon display-grid position-absolute">
                                    <svg {...icon} width={18} height={18}>
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                                    </svg>
                                </span>
                                <input
                                    id="usuario"
                                    name="login"
                                    type="text"
                                    placeholder="Matrícula ou e-mail"
                                    autoComplete="username"
                                />
                            </div>
                        </div>

                        <div className={`auth-field`}>
                            <label htmlFor="senha" className="display-block">Senha</label>
                            <div className="auth-input-wrap position-relative">
                                <span className="auth-icon display-grid position-absolute">
                                    <svg {...icon} width={18} height={18}>
                                        <rect x="4" y="11" width="16" height="10" rx="2" />
                                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                                    </svg>
                                </span>
                                <input
                                    id="senha"
                                    name="senha"
                                    type={mostrarSenha ? 'text' : 'password'}
                                    placeholder="Digite sua senha"
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    className="auth-toggle display-grid position-absolute"
                                    onClick={() => setMostrarSenha((v) => !v)}
                                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                                >
                                    <svg {...icon} width={20} height={20}>
                                        {mostrarSenha ? (
                                        <>
                                            <path d="M3 3l18 18" />
                                            <path d="M10.6 6.1A10.5 10.5 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.4 7.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4-.8" />
                                            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                                        </>
                                        ) : (
                                        <>
                                            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                                            <circle cx="12" cy="12" r="3" />
                                        </>
                                        )}
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div className="auth-row display-flex">
                            <a href="/solicitar/troca-senha">Esqueci minha senha</a>
                        </div>

                        <button 
                            type="submit" 
                            className={`
                                auth-btn 
                                display-flex 
                                btn-cs-primaria-grad
                            `}
                        >
                            <span className="auth-spinner display-block" aria-hidden="true" />
                            <span>Entrar</span>
                        </button>
                    </form>

                    <div className="auth-notice display-flex" role="note">
                        <svg {...icon} width={16} height={16}>
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8h.01M11 12h1v5h1" />
                        </svg>
                        <span>Acesso restrito a servidores autorizados. Em caso de dúvidas, procure o setor de TI.</span>
                    </div>
                </section>

                <ModalFeedback 
                    aberto={feedback.aberto}
                    tipo={feedback.tipo}
                    mensagem={feedback.mensagem}
                    aoFechar={() => {
                        setFeedback((estadoAtual) => ({
                            ...estadoAtual,
                            aberto: false
                        }));
                    }}
                />

            </main>
        </div>
    );
}

export default Login;