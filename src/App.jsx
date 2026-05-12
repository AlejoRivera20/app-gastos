import { useEffect, useMemo, useState } from "react";
import "./App.css";

const CATEGORIAS = [
  { id: "comida", nombre: "Comida", icono: "🍔" },
  { id: "transporte", nombre: "Transporte", icono: "🚌" },
  { id: "salud", nombre: "Salud", icono: "💊" },
  { id: "entretenimiento", nombre: "Entretenimiento", icono: "🎬" },
  { id: "hogar", nombre: "Hogar", icono: "🏠" },
  { id: "ropa", nombre: "Ropa", icono: "👕" },
  { id: "educacion", nombre: "Educación", icono: "📚" },
  { id: "otro", nombre: "Otro", icono: "📦" },
];

const STORAGE_KEY = "app_gastos_v1";
const BUDGET_KEY = "app_presupuesto_v1";

function fechaHoy() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function mesActual() {
  return fechaHoy().slice(0, 7);
}

function formatoCOP(valor) {
  return "$" + Number(valor || 0).toLocaleString("es-CO");
}

function limpiarMonto(valor) {
  const limpio = String(valor).replace(/[^\d]/g, "");
  return limpio ? Number(limpio) : 0;
}

export default function App() {
  const [gastos, setGastos] = useState([]);
  const [presupuesto, setPresupuesto] = useState(0);

  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState("comida");
  const [fecha, setFecha] = useState(fechaHoy());

  const [nuevoPresupuesto, setNuevoPresupuesto] = useState("");

  useEffect(() => {
    const gastosGuardados = localStorage.getItem(STORAGE_KEY);
    const presupuestoGuardado = localStorage.getItem(BUDGET_KEY);

    if (gastosGuardados) {
      setGastos(JSON.parse(gastosGuardados));
    }

    if (presupuestoGuardado) {
      setPresupuesto(Number(presupuestoGuardado));
      setNuevoPresupuesto(Number(presupuestoGuardado).toLocaleString("es-CO"));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gastos));
  }, [gastos]);

  useEffect(() => {
    localStorage.setItem(BUDGET_KEY, String(presupuesto));
  }, [presupuesto]);

  const resumen = useMemo(() => {
    const hoy = fechaHoy();
    const mes = mesActual();

    const gastosHoy = gastos.filter((g) => g.fecha === hoy);
    const gastosMes = gastos.filter((g) => g.fecha.startsWith(mes));

    const totalHoy = gastosHoy.reduce((acc, g) => acc + g.monto, 0);
    const totalMes = gastosMes.reduce((acc, g) => acc + g.monto, 0);

    const disponible = presupuesto > 0 ? presupuesto - totalMes : 0;

    const porCategoria = CATEGORIAS.map((cat) => {
      const total = gastosMes
        .filter((g) => g.categoria === cat.id)
        .reduce((acc, g) => acc + g.monto, 0);

      return {
        ...cat,
        total,
      };
    }).filter((cat) => cat.total > 0);

    return {
      totalHoy,
      totalMes,
      disponible,
      cantidadHoy: gastosHoy.length,
      cantidadMes: gastosMes.length,
      porCategoria,
    };
  }, [gastos, presupuesto]);

  function agregarGasto(e) {
    e.preventDefault();

    const valor = limpiarMonto(monto);

    if (!valor || valor <= 0) {
      alert("Escribe un monto válido. Ejemplo: 18000 o 18.000");
      return;
    }

    const nuevoGasto = {
      id: crypto.randomUUID(),
      monto: valor,
      descripcion: descripcion.trim() || "Sin descripción",
      categoria,
      fecha,
      creadoEn: Date.now(),
    };

    setGastos([nuevoGasto, ...gastos]);
    setMonto("");
    setDescripcion("");
    setCategoria("comida");
    setFecha(fechaHoy());
  }

  function guardarPresupuesto(e) {
    e.preventDefault();

    const valor = limpiarMonto(nuevoPresupuesto);

    if (!valor || valor <= 0) {
      alert("Escribe un presupuesto válido. Ejemplo: 1000000 o 1.000.000");
      return;
    }

    setPresupuesto(valor);
    setNuevoPresupuesto(valor.toLocaleString("es-CO"));
  }

  function borrarGasto(id) {
    const confirmar = confirm("¿Quieres borrar este gasto?");
    if (!confirmar) return;

    setGastos(gastos.filter((g) => g.id !== id));
  }

  function obtenerCategoria(id) {
    return CATEGORIAS.find((c) => c.id === id) || CATEGORIAS[CATEGORIAS.length - 1];
  }

  return (
    <main className="app">
      <section className="hero">
        <p className="eyebrow">Mi control financiero</p>
        <h1>Gastos</h1>
        <p className="subtitulo">
          Registra tus gastos diarios, controla tu presupuesto y empieza a ahorrar con más claridad.
        </p>
      </section>

      <section className="cards">
        <article className="card principal">
          <span>Gastado hoy</span>
          <strong>{formatoCOP(resumen.totalHoy)}</strong>
          <small>{resumen.cantidadHoy} gasto(s) registrado(s)</small>
        </article>

        <article className="card">
          <span>Gastado este mes</span>
          <strong>{formatoCOP(resumen.totalMes)}</strong>
          <small>{resumen.cantidadMes} gasto(s) en el mes</small>
        </article>

        <article className={resumen.disponible < 0 ? "card alerta" : "card"}>
          <span>{presupuesto > 0 ? "Disponible" : "Presupuesto"}</span>
          <strong>
            {presupuesto > 0
              ? formatoCOP(Math.abs(resumen.disponible))
              : "Sin definir"}
          </strong>
          <small>
            {presupuesto > 0
              ? resumen.disponible >= 0
                ? "Te queda este mes"
                : "Te excediste este mes"
              : "Define una meta mensual"}
          </small>
        </article>
      </section>

      <section className="panel">
        <h2>Registrar gasto</h2>

        <form onSubmit={agregarGasto} className="formulario">
          <label>
            Monto
            <input
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="Ej: 18.000"
              inputMode="numeric"
            />
          </label>

          <label>
            Descripción
            <input
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Almuerzo"
            />
          </label>

          <label>
            Categoría
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icono} {cat.nombre}
                </option>
              ))}
            </select>
          </label>

          <label>
            Fecha
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </label>

          <button type="submit">Guardar gasto</button>
        </form>
      </section>

      <section className="panel">
        <h2>Presupuesto mensual</h2>

        <form onSubmit={guardarPresupuesto} className="formulario presupuesto-form">
          <label>
            Presupuesto del mes
            <input
              value={nuevoPresupuesto}
              onChange={(e) => setNuevoPresupuesto(e.target.value)}
              placeholder="Ej: 1.000.000"
              inputMode="numeric"
            />
          </label>

          <button type="submit">Guardar presupuesto</button>
        </form>
      </section>

      <section className="panel">
        <h2>Resumen por categoría</h2>

        {resumen.porCategoria.length === 0 ? (
          <p className="vacio">Aún no hay datos suficientes para mostrar un resumen.</p>
        ) : (
          <div className="categorias-resumen">
            {resumen.porCategoria.map((cat) => (
              <div className="categoria-row" key={cat.id}>
                <span>
                  {cat.icono} {cat.nombre}
                </span>
                <strong>{formatoCOP(cat.total)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Últimos gastos</h2>

        {gastos.length === 0 ? (
          <p className="vacio">Todavía no tienes gastos registrados.</p>
        ) : (
          <div className="lista">
            {gastos.map((gasto) => {
              const cat = obtenerCategoria(gasto.categoria);

              return (
                <article className="gasto" key={gasto.id}>
                  <div className="gasto-info">
                    <div className="icono">{cat.icono}</div>
                    <div>
                      <strong>{gasto.descripcion}</strong>
                      <span>
                        {cat.nombre} · {gasto.fecha}
                      </span>
                    </div>
                  </div>

                  <div className="gasto-monto">
                    <strong>{formatoCOP(gasto.monto)}</strong>
                    <button onClick={() => borrarGasto(gasto.id)}>Borrar</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}