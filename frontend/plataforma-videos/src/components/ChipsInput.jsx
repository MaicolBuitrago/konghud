import { useState } from "react";
import { X } from "lucide-react";
import { useIdioma } from "../context/IdiomaContext";

// Campo de etiquetas: escribe y presiona Enter o coma para agregar cada palabra clave
function ChipsInput({ value, onChange, max = 10, placeholder }) {
  const { t } = useIdioma();
  const [texto, setTexto] = useState("");

  const agregar = (crudo) => {
    const nuevas = crudo
      .split(",")
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    if (nuevas.length) onChange([...new Set([...value, ...nuevas])].slice(0, max));
    setTexto("");
  };

  const quitar = (palabra) => onChange(value.filter((p) => p !== palabra));

  const alTeclear = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      agregar(texto);
    } else if (e.key === "Backspace" && !texto && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  const alCambiar = (e) => {
    const v = e.target.value;
    if (v.includes(",")) agregar(v);
    else setTexto(v);
  };

  return (
    <div className="chips-input">
      {value.map((p) => (
        <span key={p} className="chips-item">
          #{p}
          <button type="button" onClick={() => quitar(p)} aria-label={t("chips.quitar", { p })}>
            <X size={12} />
          </button>
        </span>
      ))}
      {value.length < max && (
        <input
          type="text"
          value={texto}
          onChange={alCambiar}
          onKeyDown={alTeclear}
          onBlur={() => agregar(texto)}
          placeholder={value.length ? "" : placeholder ?? t("chips.placeholder")}
        />
      )}
    </div>
  );
}

export default ChipsInput;
