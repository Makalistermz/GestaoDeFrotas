import { Routes, Route } from 'react-router'
import './App.css'
import Login from './pages/login'
import SolicitarAlteracaoSenha from './pages/solicitarAlteracaoSenha'
import AlterarSenha from './pages/alterarSenha'
import RotaProtegida from './components/rotaProtegida'
import Home from './pages/home'
import MenuLateral from './components/menuLateral'
import Usuarios from './pages/usuarios'
import RotaAdmin from './components/rotaAdmin'
import LogAcesso from './pages/logAcesso'
import Veiculos from './pages/veiculos'
import CheckList from './pages/checkList'
import Motorista from './pages/motoristas'
import RotaProtegidaQrCode from './components/rotaProtegidaQrCode'
import PaginaNaoEncontrada from './pages/paginaNaoEncotrada'
import CheckListAdmin from '../src/pages/checkListAdmin'

function App() {
  return(
    <>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path='/solicitar/troca-senha' element={<SolicitarAlteracaoSenha />} />
        <Route path='/trocar-senha' element={<AlterarSenha />} />
        <Route path='/404' element={<PaginaNaoEncontrada />} />

        <Route element={<RotaProtegidaQrCode />}>
          <Route path='/check-list' element={<CheckList />}/>
        </Route>

        <Route element={<RotaProtegida />}>
          <Route element={<MenuLateral />}>
            <Route path='/home' element={<Home />} />
            
              <Route element={<RotaAdmin />}>
                <Route path='/usuarios' element={<Usuarios />} />
                <Route path='/veiculos' element={<Veiculos />} />
                <Route path='/motoristas' element={<Motorista />} />
                <Route path='/checkList' element={<CheckListAdmin />}/>
                <Route path='/acessos' element={<LogAcesso />} />
              </Route>
          </Route>
        </Route>

      </Routes>
    </>
  )
}

export default App
