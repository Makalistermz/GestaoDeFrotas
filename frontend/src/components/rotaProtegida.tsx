import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { apiFetch } from "../service/api";
import { AuthContext, type UsuarioLogado } from "../context/authContext";

function RotaProtegida() {
    const [usuario, setUsuario] = useState<UsuarioLogado | null>(null);
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        if (!localStorage.getItem("access_token")) {
            setCarregando(false);
            return;
        }

        apiFetch("/auth/profile")
            .then(async (r) => {
                if (!r.ok) throw new Error();
                setUsuario(await r.json());
            })
            .catch(() => {
                localStorage.removeItem("access_token");
                setUsuario(null);
            })
            .finally(() => setCarregando(false));
    }, []);

    if (carregando) return null;
    if (!usuario) return <Navigate to="/" replace />;

    return (
        <AuthContext.Provider value={usuario}>
            <Outlet />
        </AuthContext.Provider>
    );
}

export default RotaProtegida;