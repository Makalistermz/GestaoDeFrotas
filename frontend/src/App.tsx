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

function App() {
  return(
    <>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path='/solicitar/troca-senha' element={<SolicitarAlteracaoSenha />} />
        <Route path='/trocar-senha' element={<AlterarSenha />} />

        <Route path='/check-list' element={<CheckList />}/>

        <Route element={<RotaProtegida />}>
          <Route element={<MenuLateral />}>
            <Route path='/home' element={<Home />} />
            
            <Route path='/veiculos' element={<Veiculos />} />

              <Route element={<RotaAdmin />}>
                <Route path='/usuarios' element={<Usuarios />} />
                <Route path='/acessos' element={<LogAcesso />} />
              </Route>
          </Route>
        </Route>

      </Routes>
    </>
  )
}

export default App
