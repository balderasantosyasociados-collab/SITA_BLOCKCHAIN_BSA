import { AcademyLesson, AcademyModule } from '../types';

export const ACADEMY_MODULES: AcademyModule[] = [
  {
    id: 'mod-1',
    codigo: 'MÓDULO 1',
    titulo: 'Fundamentos de Blockchain y la Inteligencia Artificial',
    subtitulo: 'Bases tecnológicas DLT, tokenización, DeFi, gobernanza normativa, evolución Web3 y convergencia IA + Blockchain.',
    resumenDuracion: '6 clases grabadas | 25 min cada una | ~2.5 horas',
    totalClases: 6,
    totalHoras: '~2.5 horas',
    objetivoGeneral:
      'Dotar a auditores gubernamentales, funcionarios públicos y consultores de los fundamentos criptográficos, económicos, regulatorios y de inteligencia artificial necesarios para fiscalizar y diseñar plataformas DLT en el sector público.',
  },
  {
    id: 'mod-2',
    codigo: 'MÓDULO 2',
    titulo: 'Blockchain en Todos los Sectores',
    subtitulo: 'Marco de decisión en políticas públicas, identidad digital soberana, pagos digitales, cadenas de suministro y resiliencia climática.',
    resumenDuracion: '5 clases grabadas | 25-40 min cada una | ~2.5 horas',
    totalClases: 5,
    totalHoras: '~2.5 horas',
    objetivoGeneral:
      'Aplicar el marco de decisión institucional para evaluar cuándo y cómo desplegar redes Blockchain permisionadas y públicas en sectores estratégicos del Estado con trazabilidad auditable 100/100.',
  },
];

