import type { ReactNode } from 'react';

// Ícones em traço, no mesmo estilo do login. Para adicionar um, é só incluir aqui.
const icones = {
    inicio: (
        <>
            <path d="M3 11l9-8 9 8" />
            <path d="M5 10v10h5v-6h4v6h5V10" />
        </>
    ),
    caminhao: (
        <>
            <path d="M3 16V7a1 1 0 0 1 1-1h9v10" />
            <path d="M13 9h4l3 3v4h-7" />
            <circle cx="7" cy="17" r="2" />
            <circle cx="17" cy="17" r="2" />
        </>
    ),
    motorista: (
        <>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </>
    ),
    viagem: (
        <>
            <circle cx="6" cy="19" r="3" />
            <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
            <circle cx="18" cy="5" r="3" />
        </>
    ),
    combustivel: (
        <>
            <path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18" />
            <path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5" />
        </>
    ),
    manutencao: (
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    ),
    usuarios: (
        <>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
    ),
    relatorio: <path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3" />,
    ajustes: <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />,
    sino: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />,
    busca: (
        <>
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.3-4.3" />
        </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    fechar: <path d="M18 6L6 18M6 6l12 12" />,
    mais: <path d="M12 5v14M5 12h14" />,
    sair: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
    baixar: <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />,
    alerta: <path d="M21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01" />,
    setaCima: <path d="M12 19V5M5 12l7-7 7 7" />,
    setaBaixo: <path d="M12 5v14M19 12l-7 7-7-7" />,
    chave: (
        <path d="M7.5 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM11 12h9m-3 0v3m3-3v3" />
    ),
    lista: (
        <>
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="M9 14l2 2 4-4" />
        </>
    ),
} satisfies Record<string, ReactNode>;

export type NomeIcone = keyof typeof icones;

type IconeProps = {
    nome: NomeIcone;
    tamanho?: number;
    className?: string;
};

export default function Icone({ nome, tamanho = 18, className }: IconeProps) {
    return (
        <svg
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
            width={tamanho}
            height={tamanho}
            aria-hidden="true"
            className={className}
        >
            {icones[nome]}
        </svg>
    );
}