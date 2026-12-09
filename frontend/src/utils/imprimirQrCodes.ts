import * as QRCode from "qrcode";

export interface EtiquetaQrCode {
    conteudo: string; // o que o QR Code guarda
    legenda: string;  // texto impresso embaixo (a placa)
}

const escaparHtml = (t: string) =>
    t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const ESTILO = `
    @page { 
        size: A4; margin: 10mm; 
    }

    * { 
        box-sizing: border-box; 
    }

    body { 
        margin: 0; 
        font-family: Arial, 
        sans-serif; 
    }

    .grade { 
        display: grid; 
        grid-template-columns: 
        repeat(3, 1fr); 
        gap: 8mm; 
    }

    figure { 
        margin: 0; 
        padding: 4mm; 
        text-align: center; 
        border: 1px dashed #999; 
        break-inside: avoid; 
    }

    img { 
        width: 100%; 
        max-width: 50mm; 
        height: auto; 
        display: block; 
        margin: 0 auto; 
    }

    figcaption { 
        margin-top: 3mm; 
        font-size: 18pt; 
        font-weight: 700; 
        letter-spacing: 2px; 
    }
`;

export async function imprimirQrCodes(etiquetas: EtiquetaQrCode[]): Promise<void> {
    // Precisa ser a primeira coisa, ainda dentro do clique, senão o navegador bloqueia o pop-up
    const janela = window.open("", "_blank");
    if (!janela) throw new Error("Permita pop-ups para imprimir os QR Codes.");

    try {
        const figuras = await Promise.all(
            etiquetas.map(async ({ conteudo, legenda }) => {
                const img = 
                 await QRCode.toDataURL(
                    `${import.meta.env.VITE_FRONTEND_URL}/check-list?placa=${conteudo.toLocaleLowerCase()}`, 
                    { width: 300, margin: 1 }
                 );
                const texto = escaparHtml(legenda);
                return `
                <figure>
                    <img src="${img}" alt="QR Code ${texto}" />
                    <figcaption>${texto}</figcaption>
                </figure>`;
            })
        );

        janela.document.write(`
            <!doctype html>
            <html lang="pt-BR">
                <head>
                    <meta charset="utf-8" />
                    <title>QR Codes dos veículos</title>
                    <style>${ESTILO}</style>
                </head>
                <body>
                    <div class="grade">${figuras.join("")}</div>
                </body>
            </html>
        `);
        janela.document.close();
        janela.focus();
        setTimeout(() => janela.print(), 300);
    } catch {
        janela.close();
        throw new Error("Não foi possível gerar os QR Codes.");
    }
}