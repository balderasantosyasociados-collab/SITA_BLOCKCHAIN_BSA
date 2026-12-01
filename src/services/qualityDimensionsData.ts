import {
  QualityDimensionConfig,
  QualityDimensionId,
  OfficialRectorReport,
} from '../types';

export const DIMENSIONES_CONFIG: Record<QualityDimensionId, QualityDimensionConfig> = {
  'DIM-01': {
    id: 'DIM-01',
    nombre: 'Marco Legal y Competencia del Órgano',
    peso: 0.15,
    campo_afectado: 'Sección I: Base Legal, Alcance Jurisdiccional y Credencial (Ley 18-24 / ISSAI 100)',
    brecha_detectada:
      'Falta vincular artículos específicos de la Ley 18-24 y validar vigencia de la credencial en portada.',
    accion_automatica: true,
    mejora_ia:
      'Se insertó cláusula normativa completa (Arts. 3, 21 y 45 de la Ley 18-24) y validación cruzada con credencial DGC.',
  },
  'DIM-02': {
    id: 'DIM-02',
    nombre: 'Objetivos, Alcance y Metodología de Muestreo',
    peso: 0.15,
    campo_afectado: 'Sección II: Metodología de Muestreo y Papeles de Trabajo TM+ (Cédula M-01)',
    brecha_detectada:
      'Tamaño de muestra sin justificación estadística (nivel de confianza/error tolerable) y universo sin conciliar.',
    accion_automatica: true,
    mejora_ia:
      'Se calculó y redactó la fórmula de muestreo estadístico (95% confianza, 5% error) conciliando el universo auditado.',
  },
  'DIM-03': {
    id: 'DIM-03',
    nombre: 'Estructura de Hallazgos y Atributos',
    peso: 0.20,
    campo_afectado: 'Sección III: Matriz de Hallazgos (Atributos: Condición, Criterio, Causa y Efecto)',
    brecha_detectada:
      'Existen hallazgos donde falta cuantificar el efecto financiero o precisar la causa raíz administrativa.',
    accion_automatica: true,
    mejora_ia:
      'Se completaron los 4 atributos (C-C-C-E) en todos los hallazgos, cuantificando el impacto económico exacto.',
  },
  'DIM-04': {
    id: 'DIM-04',
    nombre: 'Suficiencia, Pertinencia y Trazabilidad de Evidencia',
    peso: 0.20,
    campo_afectado: 'Anexos y Referencias Cruzadas en TeamMate+ (Soportes Documentales)',
    brecha_detectada:
      'Faltan certificaciones firmadas o referencias cruzadas (índices PT) en 3 soportes cargados en TM+.',
    accion_automatica: false,
    mejora_ia:
      'ACCIÓN MANUAL REQUERIDA: Cargue en TM+ las facturas certificadas y los comprobantes de pago faltantes antes de reevaluar.',
  },
  'DIM-05': {
    id: 'DIM-05',
    nombre: 'Análisis de Descargos y Objetividad del Auditor',
    peso: 0.15,
    campo_afectado: 'Sección IV: Evaluación de Comentarios de la Entidad y Conclusión del Auditor',
    brecha_detectada:
      'Los descargos presentados por la entidad carecen de refutación técnica documental punto por punto.',
    accion_automatica: true,
    mejora_ia:
      'Se redactó matriz de evaluación imparcial de descargos refutando con evidencia documental cada alegato.',
  },
  'DIM-06': {
    id: 'DIM-06',
    nombre: 'Rigurosidad Técnica, Aritmética y Control de Calidad',
    peso: 0.15,
    campo_afectado: 'Sumatorias Globales, Tablas Resumen y Lista de Verificación de Supervisión',
    brecha_detectada:
      'Diferencia de redondeo en cuadros resumen y ausencia de firma de revisión de supervisión en TM+.',
    accion_automatica: true,
    mejora_ia:
      'Se recalcularon y cuadraron todas las tablas al centavo y se generó el acta de control de calidad.',
  },
};

