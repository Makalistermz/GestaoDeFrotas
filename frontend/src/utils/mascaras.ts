export const soDigitos = (valor: string) => valor.replace(/\D/g, "");

// 12345678901 -> 123.456.789-01 (formata o que já foi digitado, mesmo incompleto)
export const mascaraCpf = (valor: string) =>
    soDigitos(valor)
        .slice(0, 11)
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

// Campo que só aceita números
export const mascaraNumeros = (maximo: number) => (valor: string) => soDigitos(valor).slice(0, maximo);