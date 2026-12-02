import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/authContext";

function RotaAdmin() {
    const usuario = useAuth();
    return usuario?.tipo_usuario === "admin" ? <Outlet /> : <Navigate to="/home" replace />;
}

export default RotaAdmin;