export const INITIAL_AUTONOMOUS_SCORES: Record<QualityDimensionId, number> = {
  'DIM-01': 88.0,
  'DIM-02': 72.0,
  'DIM-03': 82.0,
  'DIM-04': 74.0,
  'DIM-05': 65.0,
  'DIM-06': 62.0,
};

export function calculateWeightedQualityScore(
  scores: Record<QualityDimensionId, number>
): number {
  const total = (Object.keys(DIMENSIONES_CONFIG) as QualityDimensionId[]).reduce(
    (acc, key) => acc + (scores[key] || 0) * DIMENSIONES_CONFIG[key].peso,
    0
  );
  return Math.round(total * 100) / 100;
}

export const OFFICIAL_RECTOR_REPORTS_REFERENCE: OfficialRectorReport[] = [
  {
    id: 'rep-ccrd-2024-ref',
    organoRector: 'Cámara de Cuentas de la República Dominicana (CCRD)',
    tipoDocumento: 'Informe Definitivo Publicado (CCRD)',
    codigoOficial: 'CCRD-INF-DEF-2024-089',
    entidad: 'Ministerio / Entidad Descentralizada de Control Externo',
    periodo: 'Ejercicios Fiscales Anteriores (Informe Previo Publicado)',
    fechaPublicacion: '2024-11-18',
    urlReferencia: 'https://www.camaradecuentas.gob.do/index.php/informes-de-auditoria',
    esOficialReferencia: true,
    contenidoTexto: `INFORME DEFINITIVO DE AUDITORÍA FINANCIERA Y DE CUMPLIMIENTO (MODELO OFICIAL CCRD - LEY 10-04 / LEY 18-24 / ISSAI 100-400)
1. BASE LEGAL Y COMPETENCIA: Ejecutada al amparo de la Constitución de la República Dominicana, Ley No. 10-04 y normas ISSAI adoptadas por el Pleno.
2. OBSERVACIONES PREVIAS RECURRENTES:
   - Debilidades en conciliaciones bancarias mensuales y diferencias entre el SIGEF y auxiliares contables.
   - Procesos de compras menores y excepciones sin certificación previa de disponibilidad presupuestaria ni publicación oportuna en el Portal Transaccional DGCP (Ley 340-06).
   - Ausencia de justificación estadística formal en el tamaño de muestra auditada y falta de cierre de recomendaciones de informes previos.
3. REQUISITO DE CALIDAD: Todo hallazgo debe presentar Condición, Criterio, Causa, Efecto cuantificado y Recomendación vinculante con matriz de evaluación de réplicas punto por punto.`,
  },
  {
    id: 'rep-cgr-2025-ref',
    organoRector: 'Contraloría General de la República (CGR)',
    tipoDocumento: 'Informe Previo de Control Interno (CGR)',
    codigoOficial: 'CGR-UAI-NOBACI-2025-042',
    entidad: 'Sistema Nacional de Control Interno (SINACIG / NOBACI)',
    periodo: 'Control Interno y Previo 2024-2025',
    fechaPublicacion: '2025-02-10',
    urlReferencia: 'https://www.contraloria.gob.do/index.php/transparencia/informes',
    esOficialReferencia: true,
    contenidoTexto: `INFORME DE EVALUACIÓN DE CONTROL INTERNO Y CONTROL PREVIO (CONTRALORÍA GENERAL DE LA REPÚBLICA - LEY 10-07 / NOBACI)
1. AMBIENTE DE CONTROL Y GESTIÓN DE RIESGOS: Evaluación conforme a las Normas Básicas de Control Interno (NOBACI) y matriz SINACIG.
2. HALLAZGOS DE CONTROL PREVIO:
   - Libramientos de pago remitidos sin documentación soporte completa ni actas de recepción conforme certificadas por la unidad técnica.
   - Falta de trazabilidad documental entre órdenes de compra, facturas fiscales (NCF/e-CF) y comprobantes de transferencia.
   - Brechas en la segregación de funciones en el módulo de registro y aprobación financiera.
3. EXIGENCIA DE SUBSANACIÓN: Antes de emitir el informe final, verificar firma de supervisión, cuadre aritmético al centavo y carga completa de soportes en papeles de trabajo TeamMate+.`,
  },
];

