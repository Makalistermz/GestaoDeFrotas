import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router'
import './App.css'
import RotaProtegida from './components/rotaProtegida'
import RotaAdmin from './components/rotaAdmin'
import RotaProtegidaQrCode from './components/rotaProtegidaQrCode'
import MenuLateral from './components/menuLateral'
import ErrorBoundary from './components/errorBoundary'

const Login = lazy(() => import('./pages/login'))
const SolicitarAlteracaoSenha = lazy(() => import('./pages/solicitarAlteracaoSenha'))
const AlterarSenha = lazy(() => import('./pages/alterarSenha'))
const Home = lazy(() => import('./pages/home'))
const Usuarios = lazy(() => import('./pages/usuarios'))
const LogAcesso = lazy(() => import('./pages/logAcesso'))
const Veiculos = lazy(() => import('./pages/veiculos'))
const CheckList = lazy(() => import('./pages/checkList'))
const Motorista = lazy(() => import('./pages/motoristas'))
const PaginaNaoEncontrada = lazy(() => import('./pages/paginaNaoEncotrada'))
const CheckListAdmin = lazy(() => import('./pages/checkListAdmin'))

function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div style={{ padding: 24, textAlign: 'center' }}>Carregando...</div>}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path='/solicitar/troca-senha' element={<SolicitarAlteracaoSenha />} />
          <Route path='/trocar-senha' element={<AlterarSenha />} />
          <Route path='/404' element={<PaginaNaoEncontrada />} />

          <Route element={<RotaProtegidaQrCode />}>
            <Route path='/check-list' element={<CheckList />} />
          </Route>

          <Route element={<RotaProtegida />}>
            <Route element={<MenuLateral />}>
              <Route path='/home' element={<Home />} />

              <Route element={<RotaAdmin />}>
                <Route path='/usuarios' element={<Usuarios />} />
                <Route path='/veiculos' element={<Veiculos />} />
                <Route path='/motoristas' element={<Motorista />} />
                <Route path='/checkList' element={<CheckListAdmin />} />
                <Route path='/acessos' element={<LogAcesso />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default App
