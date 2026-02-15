let siguienteId = 1;

function CrearGasto(descripcion, valor, fecha, etiquetas = []) {
    if (!descripcion || typeof descripcion !== "string") return null;
    if (typeof valor !== "number" || valor <= 0) return null;
    if (!fecha) return null;

    return {
        id: siguienteId++,
        descripcion,
        valor,
        fecha,
        etiquetas
    };
}

export { CrearGasto };
