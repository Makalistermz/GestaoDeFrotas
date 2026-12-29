import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

type ErrorBoundaryProps = {
    children: ReactNode;
};

type ErrorBoundaryState = {
    temErro: boolean;
};

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { temErro: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { temErro: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('Erro capturado pelo ErrorBoundary:', error, info);
    }

    private recarregar = () => {
        window.location.reload();
    };

    render() {
        if (this.state.temErro) {
            return (
                <div
                    role="alert"
                    style={{
                        minHeight: '60vh',
                        padding: '32px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        textAlign: 'center',
                    }}
                >
                    <h2 style={{ margin: 0 }}>Não foi possível carregar esta página.</h2>
                    <p style={{ margin: 0, opacity: 0.75 }}>
                        Verifique sua conexão com a internet e tente novamente.
                    </p>
                    <button
                        type="button"
                        className="btn-cs-primaria-grad"
                        onClick={this.recarregar}
                        style={{ height: 42, padding: '0 20px', borderRadius: 999, border: 0, cursor: 'pointer' }}
                    >
                        Recarregar página
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
