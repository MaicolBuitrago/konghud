import { useState } from "react";
import { Star } from "lucide-react";

// valor: estrellas actuales (0-5). onElegir: si se omite, es solo lectura.
function Estrellas({ valor = 0, onElegir }) {
  const [hover, setHover] = useState(0);
  const activo = hover || valor;

  return (
    <div className="estrellas">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onElegir}
          className={n <= activo ? "estrella llena" : "estrella"}
          onMouseEnter={() => onElegir && setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onElegir?.(n)}
          aria-label={`${n} estrellas`}
        >
          <Star size={22} fill={n <= activo ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}

export default Estrellas;