export const ACADEMY_LESSONS: AcademyLesson[] = [
  // ==================== MÓDULO 1 ====================
  {
    id: 'm1-c1',
    moduloId: 'mod-1',
    numero: 1,
    titulo: 'Introducción a Blockchain y la Tecnología de Registro Distribuido (DLT)',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Explora la arquitectura de los registros distribuidos (DLT), la diferencia entre redes públicas no permisionadas y redes permisionadas empresariales como Hyperledger Fabric, el encadenamiento criptográfico SHA-256, los árboles de Merkle y los mecanismos de consenso tolerantes a fallas (Raft, PBFT).',
    aplicacionGobiernoRD:
      'Base operativa de SITA-BLOCKCHAIN: permite que la Cámara de Cuentas, Contraloría, DGCP, DIGEIG y Hacienda mantengan copias sincronizadas e inalterables de cada hallazgo y evidencia de auditoría bajo la Ley 10-04.',
    puntosClave: [
      'Un bloque contiene un encabezado con hash previo, raíz de Merkle, marca de tiempo RFC 3161 y conjunto de transacciones firmadas.',
      'Las DLT permisionadas garantizan control de identidades (MSP / X.509) y confidencialidad de canales entre instituciones del Estado.',
      'La inmutabilidad elimina el riesgo de alteración posterior de expedientes electrónicos y pruebas periciales.',
    ],
    conceptosTecnicos: ['DLT Permisionada', 'Hash SHA-256 / SHA-512', 'Árbol de Merkle', 'Consenso Raft BFT'],
    quiz: {
      pregunta:
        '¿Por qué una red DLT permisionada como Hyperledger Fabric resulta idónea para la Cámara de Cuentas y órganos de control gubernamental?',
      opciones: [
        'Porque permite control estricto de identidades mediante certificados X.509, canales privados y consenso determinístico sin minería especulativa.',
        'Porque elimina la necesidad de cumplir con la Ley 10-04 y las normas ISSAI.',
        'Porque hace públicos automáticamente todos los datos personales protegidos por la Ley 172-13.',
      ],
      correctaIndex: 0,
      explicacion:
        'Las redes permisionadas ofrecen gobernanza institucional, control de acceso basado en certificados digitales (PKI) y alta velocidad sin consumo energético excesivo.',
    },
  },
  {
    id: 'm1-c2',
    moduloId: 'mod-1',
    numero: 2,
    titulo: 'Introducción a la Tokenización y los Activos Digitales',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Define el proceso mediante el cual derechos reales, presupuestarios, títulos valores, bonos soberanos o certificaciones documentales se representan criptográficamente en un registro distribuido como tokens fungibles o no fungibles (NFTs institucionales).',
    aplicacionGobiernoRD:
      'Permite emitir certificados de custodia digital únicos para cada evidencia de auditoría, tokenizar partidas presupuestarias etiquetadas en el SIGEF para evitar desvíos de fondos y registrar títulos de propiedad pública.',
    puntosClave: [
      'Diferencia técnica entre tokens fungibles (unidades monetarias o partidas divisibles) y no fungibles (actas, títulos únicos, expedientes).',
      'Programabilidad de reglas de gasto público mediante contratos inteligentes (Chaincode) antes de liberar desembolsos.',
      'Auditoría en tiempo real del ciclo de vida completo de un activo desde su emisión hasta su liquidación.',
    ],
    conceptosTecnicos: ['Tokenización de Activos', 'Activos Digitales Públicos', 'Trazabilidad Unitaria', 'Smart Contracts'],
    quiz: {
      pregunta:
        'En auditoría gubernamental y gestión de fondos públicos, ¿qué ventaja principal aporta la tokenización de partidas presupuestarias?',
      opciones: [
        'Ocultar el destino final de los recursos públicos a la ciudadanía.',
        'Rastrear de forma programable e inmutable cada asignación y desembolso, impidiendo desvíos fuera de su propósito legal.',
        'Sustituir al Banco Central en la emisión de moneda física.',
      ],
      correctaIndex: 1,
      explicacion:
        'La tokenización programable vincula cada unidad presupuestaria a reglas de cumplimiento (ej. Ley 340-06) auditables en tiempo real.',
    },
  },
  {
    id: 'm1-c3',
    moduloId: 'mod-1',
    numero: 3,
    titulo: 'Introducción a los Mercados de Criptomonedas y las Finanzas Descentralizadas (DeFi)',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Analiza el funcionamiento de los mercados de criptoactivos, stablecoins respaldadas por reservas fiduciarias, protocolos de liquidez automatizada (AMM), riesgos de lavado de activos (AML/CFT) y oportunidades de eficiencia en tesorería y liquidación programable.',
    aplicacionGobiernoRD:
      'Capacita a los auditores forenses para rastrear flujos financieros ilícitos, verificar reservas de activos digitales y evaluar riesgos cambiarios y regulatorios bajo lineamientos del GAFI y la Superintendencia del Mercado de Valores.',
    puntosClave: [
      'Diferenciación entre criptoactivos volátiles, monedas estables (stablecoins) y monedas digitales de bancos centrales (CBDC).',
      'Auditoría forense on-chain para detectar fraccionamiento, mezcladores y rutas de lavado de activos en investigaciones especiales.',
      'Riesgos de contratos inteligentes en protocolos DeFi: vulnerabilidades de reentrancy, oráculos manipulados y custodia de llaves.',
    ],
    conceptosTecnicos: ['Finanzas Descentralizadas (DeFi)', 'Stablecoins & CBDC', 'Forense On-Chain', 'Cumplimiento GAFI / AML'],
    quiz: {
      pregunta:
        '¿Qué capacidad crítica debe dominar un auditor forense gubernamental al investigar operaciones vinculadas a mercados digitales y DeFi?',
      opciones: [
        'Trazabilidad forense de direcciones on-chain, verificación de reservas y análisis de riesgos de cumplimiento AML/GAFI.',
        'Minar bloques manualmente en redes de prueba para recuperar impuestos.',
        'Desactivar los certificados SSL de los bancos comerciales.',
      ],
      correctaIndex: 0,
      explicacion:
        'La trazabilidad on-chain permite reconstruir rutas de fondos y auditar el cumplimiento contra lavado de activos y financiamiento ilícito.',
    },
  },
  {
    id: 'm1-c4',
    moduloId: 'mod-1',
    numero: 4,
    titulo: 'Gobernanza y Regulación de Blockchain',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Aborda los modelos de gobernanza on-chain y off-chain, consorcios estatales, privacidad por diseño (GDPR / Ley 172-13), validez probatoria de firmas electrónicas (Ley 126-02) y estándares de ciberseguridad ISO 27001 y NORTIC.',
    aplicacionGobiernoRD:
      'Define el marco jurídico que otorga plena validez probatoria ante tribunales y el Pleno de la CCRD a los registros almacenados en SITA-BLOCKCHAIN, armonizando transparencia (Ley 200-04) con protección de datos personales (Ley 172-13).',
    puntosClave: [
      'Separación estricta: datos sensibles off-chain cifrados (MinIO / PostgreSQL) y pruebas criptográficas (hashes) on-chain.',
      'Modelos de consorcio multi-institucional donde ninguna entidad unilateral puede borrar o reescribir el historial.',
      'Alineación con la Ley 126-02 de Firma Digital (PKI INDOTEL) y estándares ISSAI de auditoría gubernamental.',
    ],
    conceptosTecnicos: ['Gobernanza Multi-Org', 'Ley 172-13 Off-Chain', 'Ley 126-02 PKI', 'Regulación Tech (RegTech)'],
    quiz: {
      pregunta:
        '¿Cómo se resuelve el conflicto entre la inmutabilidad de Blockchain y el derecho al olvido o protección de datos de la Ley 172-13?',
      opciones: [
        'Almacenando datos personales en texto plano directamente en todos los bloques.',
        'Manteniendo los datos personales off-chain cifrados y registrando únicamente hashes criptográficos y referencias de acceso en el ledger.',
        'Eliminando físicamente los nodos validadores cada mes.',
      ],
      correctaIndex: 1,
      explicacion:
        'El patrón hash-on-chain / data-off-chain garantiza integridad probatoria inmutable sin exponer ni inmovilizar datos personales sensibles en la cadena.',
    },
  },
  {
    id: 'm1-c5',
    moduloId: 'mod-1',
    numero: 5,
    titulo: 'Internet: Antes, Ahora y Después (Web1, Web2, Web2.5 y Web3)',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Recorrido evolutivo desde la web estática de solo lectura (Web1), la web centralizada de plataformas y APIs (Web2), el puente híbrido institucional con custodia asistida (Web2.5) hasta la web verificable basada en propiedad criptográfica e interoperabilidad abierta (Web3).',
    aplicacionGobiernoRD:
      'Explica por qué los gobiernos adoptan arquitecturas Web2.5 como paso pragmático: portales ciudadanos accesibles e intuitivos (NORTIC) respaldados por una capa criptográfica verificable por cualquier ciudadano sin requerir billeteras complejas.',
    puntosClave: [
      'Web1 (lectura) → Web2 (lectura/escritura centralizada en silos) → Web2.5 (UX tradicional + respaldo DLT) → Web3 (verificabilidad descentralizada).',
      'La arquitectura Web2.5 maximiza la adopción en instituciones públicas al integrarse con Entra ID, SIGEF y portales web convencionales.',
      'Verificabilidad ciudadana directa mediante hashes públicos y códigos QR en informes oficiales.',
    ],
    conceptosTecnicos: ['Evolución Web1–Web3', 'Arquitectura Híbrida Web2.5', 'Interoperabilidad Estatal', 'Verificabilidad Pública'],
    quiz: {
      pregunta:
        '¿Qué caracteriza al enfoque Web2.5 empleado en plataformas gubernamentales modernas como SITA-BLOCKCHAIN?',
      opciones: [
        'Combina experiencia de usuario web intuitiva e identidad institucional (SSO/2FA) con trazabilidad inmutable en Blockchain.',
        'Obliga a todos los ciudadanos a comprar criptomonedas para descargar un informe público.',
        'Reemplaza las bases de datos relacionales por archivos de texto sin cifrar.',
      ],
      correctaIndex: 0,
      explicacion:
        'El modelo Web2.5 une usabilidad universal y cumplimiento normativo institucional con la garantía criptográfica de la tecnología DLT.',
    },
  },
  {
    id: 'm1-c6',
    moduloId: 'mod-1',
    numero: 6,
    titulo: 'Introducción a la Inteligencia Artificial y la Integración entre IA y Blockchain',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Presenta los fundamentos de modelos fundacionales (LLMs como Gemini), análisis predictivo y procesamiento de lenguaje natural, demostrando la sinergia bidireccional con Blockchain: IA para detectar anomalías y automatizar dictámenes, y Blockchain para auditar los datos y decisiones de la IA.',
    aplicacionGobiernoRD:
      'Implementado directamente en SITA-BLOCKCHAIN: Gemini AI redacta hallazgos ISSAI, analiza réplicas de entidades auditadas y calcula matrices de riesgo, mientras Hyperledger Fabric deja constancia inmutable de cada prompt, resultado y validación humana.',
    puntosClave: [
      'Blockchain aporta procedencia e integridad a los conjuntos de datos que alimentan modelos de Inteligencia Artificial.',
      'La IA aporta capacidad analítica masiva sobre expedientes, detección de fraccionamiento y comparación normativa automática.',
      'Supervisión humana en el ciclo (Human-in-the-Loop): la IA propone y fundamenta, el Auditor/Supervisor firma con su certificado X.509.',
    ],
    conceptosTecnicos: ['IA Generativa (Gemini)', 'Trazabilidad de Modelos IA', 'Human-in-the-Loop', 'Auditoría Algorítmica'],
    quiz: {
      pregunta:
        '¿Cuál es el beneficio estratégico de integrar Inteligencia Artificial (Gemini) con Blockchain en un sistema de auditoría gubernamental?',
      opciones: [
        'Permitir que la IA apruebe sanciones penales sin revisión de ningún funcionario.',
        'La IA acelera el análisis normativo y detección de riesgos, mientras Blockchain garantiza la trazabilidad e inmutabilidad de las evidencias y decisiones humanas.',
        'Eliminar el almacenamiento histórico de versiones anteriores.',
      ],
      correctaIndex: 1,
      explicacion:
        'La convergencia IA + Blockchain une inteligencia analítica de alta velocidad con auditoría criptográfica verificable y control humano responsable.',
    },
  },

  // ==================== MÓDULO 2 ====================
  {
    id: 'm2-c1',
    moduloId: 'mod-2',
    numero: 1,
    titulo: 'Blockchain en Todos los Sectores: Fundamentos y Marco de Decisión para la Implementación de Políticas Públicas',
    duracionMin: 35,
    duracionLabel: '35 min',
    resumenEjecutivo:
      'Establece una metodología objetiva de toma de decisiones para formuladores de políticas públicas: evaluar si un problema estatal requiere realmente una DLT frente a una base de datos tradicional, considerando múltiples actores sin confianza mutua, requisitos de inmutabilidad, transparencia y retorno social.',
    aplicacionGobiernoRD:
      'Herramienta de diagnóstico para proyectos del Gabinete de Transformación Digital, DIGEIG, CCRD y ministerios sectoriales antes de licitar soluciones tecnológicas bajo la Ley 340-06.',
    puntosClave: [
      'Regla de oro: no usar Blockchain si un único organismo controla todos los datos sin necesidad de auditoría externa independiente.',
      'Criterios positivos clave: múltiples entidades escritoras, historial inmutable obligatorio, auditoría pública y automatización de reglas interinstitucionales.',
      'Evaluación de costo total de propiedad, interoperabilidad NORTIC y sostenibilidad operativa.',
    ],
    conceptosTecnicos: ['Marco de Decisión DLT', 'Políticas Públicas Digitales', 'Gobernanza Interinstitucional', 'ROI Público'],
    quiz: {
      pregunta:
        'Según el Marco de Decisión para Políticas Públicas, ¿cuándo se justifica plenamente implementar Blockchain en una iniciativa estatal?',
      opciones: [
        'Cuando una sola oficina interna necesita una hoja de cálculo privada.',
        'Cuando múltiples instituciones independientes comparten procesos críticos que exigen integridad inmutable, no repudio y trazabilidad auditable.',
        'Únicamente cuando se desea aumentar la latencia del sistema.',
      ],
      correctaIndex: 1,
      explicacion:
        'La necesidad de confianza compartida entre múltiples entidades, junto con trazabilidad inmutable y auditoría cruzada, constituye el caso de uso óptimo para DLT.',
    },
  },
  {
    id: 'm2-c2',
    moduloId: 'mod-2',
    numero: 2,
    titulo: 'Blockchain para la Gobernanza y la Identidad Digital',
    duracionMin: 30,
    duracionLabel: '30 min',
    resumenEjecutivo:
      'Explora la Identidad Digital Autosoberana (SSI), Credenciales Verificables (W3C Verifiable Credentials) e Identificadores Descentralizados (DIDs) para emitir credenciales académicas, licencias profesionales, poderes de representación y firmas de funcionarios públicos sin duplicidad ni fraude.',
    aplicacionGobiernoRD:
      'Fortalece el ecosistema de Firma Digital X.509 (INDOTEL / Ley 126-02) y el Portal Único de Servicios Ciudadanos, permitiendo autenticar a auditores, representantes legales y ciudadanos con pruebas criptográficas de mínima divulgación (Zero-Knowledge).',
    puntosClave: [
      'Modelo triangular de confianza: Emisor Estatal (p. ej. JCE/INDOTEL) → Titular (Ciudadano/Funcionario) → Verificador.',
      'Divulgación selectiva: demostrar mayoría de edad o vigencia de habilitación profesional sin entregar copias completas de documentos.',
      'Reducción drástica de falsificación de certificaciones, títulos y poderes en licitaciones públicas.',
    ],
    conceptosTecnicos: ['Identidad Autosoberana (SSI)', 'Credenciales Verificables W3C', 'DIDs', 'Zero-Knowledge Proofs'],
    quiz: {
      pregunta:
        '¿Qué ventaja ofrece la Identidad Digital basada en Credenciales Verificables frente a las fotocopias o archivos PDF tradicionales?',
      opciones: [
        'Permite verificar criptográficamente en segundos su autenticidad y vigencia sin exponer datos personales innecesarios.',
        'Requiere imprimir tres copias físicas selladas en notaría.',
        'Impide que el ciudadano controle quién accede a sus atributos.',
      ],
      correctaIndex: 0,
      explicacion:
        'Las Credenciales Verificables permiten validación criptográfica instantánea contra el registro del emisor y protegen la privacidad mediante divulgación mínima.',
    },
  },
  {
    id: 'm2-c3',
    moduloId: 'mod-2',
    numero: 3,
    titulo: 'Blockchain para los Pagos Digitales y la Inclusión Financiera',
    duracionMin: 30,
    duracionLabel: '30 min',
    resumenEjecutivo:
      'Analiza arquitecturas de pagos digitales programables, remesas de bajo costo, subsidios sociales condicionados (vales digitales trazables) e interoperabilidad financiera para bancarizar poblaciones vulnerables con total transparencia fiscal.',
    aplicacionGobiernoRD:
      'Aplicable a programas de protección social (Supérate), desembolsos a pymes contratistas del Estado y auditoría de subsidios gubernamentales, garantizando que cada peso llegue al beneficiario legítimo sin intermediaciones opacas.',
    puntosClave: [
      'Pagos programables: liberación automática de fondos condicionada a hitos verificados (entregas conformes o asistencia social).',
      'Reducción de comisiones en transferencias y remesas internacionales hacia economías locales.',
      'Auditabilidad total del gasto social preservando la dignidad y privacidad del beneficiario.',
    ],
    conceptosTecnicos: ['Inclusión Financiera', 'Subsidios Programables', 'Liquidación Instantánea', 'Trazabilidad del Gasto Social'],
    quiz: {
      pregunta:
        '¿Cómo optimiza Blockchain la entrega de subsidios sociales y pagos gubernamentales orientados a la inclusión financiera?',
      opciones: [
        'Eliminando cualquier registro contable de los beneficiarios.',
        'Permitiendo pagos digitales trazables, de bajo costo y programables directamente al beneficiario verificando el cumplimiento de condiciones.',
        'Aumentando las comisiones de intermediación bancaria.',
      ],
      correctaIndex: 1,
      explicacion:
        'Los pagos programables aseguran transparencia fiscal, reducen fugas administrativas y amplían el acceso financiero mediante rieles digitales auditables.',
    },
  },
  {
    id: 'm2-c4',
    moduloId: 'mod-2',
    numero: 4,
    titulo: 'Blockchain para la Gestión de la Cadena de Suministro',
    duracionMin: 30,
    duracionLabel: '30 min',
    resumenEjecutivo:
      'Examina la trazabilidad de extremo a extremo (farmacéutica, alimentos escolares, obras públicas y logística portuaria) combinando sensores IoT, códigos QR/RFID y registros distribuidos para combatir falsificaciones, desabastecimiento y sobreprecios.',
    aplicacionGobiernoRD:
      'Impacto directo en auditorías al INABIE (alimentación escolar), PROMESE/CAL y MISPAS (medicamentos de alto costo) y DGA (puertos multimodales), verificando lote, temperatura, entrega física y recepción conforme antes del pago en SIGEF.',
    puntosClave: [
      'Registro continuo de custodia desde fabricante/importador hasta almacén regional y centro receptor final.',
      'Prevención de medicamentos vencidos o falsificados y desvío de suministros públicos.',
      'Integración de actas digitales de recepción conforme con contratos de la DGCP.',
    ],
    conceptosTecnicos: ['Trazabilidad Farmacéutica', 'IoT + Blockchain', 'Logística Portuaria', 'Recepción Conforme Digital'],
    quiz: {
      pregunta:
        'En una auditoría de suministro público de medicamentos o alimentación escolar, ¿qué problema crítico resuelve la trazabilidad en Blockchain?',
      opciones: [
        'Garantiza visibilidad inmutable de origen, lote, cadena de frío y entrega real en destino antes de autorizar pagos.',
        'Reemplaza los camiones de transporte por servidores en la nube.',
        'Elimina la necesidad de inspecciones sanitarias físicas.',
      ],
      correctaIndex: 0,
      explicacion:
        'El registro distribuido vincula cada movimiento físico con su comprobante digital, impidiendo facturas por bienes no entregados o sustituciones fraudulentas.',
    },
  },
  {
    id: 'm2-c5',
    moduloId: 'mod-2',
    numero: 5,
    titulo: 'Blockchain para la Resiliencia Climática',
    duracionMin: 25,
    duracionLabel: '25 min',
    resumenEjecutivo:
      'Estudia el uso de DLT en sistemas MRV (Medición, Reporte y Verificación) de emisiones de carbono, trazabilidad de fondos verdes internacionales, seguros paramétricos automáticos ante huracanes o sequías y conservación de ecosistemas.',
    aplicacionGobiernoRD:
      'Estratégico para la República Dominicana como Estado Insular: auditar fondos de adaptación climática, ejecutar desembolsos inmediatos de emergencia tras huracanes mediante oráculos meteorológicos verificables y certificar créditos de carbono azul y reforestación.',
    puntosClave: [
      'Seguros paramétricos con Smart Contracts: pago automático en horas cuando sensores oficiales superan umbrales de viento o lluvia.',
      'Transparencia MRV para evitar doble contabilidad en bonos de carbono y financiamiento climático internacional.',
      'Auditoría ambiental de concesiones, cuencas hidrográficas y fondos de emergencia.',
    ],
    conceptosTecnicos: ['Sistemas MRV Climáticos', 'Seguros Paramétricos', 'Créditos de Carbono Trazables', 'Finanzas Verdes'],
    quiz: {
      pregunta:
        '¿De qué manera contribuyen los Smart Contracts y oráculos climáticos a la resiliencia financiera frente a desastres naturales en Estados insulares?',
      opciones: [
        'Detienen físicamente los huracanes mediante algoritmos criptográficos.',
        'Activan seguros paramétricos y liberan fondos de emergencia automáticamente al verificarse datos meteorológicos objetivos sin burocracia lenta.',
        'Retrasan la ayuda humanitaria hasta completar juicios ordinarios.',
      ],
      correctaIndex: 1,
      explicacion:
        'Los seguros paramétricos basados en contratos inteligentes agilizan la respuesta fiscal inmediata tras eventos extremos con total trazabilidad.',
    },
  },
];
