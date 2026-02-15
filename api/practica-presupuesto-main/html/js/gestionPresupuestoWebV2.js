
import {
    CrearGasto
} from "./gestionPresupuesto.js"; 
let gastos = []; 
let usuarioActual = ""; 

// Cargar gastos de un usuario
async function cargarGastosAPI(usuario) {
    try {
        const resp = await fetch(`http://localhost:3000/${usuario}`);
        if (!resp.ok) throw new Error("Error cargando gastos");
        const datos = await resp.json();
        gastos = datos;
        pintarListado();
        actualizarTotal();
    } catch (err) {
        alert(err.message);
    }
}

// Añadir gasto a un usuario
async function agregarGastoAPI(usuario, gasto) {
    try {
        const resp = await fetch(`http://localhost:3000/${usuario}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(gasto)
        });
        if (!resp.ok) throw new Error("Error añadiendo gasto");
        await cargarGastosAPI(usuario); 
    } catch (err) {
        alert(err.message);
    }
}

// Editar gasto existente
async function editarGastoAPI(usuario, gasto) {
    try {
        const resp = await fetch(`http://localhost:3000/${usuario}/${gasto.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(gasto)
        });
        if (!resp.ok) throw new Error("Error actualizando gasto");
        await cargarGastosAPI(usuario);
    } catch (err) {
        alert(err.message);
    }
}

// Borrar gasto
async function borrarGastoAPI(usuario, id) {
    try {
        const resp = await fetch(`http://localhost:3000/${usuario}/${id}`, {
            method: "DELETE"
        });
        if (!resp.ok) throw new Error("Error borrando gasto");
        await cargarGastosAPI(usuario);
    } catch (err) {
        alert(err.message);
    }
}

// Actualizar total de gastos
function actualizarTotal() {
    const totalDiv = document.getElementById("total");
    const total = gastos.reduce((sum, g) => sum + g.valor, 0);
    totalDiv.textContent = `Total de gastos: ${total.toFixed(2)} €`;
}

// Formulario de selección de usuario
const formUsuario = document.createElement("form");
formUsuario.id = "usuario-form";
formUsuario.innerHTML = `
    <input type="text" name="usuario" placeholder="Nombre de usuario" required>
    <button type="submit">Cargar gastos</button>
`;
document.getElementById("formulario-container").appendChild(formUsuario);

formUsuario.addEventListener("submit", async (e) => {
    e.preventDefault();
    usuarioActual = formUsuario.usuario.value.trim();
    if (!usuarioActual) return;
    await cargarGastosAPI(usuarioActual);
});

// Formulario para añadir gasto
function crearFormularioGasto() {
    const contenedor = document.getElementById("formulario-container");

    const form = document.createElement("form");
    form.innerHTML = `
        <input type="text" name="descripcion" placeholder="Descripción" required><br>
        <input type="number" step="0.01" name="valor" placeholder="Valor" required><br>
        <input type="date" name="fecha"><br>
        <input type="text" name="etiquetas" placeholder="etiquetas separadas por ,"><br>
        <button type="submit">Añadir gasto</button>
    `;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!usuarioActual) {
            alert("Primero selecciona un usuario");
            return;
        }

        const fd = new FormData(form);
        const descripcion = fd.get("descripcion");
        const valor = parseFloat(fd.get("valor"));
        const fecha = fd.get("fecha");
        const etiquetas = fd.get("etiquetas")
            .split(",")
            .map(e => e.trim())
            .filter(e => e.length > 0);

        const gasto = new CrearGasto(descripcion, valor, fecha, etiquetas);

        await agregarGastoAPI(usuarioActual, gasto);
        form.reset();
    });

    contenedor.appendChild(form);
}
crearFormularioGasto();

// Definición del componente 
class MiGasto extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: "open" });
        const template = document.getElementById("template-gasto");
        this.shadowRoot.appendChild(template.content.cloneNode(true));
    }

    set data(gasto) {
        this.gasto = gasto;
        this.render();
    }

    render() {
        const root = this.shadowRoot;
        root.querySelector(".desc").textContent = this.gasto.descripcion;
        root.querySelector(".valor").textContent = this.gasto.valor.toFixed(2);
        root.querySelector(".fecha").textContent = new Date(this.gasto.fecha).toLocaleDateString();
        root.querySelector(".etiquetas").textContent = (this.gasto.etiquetas || []).join(", ");

        const btnBorrar = root.querySelector(".btn-borrar");
        const btnEditar = root.querySelector(".btn-editar");
        const formEditar = root.querySelector(".form-editar");

        btnBorrar.onclick = async () => {
            if (confirm("¿Borrar este gasto?")) {
                await borrarGastoAPI(usuarioActual, this.gasto.id);
            }
        };

        btnEditar.onclick = () => {
            formEditar.style.display = formEditar.style.display === "none" ? "block" : "none";
            formEditar.descripcion.value = this.gasto.descripcion;
            formEditar.valor.value = this.gasto.valor;
            formEditar.fecha.value = new Date(this.gasto.fecha).toISOString().slice(0, 10);
            formEditar.etiquetas.value = (this.gasto.etiquetas || []).join(",");
        };

        formEditar.onsubmit = async (e) => {
            e.preventDefault();
            const nuevasEtiquetas = formEditar.etiquetas.value
                .split(",")
                .map(e => e.trim())
                .filter(e => e.length > 0);

            const gastoActualizado = {
                ...this.gasto,
                descripcion: formEditar.descripcion.value,
                valor: parseFloat(formEditar.valor.value),
                fecha: formEditar.fecha.value,
                etiquetas: nuevasEtiquetas
            };

            await editarGastoAPI(usuarioActual, gastoActualizado);
            formEditar.style.display = "none";
        };

        formEditar.querySelector(".cancelar").onclick = () => {
            formEditar.style.display = "none";
        };
    }
}
customElements.define("mi-gasto", MiGasto);

function pintarListado() {
    const contenedor = document.getElementById("listado-container");
    contenedor.innerHTML = "";
    gastos.forEach(gasto => {
        const item = document.createElement("mi-gasto");
        item.data = gasto;
        contenedor.appendChild(item);
    });
}
