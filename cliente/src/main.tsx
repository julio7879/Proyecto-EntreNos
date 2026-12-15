import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import "./estilos/indice.css";
import { Plantilla } from "./componentes/Plantilla.tsx";
import { Admin } from "./paginas/Admin.tsx";
import { Cuenta, CuentaEliminada } from "./paginas/Cuenta.tsx";
import { Evento } from "./paginas/Evento.tsx";
import { Eventos } from "./paginas/Eventos.tsx";
import { Directorio } from "./paginas/Directorio.tsx";
import { Recuperar } from "./paginas/Recuperar.tsx";
import { PerfilPsicologo } from "./paginas/PerfilPsicologo.tsx";
import { SolicitudPsicologo } from "./paginas/SolicitudPsicologo.tsx";
import { Entrar } from "./paginas/Entrar.tsx";
import { Moderacion } from "./paginas/Moderacion.tsx";
import { Foro } from "./paginas/Foro.tsx";
import { Inicio } from "./paginas/Inicio.tsx";
import { CartaRecibida, Diario } from "./paginas/Diario.tsx";
import { Cartas } from "./paginas/Cartas.tsx";
import { Calma, HerramientaDetalle } from "./paginas/Calma.tsx";
import { EnSeguimiento } from "./paginas/EnSeguimiento.tsx";
import { JuegoDetalle, Juegos } from "./paginas/Juegos.tsx";
import { Condiciones, Datos } from "./paginas/Legales.tsx";
import { Portada } from "./paginas/Portada.tsx";
import { Registro } from "./paginas/Registro.tsx";
import { SoloParaMi } from "./paginas/SoloParaMi.tsx";
import { ProveedorSesion } from "./sesion.tsx";

function NoEncontrado() {
  return (
    <section className="lectura">
      <h1>No encontramos esta página</h1>
      <p>Puede que el enlace haya cambiado.</p>
    </section>
  );
}

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <ProveedorSesion>
      <BrowserRouter>
        <Routes>
          <Route element={<Plantilla />}>
            <Route index element={<Portada />} />
            <Route path="registro" element={<Registro />} />
            <Route path="entrar" element={<Entrar />} />
            <Route path="recuperar" element={<Recuperar />} />
            <Route path="psicologos" element={<Directorio />} />
            <Route path="psicologos/solicitud" element={<SolicitudPsicologo />} />
            <Route path="psicologos/:alias" element={<PerfilPsicologo />} />
            <Route path="inicio" element={<Inicio />} />
            <Route path="foro/:slug" element={<Foro />} />
            <Route path="solo-para-mi" element={<SoloParaMi />} />
            <Route path="moderacion" element={<Moderacion />} />
            <Route path="admin" element={<Admin />} />
            <Route path="eventos" element={<Eventos />} />
            <Route path="eventos/:id" element={<Evento />} />
            <Route path="juegos" element={<Juegos />} />
            <Route path="calma" element={<Calma />} />
            <Route path="calma/:slug" element={<HerramientaDetalle />} />
            <Route path="diario" element={<Diario />} />
            <Route path="cartas" element={<Cartas />} />
            <Route path="diario/cartas/:id" element={<CartaRecibida />} />
            <Route path="juegos/:slug" element={<JuegoDetalle />} />
            <Route path="cuenta" element={<Cuenta />} />
            <Route path="seguimiento" element={<EnSeguimiento />} />
            <Route path="cuenta-eliminada" element={<CuentaEliminada />} />
            <Route path="condiciones" element={<Condiciones />} />
            <Route path="datos" element={<Datos />} />
            <Route path="*" element={<NoEncontrado />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProveedorSesion>
  </StrictMode>,
);
