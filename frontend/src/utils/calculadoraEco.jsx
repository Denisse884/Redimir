//src\utils\calculadoraEco.jsx
// === CONSTANTES BASADAS EN TU TEXTO ===
const PLASTICO = {
  aguaPorKg: 39.26,     // L
  co2PorKg: 2.5,        // kg CO2
  energiaPorKg: 5,      // kWh
  petroleoPorKg: 0.5    // L (2 ton plástico = 1 ton petróleo)
};

const PAPEL = {
  aguaPorKg: 270,       // L
  energiaPorKg: 7,      // kWh
  arbolesPorKg: 17 / 1000  // 17 árboles por 1000 kg
};

const VIDRIO = {
  energiaPorKg: 1.32,   // kWh
  co2PorKg: 0.67        // kg CO2
};

const PALLETS = {
  kgPorPallet: 162.5 / 3,  // 162.5 kg ÷ 3 pallets = 54.1667 kg/pallet
  arbolesPor10Pallets: 1
};

// === FUNCIÓN PRINCIPAL ===
export const calcularImpactoReciclaje = ({
  kgPlastico = 0,
  kgPapel = 0,
  kgVidrio = 0,
  cantPallets = 0
}) => {
  // Cálculos por material
  const plastico = {
    agua: kgPlastico * PLASTICO.aguaPorKg,
    co2: kgPlastico * PLASTICO.co2PorKg,
    energia: kgPlastico * PLASTICO.energiaPorKg,
    petroleo: kgPlastico * PLASTICO.petroleoPorKg
  };

  const papel = {
    agua: kgPapel * PAPEL.aguaPorKg,
    energia: kgPapel * PAPEL.energiaPorKg,
    arboles: kgPapel * PAPEL.arbolesPorKg
  };

  const vidrio = {
    energia: kgVidrio * VIDRIO.energiaPorKg,
    co2: kgVidrio * VIDRIO.co2PorKg
  };

  const pallets = {
    kgMadera: cantPallets * PALLETS.kgPorPallet,
    arboles: cantPallets / 10  // 10 pallets = 1 árbol
  };

  // Totales
  const total = {
    agua: plastico.agua + papel.agua,
    energia: plastico.energia + papel.energia + vidrio.energia,
    co2: plastico.co2 + vidrio.co2,
    petroleo: plastico.petroleo,
    arboles: papel.arboles + pallets.arboles,
    kgMadera: pallets.kgMadera
  };

  return {
    plastico,
    papel,
    vidrio,
    pallets,
    total
  };
};

// === FUNCIÓN PARA FORMATEAR NÚMEROS ===
export const formatearNumero = (num, decimales = 2) => {
  return Number(num.toFixed(decimales)).toLocaleString('es-AR');
};

/*

--------- FÓRMULAS EQUIVALENCIA ECOLÓGICA------------

PAPEL/CARTÓN
•	1 tonelada de papel = 17 árboles
•	1 árbol = 58.85 kg de papel/cartón
•	Reciclar 1 tonelada de papel ahorra:
  o	270,000 litros de agua
  o	7,000 Kw de energía

PLÁSTICO
•	Reciclar 1 kg de plástico ahorra:
  o	39.26 litros de agua
  o	Evita 2.5 kg de CO₂
  o	Ahorra 5.0 Kw de energía
•	Reciclar 2,000 kg de plástico = Ahorra 1,000 kg de petróleo

PALLETS
•	10 pallets = 1 árbol salvado
•	1 pallet = 0.3 árboles

VIDRIO
•	Reciclar 1 tonelada de vidrio:
  o	Ahorra 1.2 toneladas de materias primas
  o	Ahorra 30% de energía
  o	Evita 670 kg de CO₂
  o	Ahorra 1,320 Kw de energía


---------------- FÓRMULAS DE LA TABLA PRINCIPAL:-------

Para CARTÓN:
•	Energía: 1,018.5 Kw/tonelada
•	Árboles: 2 árboles/tonelada? (esto necesita verificación)
•	Agua: 39,285 litros/tonelada
•	CO₂: 1,018.5 kg/tonelada


Para PLÁSTICO:
•	Energía: 65 Kw/tonelada
•	Agua: 471 litros/tonelada
•	Petróleo: 26 litros/tonelada
•	CO₂: 32.5 kg/tonelada


Para PALLETS:
•	Árboles: 0.3 árboles/pallet


------------ CÁLCULO POR KG:-------------------------------
Cartón:
- Árboles por kg = 17 árboles/1000 kg = 0.017 árboles/kg
- Agua por kg = 270,000 L/1000 kg = 270 L/kg
- Energía por kg = 7,000 Kw/1000 kg = 7 Kw/kg

Plástico:
- Agua por kg = 39.26 L/kg
- CO₂ por kg = 2.5 kg/kg  
- Energía por kg = 5 Kw/kg




*/