export async function comprimirParaWebP(
    file: File,
    maxWidth = 1024,
    qualidade = 0.7
): Promise<File> {
    const bitmap = await createImageBitmap(file);
    const escala = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.round(bitmap.width * escala);
    const height = Math.round(bitmap.height * escala);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não foi possível criar o contexto do canvas');

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao converter para WebP'))),
        'image/webp',
        qualidade
        );
    });

    const novoNome = file.name.replace(/\.[^.]+$/, '') + '.webp';
    return new File([blob], novoNome, { type: 'image/webp' });
}
