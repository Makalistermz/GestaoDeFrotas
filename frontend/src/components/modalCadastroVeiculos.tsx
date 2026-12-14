import Icone from "./icone";
import "./css/modalCadastroVeiculos.css";
import { apiFetch } from "../service/api";
import { useState } from "react";
import type { SubmitEvent } from "react";
import ModalFeedback from "./modalFeedback";

type ModalCadastroVeiculosProps = {
    aberto?: boolean;
    aoFechar?: () => void;
};

export default function ModalCadastroVeiculos({
    aberto = true,
    aoFechar = () => undefined,
}:ModalCadastroVeiculosProps) {
    const [feedback, setFeedBack] = useState({
        aberto: false,
        tipo: "erro" as "erro" | "sucesso",
        mensagem: ""
    });

    async function criarVeiculo(evento: SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        const formulario = evento.currentTarget;

        const dadosFormulario = new FormData(formulario);

        try {
            const resposta = await apiFetch("/veiculos", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nome_veiculo: dadosFormulario.get("nome_veiculo"),
                    placa_veiculo: dadosFormulario.get("placa_veiculo"),
                    km_atual: dadosFormulario.get("km_atual"),
                    manutencao: dadosFormulario.get("manutencao"),
                    ultima_manutencao_km: dadosFormulario.get("ultima_manutencao_km"),
                    ultima_manutencao_data: dadosFormulario.get("ultima_manutencao_data"),
                    proxima_manutencao_km: dadosFormulario.get("proxima_manutencao_km"),
                    proxima_manutencao_data: dadosFormulario.get("proxima_manutencao_data"),
                    observacoes: dadosFormulario.get("observacoes"),
                }),
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    resultado.message ||
                    resultado.error ||
                    "Não foi possivel cadastrar veículo!"
                );
            }

            setFeedBack({
                aberto: true,
                tipo: "sucesso",
                mensagem: "Cadastro realizado com sucesso",
            });
        } catch (error) {
            setFeedBack({
                aberto: true,
                tipo: "erro",
                mensagem: `${error}`,
            });
        } finally {
            formulario.reset();
        }
    }

    if (!aberto) {
        return null;
    }

    return (
        <div className="modal-veiculo display-flex cs-fade-in">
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
                <form className="modal-veiculo-form display-grid" onSubmit={criarVeiculo}>
                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="nome_veiculo">Nome do veículo</label>
                        <input 
                            type="text" 
                            name="nome_veiculo" 
                            id="nome_veiculo" 
                            placeholder="Ex: Fiat Strada"
                            required
                        />
                    </div>

                    <div className="modal-veiculo-campo modal-veiculo-campo-duplo display-grid">
                        <label htmlFor="placa_veiculo">Placa do veículo</label>
                        <input 
                            type="text" 
                            name="placa_veiculo" 
                            id="placa_veiculo" 
                            placeholder="Ex: TDF-G5J7"
                            required
                        />

                        <label htmlFor="km_atual">Quilometragem atual do veículo</label>
                        <input 
                            type="number"
                            name="km_atual"
                            id="km_atual"
                            placeholder="Ex: 30000"
                            min="0"
                            step="1"
                            required
                        />
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="manutencao">Motivo da última manutenção</label>
                        <input 
                            type="text" 
                            name="manutencao" 
                            id="manutencao" 
                            placeholder="Adicione o motivo da ultima manutenção"
                            required
                            maxLength={150}
                        />
                    </div>

                    <div className="modal-veiculo-campo modal-veiculo-campo-duplo display-grid">
                        <label htmlFor="ultima_manutencao_km">
                            Quilometragem da última manutenção
                        </label>
                        <input 
                            type="number"
                            name="ultima_manutencao_km"
                            id="ultima_manutencao_km"
                            placeholder="Ex: 30000"
                            min="0"
                            step="1"
                            required
                        />

                        <label htmlFor="ultima_manutencao_data">
                            Data da última manutenção
                        </label>
                        <input 
                            type="date" 
                            name="ultima_manutencao_data" 
                            id="ultima_manutencao_data" 
                            required
                        />
                    </div>

                    <div className="modal-veiculo-campo modal-veiculo-campo-duplo display-grid">
                        <label htmlFor="proxima_manutencao_km">
                            Quilometragem da próxima manutenção
                        </label>
                        <input 
                            type="number"
                            name="proxima_manutencao_km"
                            id="proxima_manutencao_km"
                            placeholder="Ex: 30000"
                            min="0"
                            step="1"
                            required
                        />

                        <label htmlFor="proxima_manutencao_data">
                            Data da próxima manutenção
                        </label>
                        <input 
                            type="date" 
                            name="proxima_manutencao_data" 
                            id="proxima_manutencao_data" 
                            required
                        />
                    </div>

                    <div className="modal-veiculo-campo display-grid">
                        <label htmlFor="observacoes">Observações</label>
                        <textarea 
                            name="observacoes" 
                            id="observacoes"
                            maxLength={500}
                        />
                    </div>

                    <div className="modal-veiculo-rodape display-flex">
                        <div>
                            <button className="modal-veiculo-criar btn-cs-primaria-grad" type="submit">Criar veículo</button>
                        </div>
                    </div>
                </form>
            </main>

            <ModalFeedback
                aberto={feedback.aberto}
                tipo={feedback.tipo}
                mensagem={feedback.mensagem}
                aoFechar={() => {
                    setFeedBack((estadoAtual) => ({
                        ...estadoAtual,
                        aberto: false,
                    }));
                }}
            />
        </div>
    );
}