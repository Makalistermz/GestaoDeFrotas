import Icone from "./icone";
import "./css/modalCadastroVeiculos.css";

type ModalCadastroVeiculosProps = {
    aberto?: boolean;
    aoFechar?: () => void;
};

export default function ModalCadastroVeiculos({
    aberto = true,
    aoFechar = () => undefined,
}:ModalCadastroVeiculosProps) {
    
    if (!aberto) {
        return null;
    }

    return (
        <div className="modal-veiculo display-flex">
            <header className="modal-veiculo-cabecalho display-flex">
                <div>
                    <h1>Cadastro de veículos</h1>
                    <span className="modal-veiculo-descricao">
                        Cadastre novos veículos e mantenha o controle da frota em um só lugar.
                    </span>
                </div>
                <div>
                    <button className="modal-veiculo-icone" onClick={aoFechar}>
                        <Icone nome="fechar" />
                    </button>
                </div>
            </header>
            <main className="modal-veiculo-corpo">
                <form className="modal-veiculo-form display-grid">
                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="nome_veiculo">Nome do veículo</label>
                        <input 
                            type="text" 
                            name="nome_veiculo" 
                            id="nome_veiculo" 
                        />
                    </div>

                    <div className="modal-veiculo-campo modal-veiculo-campo-duplo display-grid">
                        <label htmlFor="placa_veiculo">Placa do veículo</label>
                        <input 
                            type="text" 
                            name="placa_veiculo" 
                            id="placa_veiculo" 
                        />

                        <label htmlFor="km_atual">Quilometragem atual do veículo</label>
                        <input 
                            type="text" 
                            name="km_atual" 
                            id="km_atual" 
                        />
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="manutencao">Motivo da última manutenção</label>
                        <input 
                            type="text" 
                            name="manutencao" 
                            id="manutencao" 
                        />
                    </div>

                    <div className="modal-veiculo-campo modal-veiculo-campo-duplo display-grid">
                        <label htmlFor="ultima_manutencao_km">
                            Quilometragem da última manutenção
                        </label>
                        <input 
                            type="text" 
                            name="ultima_manutencao_km" 
                            id="ultima_manutencao_km" 
                        />

                        <label htmlFor="ultima_manutencao_data">
                            Data da última manutenção
                        </label>
                        <input 
                            type="date" 
                            name="ultima_manutencao_data" 
                            id="ultima_manutencao_data" 
                        />
                    </div>

                    <div className="modal-veiculo-campo modal-veiculo-campo-duplo display-grid">
                        <label htmlFor="proxima_manutencao_km">
                            Quilometragem da próxima manutenção
                        </label>
                        <input 
                            type="text" 
                            name="proxima_manutencao_km" 
                            id="proxima_manutencao_km" 
                        />

                        <label htmlFor="proxima_manutencao_data">
                            Data da próxima manutenção
                        </label>
                        <input 
                            type="date" 
                            name="proxima_manutencao_data" 
                            id="proxima_manutencao_data" 
                        />
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="observacoes">Observações</label>
                        <textarea 
                            name="observacoes" 
                            id="observacoes"
                        />
                    </div>
                </form>
            </main>
            <footer className="modal-veiculo-rodape display-flex">
                <div>
                    <button className="modal-veiculo-criar">Criar veículo</button>
                </div>
            </footer>
        </div>
    );
}