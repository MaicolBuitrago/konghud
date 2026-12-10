import { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import VideoList from "./components/VideoList";
import RutaAdmin from "./components/RutaAdmin";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Reproductor from "./pages/Reproductor";
import Buscar from "./pages/Buscar";
import PanelAdmin from "./pages/PanelAdmin";

function App() {
  const [tema, setTema] = useState(
    localStorage.getItem("tema") || "dark"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-tema", tema);
    localStorage.setItem("tema", tema);
  }, [tema]);

  return (
    <div className="app">
      <Navbar tema={tema} cambiarTema={setTema} />

      <Routes>
        <Route path="/" element={<VideoList />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/video/:id" element={<Reproductor />} />
        <Route path="/buscar" element={<Buscar />} />
        <Route
          path="/admin"
          element={
            <RutaAdmin>
              <PanelAdmin />
            </RutaAdmin>
          }
        />
      </Routes>
    </div>
  );
}

export default App;