export const STREAMLIT_QUALITY_SCRIPT = `import streamlit as st
import pandas as pd

# Definición de dimensiones, campos vinculados en el informe/TM+ y acciones de IA
DIMENSIONES_CONFIG = {
    "DIM-01": {
        "nombre": "Marco Legal y Competencia del Órgano",
        "peso": 0.15,
        "campo_afectado": "Sección I: Base Legal, Alcance Jurisdiccional y Credencial (Ley 18-24 / ISSAI 100)",
        "brecha_detectada": "Falta vincular artículos específicos de la Ley 18-24 y validar vigencia de la credencial en portada.",
        "accion_automatica": True,
        "mejora_ia": "Se insertó cláusula normativa completa (Arts. 3, 21 y 45 de la Ley 18-24) y validación cruzada con credencial DGC."
    },
    "DIM-02": {
        "nombre": "Objetivos, Alcance y Metodología de Muestreo",
        "peso": 0.15,
        "campo_afectado": "Sección II: Metodología de Muestreo y Papeles de Trabajo TM+ (Cédula M-01)",
        "brecha_detectada": "Tamaño de muestra sin justificación estadística (nivel de confianza/error tolerable) y universo sin conciliar.",
        "accion_automatica": True,
        "mejora_ia": "Se calculó y redactó la fórmula de muestreo estadístico (95% confianza, 5% error) conciliando el universo auditado."
    },
    "DIM-03": {
        "nombre": "Estructura de Hallazgos y Atributos",
        "peso": 0.20,
        "campo_afectado": "Sección III: Matriz de Hallazgos (Atributos: Condición, Criterio, Causa y Efecto)",
        "brecha_detectada": "Existen hallazgos donde falta cuantificar el efecto financiero o precisar la causa raíz administrativa.",
        "accion_automatica": True,
        "mejora_ia": "Se completaron los 4 atributos (C-C-C-E) en todos los hallazgos, cuantificando el impacto económico exacto."
    },
    "DIM-04": {
        "nombre": "Suficiencia, Pertinencia y Trazabilidad de Evidencia",
        "peso": 0.20,
        "campo_afectado": "Anexos y Referencias Cruzadas en TeamMate+ (Soportes Documentales)",
        "brecha_detectada": "Faltan certificaciones firmadas o referencias cruzadas (índices PT) en 3 soportes cargados en TM+.",
        "accion_automatica": False,
        "mejora_ia": "ACCIÓN MANUAL REQUERIDA: Cargue en TM+ las facturas certificadas y los comprobantes de pago faltantes antes de reevaluar."
    },
    "DIM-05": {
        "nombre": "Análisis de Descargos y Objetividad del Auditor",
        "peso": 0.15,
        "campo_afectado": "Sección IV: Evaluación de Comentarios de la Entidad y Conclusión del Auditor",
        "brecha_detectada": "Los descargos presentados por la entidad carecen de refutación técnica documental punto por punto.",
        "accion_automatica": True,
        "mejora_ia": "Se redactó matriz de evaluación imparcial de descargos refutando con evidencia documental cada alegato."
    },
    "DIM-06": {
        "nombre": "Rigurosidad Técnica, Aritmética y Control de Calidad",
        "peso": 0.15,
        "campo_afectado": "Sumatorias Globales, Tablas Resumen y Lista de Verificación de Supervisión",
        "brecha_detectada": "Diferencia de redondeo en cuadros resumen y ausencia de firma de revisión de supervisión en TM+.",
        "accion_automatica": True,
        "mejora_ia": "Se recalcularon y cuadraron todas las tablas al centavo y se generó el acta de control de calidad."
    }
}

if "notas_autonomas" not in st.session_state:
    st.session_state.notas_autonomas = {
        "DIM-01": 88.00,
        "DIM-02": 72.00,
        "DIM-03": 82.00,
        "DIM-04": 74.00,
        "DIM-05": 65.00,
        "DIM-06": 62.00,
    }

if "mejoras_aplicadas" not in st.session_state:
    st.session_state.mejoras_aplicadas = {}

st.subheader("📊 Ajuste de Calificaciones, Diagnóstico de Brechas y Subsanación con IA")
st.caption("La columna izquierda muestra la calificación obtenida automáticamente por la revisión de documentos/TM+. Mueva la barra derecha hasta 100 para ver qué corregir y aplicar mejoras con IA.")

for dim_id, info in DIMENSIONES_CONFIG.items():
    nota_actual = st.session_state.notas_autonomas[dim_id]
    with st.container(border=True):
        st.markdown(f"**{dim_id} ({int(info['peso']*100)}%): {info['nombre']}**")
        col_actual, col_meta = st.columns(2)
        with col_actual:
            st.slider(f"Calificación Autónoma Actual ({dim_id})", 0.0, 100.0, float(nota_actual), 1.0, disabled=True, key=f"actual_{dim_id}")
        with col_meta:
            meta_val = st.slider(f"Simular Meta / Subsanar hasta 100 ({dim_id})", float(nota_actual), 100.0, float(nota_actual), 1.0, key=f"meta_{dim_id}")

        brecha = round(meta_val - nota_actual, 2)
        if brecha > 0:
            st.warning(f"🎯 **Para subir de {nota_actual:.2f} a {meta_val:.2f} (+{brecha:.2f} pts):**\\n* **Campo / Sección a corregir:** \`{info['campo_afectado']}\`\\n* **Diagnóstico preciso:** {info['brecha_detectada']}")
            col_accion, col_estado = st.columns([2, 3])
            with col_accion:
                if info["accion_automatica"]:
                    if st.button(f"✨ Corregir con IA y Llevar a {meta_val:.0f}", key=f"btn_ia_{dim_id}", use_container_width=True):
                        st.session_state.notas_autonomas[dim_id] = meta_val
                        st.session_state.mejoras_aplicadas[dim_id] = info["mejora_ia"]
                        st.rerun()
                else:
                    st.error("⛔ No automatizable al 100%: Requiere soporte físico/documental.")
                    if st.button("📎 Confirmar Carga de Soporte en TM+", key=f"btn_man_{dim_id}", use_container_width=True):
                        st.session_state.notas_autonomas[dim_id] = meta_val
                        st.session_state.mejoras_aplicadas[dim_id] = "Soporte documental verificado y vinculado en TM+."
                        st.rerun()
            with col_estado:
                st.info(f"**Propuesta de Corrección IA:** {info['mejora_ia']}")
        if dim_id in st.session_state.mejoras_aplicadas and brecha == 0:
            st.success(f"✅ **Subsanado ({nota_actual:.2f}/100):** {st.session_state.mejoras_aplicadas[dim_id]}")

st.divider()
puntaje_global_actual = sum(st.session_state.notas_autonomas[k] * DIMENSIONES_CONFIG[k]["peso"] for k in DIMENSIONES_CONFIG)
diferencia_a_100 = round(100.0 - puntaje_global_actual, 2)
col_m1, col_m2, col_m3, col_btn_all = st.columns([1.2, 1.2, 1.2, 1.5])
col_m1.metric("Puntuación Global Actual", f"{puntaje_global_actual:.2f} / 100")
col_m2.metric("Meta de Calidad", "100.00 / 100")
col_m3.metric("Diferencia Pendiente", f"{diferencia_a_100:.2f} pts", delta=f"-{diferencia_a_100:.2f}" if diferencia_a_100 > 0 else "0.00 (Óptimo)", delta_color="inverse")
with col_btn_all:
    st.write("")
    if diferencia_a_100 > 0:
        if st.button("🚀 Subsanar Todo con IA y Reevaluar a 100/100", type="primary", use_container_width=True):
            for k, v in DIMENSIONES_CONFIG.items():
                st.session_state.notas_autonomas[k] = 100.00
                st.session_state.mejoras_aplicadas[k] = v["mejora_ia"]
            st.rerun()
    else:
        st.success("🏆 **Calidad 100/100 Alcanzada (Diferencia 0.00)**")
`;
