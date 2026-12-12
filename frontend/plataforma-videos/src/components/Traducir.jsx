import { useEffect, useState } from "react";
import { useIdioma } from "../context/IdiomaContext";
import { traducir, traduccionGuardada } from "../services/traduccion";

// Devuelve el texto traducido al idioma actual (o el original si es español o si falla)
export function useTraducido(texto) {
  const { idioma } = useIdioma();
  const activo = idioma !== "es" && !!texto?.trim();

  const [valor, setValor] = useState(() =>
    activo ? traduccionGuardada(texto, idioma) ?? texto : texto
  );

  useEffect(() => {
    if (!activo) return setValor(texto);

    const guardada = traduccionGuardada(texto, idioma);
    if (guardada !== null) return setValor(guardada);

    setValor(texto);
    let vivo = true;
    traducir(texto, idioma)
      .then((r) => vivo && setValor(r))
      .catch(() => {}); // si falla, se queda el original
    return () => {
      vivo = false;
    };
  }, [texto, idioma, activo]);

  return valor;
}

// <Traducir texto={...} />  Al pasar el cursor por encima se ve el texto original
function Traducir({ texto }) {
  const valor = useTraducido(texto);
  if (!texto) return null;
  return valor !== texto ? <span title={`Original: ${texto}`}>{valor}</span> : texto;
}

export default Traducir;