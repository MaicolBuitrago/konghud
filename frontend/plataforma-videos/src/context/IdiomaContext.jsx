import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DICCIONARIO, LOCALES } from "../i18n/diccionario";

const IdiomaContext = createContext(null);

export function IdiomaProvider({ children }) {
  const [idioma, setIdioma] = useState(() => {
    const guardado = localStorage.getItem("idioma");
    return guardado in DICCIONARIO ? guardado : "es";
  });

  useEffect(() => {
    localStorage.setItem("idioma", idioma);
    document.documentElement.lang = idioma;
  }, [idioma]);

  // t("clave", { variables }). Con { n } usa clave_uno / clave_otros si existen.
  const t = useCallback(
    (clave, vars) => {
      const dic = DICCIONARIO[idioma];
      let k = clave;
      if (vars && typeof vars.n === "number") {
        const plural = `${clave}_${vars.n === 1 ? "uno" : "otros"}`;
        if (dic[plural] !== undefined) k = plural;
      }
      let texto = dic[k] ?? DICCIONARIO.es[k] ?? clave;
      if (vars) texto = texto.replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? `{${v}}`);
      return texto;
    },
    [idioma]
  );

  // Nombre de una categoría ({ slug, nombre }) en el idioma actual
  const tc = useCallback(
    (cat) => DICCIONARIO[idioma][`cat.${cat?.slug}`] ?? cat?.nombre ?? "",
    [idioma]
  );

  const valor = useMemo(
    () => ({ idioma, setIdioma, t, tc, locale: LOCALES[idioma] }),
    [idioma, t, tc]
  );

  return <IdiomaContext.Provider value={valor}>{children}</IdiomaContext.Provider>;
}

export const useIdioma = () => useContext(IdiomaContext);
