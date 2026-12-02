import { createContext, useContext } from "react";

export type UsuarioLogado = {
    id: number;
    nome: string;
    telefone: string;
    email: string;
    matricula: number;
    tipo_usuario: "user" | "admin";
};

export const AuthContext = createContext<UsuarioLogado | null>(null);
export const useAuth = () => useContext(AuthContext);