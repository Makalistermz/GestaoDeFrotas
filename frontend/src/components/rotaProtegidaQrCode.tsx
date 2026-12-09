import { Navigate, Outlet, useSearchParams } from 'react-router'

// Rota protegida para acesso via QR Code.
// Só libera a página se a URL tiver o parâmetro "placa" (ex: /check-list?placa=ABC1234)
export default function RotaProtegidaQrCode() {
    // Hook do React Router que lê os parâmetros da URL (query string)
    const [params] = useSearchParams()

    // Pega o valor do parâmetro "placa" (retorna null se não existir)
    const placa = params.get('placa')

    // Se não tiver placa (ou se estiver vazia), bloqueia o acesso
    if (!placa) {
        // Redireciona para a tela de login sem recarregar a página.
        // O "replace" substitui a entrada atual no histórico, então o botão
        // "voltar" do navegador não leva de volta para a rota bloqueada.
        return <Navigate to="/404" replace />
    }

    // Se houver placa, renderiza as rotas filhas (no caso, /check-list).
    // Sem o <Outlet />, nada seria exibido na tela.
    return <Outlet />
}