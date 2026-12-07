import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  collection,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderKanban,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  History,
  Info,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Network,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
  Check,
  Menu,
  Sliders,
  BarChart3,
  Gavel,
  ScrollText
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// ============================================================================
// CONFIGURACIÓN DE FIREBASE (PERSISTENCIA EN TIEMPO REAL + RESPALDO EN MEMORIA)
// ============================================================================
const rawFirebaseConfig =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_CONFIG) ||
  (typeof __firebase_config !== 'undefined' ? __firebase_config : null);

let firebaseConfig = null;
if (rawFirebaseConfig) {
  try {
    firebaseConfig =
      typeof rawFirebaseConfig === 'string' ? JSON.parse(rawFirebaseConfig) : rawFirebaseConfig;
  } catch (e) {
    firebaseConfig = null;
  }
}

const appId =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_APP_ID) ||
  (typeof __app_id !== 'undefined' ? __app_id : 'gestion-salud-360-ese');

let fbApp = null;
let auth = null;
let db = null;

if (firebaseConfig) {
  try {
    fbApp = initializeApp(firebaseConfig);
    auth = getAuth(fbApp);
    db = getFirestore(fbApp);
  } catch (e) {
    // Fallback silencioso a modo sesión en memoria si el entorno no inyecta credenciales
  }
}

// ============================================================================
// DATOS MAESTROS DE SIMULACIÓN: HOSPITAL UNIVERSITARIO NUEVA ESPERANZA E.S.E.
// ============================================================================
const ROLES_ESE = [
  {
    id: 'gerente',
    nombre: 'Gerente de E.S.E.',
    nivel: 'Estratégico',
    dependencia: 'Gerencia General',
    permisos: 'Acceso integral, ordenación del gasto, aprobación de traslados presupuestales, contratación y cierre gerencial.',
    objetivo: 'Garantizar la sostenibilidad financiera, la calidad asistencial y el cumplimiento del Plan de Desarrollo Institucional.',
    funciones: [
      'Representar legalmente al Hospital Universitario Nueva Esperanza E.S.E.',
      'Dirigir la planeación estratégica y el Plan Operativo Anual (POA).',
      'Ordenar el gasto y autorizar modificaciones presupuestales.',
      'Presidir el Comité de Gerencia y rendir informes a la Junta Directiva.'
    ]
  },
  {
    id: 'sub_admin',
    nombre: 'Subgerente Administrativo y Financiero',
    nivel: 'Táctico',
    dependencia: 'Subgerencia Administrativa',
    permisos: 'Gestión presupuestal, compras, suministros, infraestructura y talento humano.',
    objetivo: 'Optimizar la ejecución presupuestal, el flujo de caja y la disponibilidad oportuna de recursos físicos y humanos.',
    funciones: [
      'Coordinar la ejecución del presupuesto y el flujo de caja mensual.',
      'Supervisar los procesos de compras, inventarios y mantenimiento hospitalario.',
      'Articular la gestión del talento humano y la nómina institucional.'
    ]
  },
  {
    id: 'sub_cientifico',
    nombre: 'Subgerente Científico / Asistencial',
    nivel: 'Táctico',
    dependencia: 'Subgerencia Científica',
    permisos: 'Gestión de servicios asistenciales, capacidad instalada, guías clínicas y referencia/contrarreferencia.',
    objetivo: 'Asegurar la oportunidad, pertinencia, continuidad y seguridad en la prestación de servicios de mediana complejidad.',
    funciones: [
      'Dirigir la operación asistencial de los 10 servicios clínicos y de apoyo.',
      'Monitorizar tasas de ocupación, estancia promedio y oportunidad en urgencias.',
      'Liderar la respuesta ante picos epidemiológicos y contingencias clínicas.'
    ]
  },
  {
    id: 'dir_financiero',
    nombre: 'Director Financiero',
    nivel: 'Táctico',
    dependencia: 'Dirección Financiera',
    permisos: 'Contabilidad, presupuesto, tesorería, cartera y análisis de costos por servicio.',
    objetivo: 'Mantener el equilibrio presupuestal (ingresos recaudados vs. compromisos) y reducir la cartera vencida.',
    funciones: [
      'Controlar la disponibilidad presupuestal (CDP/RP) antes de cada compromiso.',
      'Gestionar el recaudo de cartera con EPS y entidades territoriales.',
      'Elaborar proyecciones financieras y reportes de ejecución por rubro.'
    ]
  },
  {
    id: 'coord_enfermeria',
    nombre: 'Coordinador(a) de Enfermería',
    nivel: 'Táctico / Operativo',
    dependencia: 'Departamento de Enfermería',
    permisos: 'Programación de turnos, cobertura de ausentismo, seguridad del paciente y protocolos de cuidado.',
    objetivo: 'Garantizar la relación adecuada enfermera/paciente, continuidad del cuidado y prevención de eventos adversos.',
    funciones: [
      'Distribuir turnos de profesionales y auxiliares de enfermería en servicios 24/7.',
      'Gestionar novedades (incapacidades, vacaciones, ausentismo) sin afectar la seguridad.',
      'Monitorizar indicadores sensibles al cuidado de enfermería (caídas, UPP, flebitis).'
    ]
  },
  {
    id: 'jefe_th',
    nombre: 'Jefe de Talento Humano',
    nivel: 'Táctico',
    dependencia: 'Oficina de Talento Humano',
    permisos: 'Planta de personal, vinculación, bienestar laboral, evaluación de desempeño y clima organizacional.',
    objetivo: 'Contar con talento humano competente, suficiente y motivado bajo la normatividad laboral vigente.',
    funciones: [
      'Administrar la planta de cargos y modalidades de vinculación.',
      'Gestionar procesos de selección, inducción y reinducción institucional.',
      'Prevenir conflictos laborales y sobrecarga operativa.'
    ]
  },
  {
    id: 'coord_calidad',
    nombre: 'Coordinador(a) de Calidad y Seguridad',
    nivel: 'Táctico',
    dependencia: 'Oficina de Garantía de Calidad',
    permisos: 'SOGCS, habilitación (Res. 3100/2019), PAMEC, gestión de eventos adversos y planes PHVA.',
    objetivo: 'Mantener el cumplimiento de estándares de habilitación y reducir eventos adversos prevenibles.',
    funciones: [
      'Verificar condiciones de habilitación según Resolución 3100 de 2019.',
      'Investigar incidentes y eventos adversos mediante protocolos de análisis causal.',
      'Hacer seguimiento a los Planes de Mejoramiento bajo ciclo PHVA.'
    ]
  },
  {
    id: 'auditor_cuentas',
    nombre: 'Auditor(a) de Cuentas Médicas',
    nivel: 'Operativo',
    dependencia: 'Auditoría y Facturación',
    permisos: 'Revisión de soportes clínicos, respuesta a glosas (Res. 2284/2023) y conciliación con EPS.',
    objetivo: 'Minimizar la tasa de glosa definitiva y acelerar la radicación limpia de facturas.',
    funciones: [
      'Auditar historias clínicas y soportes de facturación antes de radicación.',
      'Sustentar respuestas a glosas y devoluciones dentro de los términos legales.',
      'Participar en mesas de conciliación de cartera con pagadores.'
    ]
  },
  {
    id: 'coord_contratacion',
    nombre: 'Coordinador(a) de Contratación',
    nivel: 'Táctico',
    dependencia: 'Oficina de Contratación y Mercadeo',
    permisos: 'Negociación de acuerdos de voluntades (Decreto 441/2022), tarifas y seguimiento contractual.',
    objetivo: 'Estructurar contratos equilibrados (Evento, Capitación, PGP) que cubran costos reales de producción.',
    funciones: [
      'Negociar notas técnicas y tarifas con EPS del régimen contributivo y subsidiado.',
      'Vigilar el cumplimiento de techos presupuestales y frecuencias de uso en PGP.',
      'Articular redes integrales e integradas de servicios de salud.'
    ]
  },
  {
    id: 'resp_planeacion',
    nombre: 'Responsable de Planeación y Proyectos',
    nivel: 'Táctico',
    dependencia: 'Oficina Asesora de Planeación',
    permisos: 'Formulación de proyectos (Marco Lógico), tablero de indicadores, DOFA y gestión de riesgos.',
    objetivo: 'Alinear los proyectos de inversión y el seguimiento de indicadores con las metas del Plan de Desarrollo.',
    funciones: [
      'Formular proyectos de inversión institucional bajo metodología de Marco Lógico.',
      'Consolidar el tablero de control gerencial y mapas de riesgos.',
      'Evaluar el impacto de las decisiones directivas en los indicadores clave.'
    ]
  }
];

const INITIAL_SERVICES = [
  { id: 'urg', nombre: 'Urgencias Adultos y Pediátricas', capacidad: 28, unidad: 'Camillas/Obs.', demandaDiaria: 112, ocupacion: 91, enfermeras: 8, auxiliares: 16, medicos: 9, costoMensual: 340, oportunidadMin: 44, metaOportunidad: 30, habilitado: true },
  { id: 'hosp', nombre: 'Hospitalización General', capacidad: 65, unidad: 'Camas', demandaDiaria: 54, ocupacion: 83, enfermeras: 10, auxiliares: 24, medicos: 8, costoMensual: 480, oportunidadMin: 20, metaOportunidad: 25, habilitado: true },
  { id: 'cext', nombre: 'Consulta Externa Especializada', capacidad: 16, unidad: 'Consultorios', demandaDiaria: 210, ocupacion: 78, enfermeras: 4, auxiliares: 8, medicos: 16, costoMensual: 290, oportunidadMin: 18, metaOportunidad: 20, habilitado: true },
  { id: 'mint', nombre: 'Medicina Interna', capacidad: 24, unidad: 'Camas', demandaDiaria: 21, ocupacion: 88, enfermeras: 5, auxiliares: 10, medicos: 6, costoMensual: 260, oportunidadMin: 22, metaOportunidad: 25, habilitado: true },
  { id: 'ped', nombre: 'Pediatría', capacidad: 18, unidad: 'Camas', demandaDiaria: 13, ocupacion: 72, enfermeras: 4, auxiliares: 8, medicos: 5, costoMensual: 210, oportunidadMin: 19, metaOportunidad: 20, habilitado: true },
  { id: 'cir', nombre: 'Cirugía y Quirófanos', capacidad: 4, unidad: 'Quirófanos', demandaDiaria: 14, ocupacion: 76, enfermeras: 5, auxiliares: 10, medicos: 9, costoMensual: 410, oportunidadMin: 25, metaOportunidad: 30, habilitado: true },
  { id: 'lab', nombre: 'Laboratorio Clínico', capacidad: 6, unidad: 'Estaciones', demandaDiaria: 320, ocupacion: 81, enfermeras: 1, auxiliares: 6, medicos: 5, costoMensual: 185, oportunidadMin: 35, metaOportunidad: 45, habilitado: true },
  { id: 'img', nombre: 'Imágenes Diagnósticas', capacidad: 4, unidad: 'Salas', demandaDiaria: 95, ocupacion: 74, enfermeras: 2, auxiliares: 4, medicos: 4, costoMensual: 220, oportunidadMin: 40, metaOportunidad: 45, habilitado: true },
  { id: 'mat', nombre: 'Atención Materno-Perinatal', capacidad: 20, unidad: 'Camas/Salas', demandaDiaria: 16, ocupacion: 80, enfermeras: 6, auxiliares: 12, medicos: 6, costoMensual: 295, oportunidadMin: 12, metaOportunidad: 15, habilitado: true },
  { id: 'pym', nombre: 'Promoción y Mantenimiento (PyMS)', capacidad: 8, unidad: 'Módulos RIAS', demandaDiaria: 145, ocupacion: 69, enfermeras: 5, auxiliares: 8, medicos: 4, costoMensual: 160, oportunidadMin: 15, metaOportunidad: 20, habilitado: true }
];

const INITIAL_BUDGET = [
  { id: 'th', rubro: 'Talento Humano y Nómina Asistencial', asignadoAnual: 19200, asignadoMes: 1600, ejecutadoMes: 1380, comprometido: 1490 },
  { id: 'ins', rubro: 'Insumos Médico-Quirúrgicos y Medicamentos', asignadoAnual: 7800, asignadoMes: 650, ejecutadoMes: 540, comprometido: 610 },
  { id: 'inf', rubro: 'Infraestructura, Dotación y Mantenimiento', asignadoAnual: 3000, asignadoMes: 250, ejecutadoMes: 145, comprometido: 180 },
  { id: 'sgen', rubro: 'Servicios Generales, Aseo, Vigilancia y TIC', asignadoAnual: 2400, asignadoMes: 200, ejecutadoMes: 165, comprometido: 185 },
  { id: 'inv', rubro: 'Inversión, Calidad y Proyectos Institucionales', asignadoAnual: 2160, asignadoMes: 180, ejecutadoMes: 65, comprometido: 90 }
];

const INITIAL_STAFF = [
  { id: 'EMP-01', nombre: 'Enf. Carolina Restrepo Montoya', cargo: 'Enfermera Jefe Urgencias', profesion: 'Enfermería', servicio: 'Urgencias Adultos y Pediátricas', vinculacion: 'Planta Temporal', salario: 5.4, turno: 'Mañana/Rotativo', estado: 'Activo', desempeno: 4.7 },
  { id: 'EMP-02', nombre: 'Enf. Andrés Felipe Gómez', cargo: 'Enfermero Profesional Hospitalización', profesion: 'Enfermería', servicio: 'Hospitalización General', vinculacion: 'Planta', salario: 5.6, turno: 'Tarde', estado: 'Activo', desempeno: 4.5 },
  { id: 'EMP-03', nombre: 'Enf. Paula Andrea Salgado', cargo: 'Enfermera Materno-Perinatal', profesion: 'Enfermería', servicio: 'Atención Materno-Perinatal', vinculacion: 'Planta', salario: 5.8, turno: 'Noche A', estado: 'Incapacidad (5 días)', desempeno: 4.8 },
  { id: 'EMP-04', nombre: 'Aux. Jorge Iván Cárdenas', cargo: 'Auxiliar de Enfermería Urgencias', profesion: 'Auxiliar Enfermería', servicio: 'Urgencias Adultos y Pediátricas', vinculacion: 'OPS / Contrato', salario: 2.6, turno: 'Noche B', estado: 'Ausentismo injustificado', desempeno: 3.4 },
  { id: 'EMP-05', nombre: 'Aux. Marisol Quintero Díaz', cargo: 'Auxiliar de Enfermería Medicina Interna', profesion: 'Auxiliar Enfermería', servicio: 'Medicina Interna', vinculacion: 'Planta', salario: 2.8, turno: 'Mañana', estado: 'Vacaciones', desempeno: 4.4 },
  { id: 'EMP-06', nombre: 'Dr. Héctor Fabio Valencia', cargo: 'Médico Especialista Medicina Interna', profesion: 'Medicina Interna', servicio: 'Medicina Interna', vinculacion: 'Planta', salario: 12.5, turno: 'Diurno', estado: 'Activo', desempeno: 4.6 },
  { id: 'EMP-07', nombre: 'Dra. Valentina Ortiz Pineda', cargo: 'Médica General Urgencias', profesion: 'Medicina General', servicio: 'Urgencias Adultos y Pediátricas', vinculacion: 'Planta Temporal', salario: 6.8, turno: 'Rotativo', estado: 'Activo', desempeno: 4.3 },
  { id: 'EMP-08', nombre: 'Bact. Diana Marcela Rincón', cargo: 'Bacterióloga Coordinadora', profesion: 'Bacteriología', servicio: 'Laboratorio Clínico', vinculacion: 'Planta', salario: 5.2, turno: 'Diurno', estado: 'Activo', desempeno: 4.9 },
  { id: 'EMP-09', nombre: 'Enf. Sandra Milena Tovar', cargo: 'Enfermera Líder PyMS y RIAS', profesion: 'Enfermería', servicio: 'Promoción y Mantenimiento (PyMS)', vinculacion: 'Planta', salario: 5.5, turno: 'Diurno', estado: 'Activo', desempeno: 4.7 },
  { id: 'EMP-10', nombre: 'Adm. Ricardo León Castaño', cargo: 'Líder de Facturación y Glosas', profesion: 'Administración en Salud', servicio: 'Consulta Externa Especializada', vinculacion: 'Planta', salario: 4.9, turno: 'Diurno', estado: 'Activo', desempeno: 4.2 }
];

const INITIAL_CONTRACTS = [
  {
    id: 'CTR-2026-01',
    eps: 'Nueva Salud Integral EPS (Simulada)',
    regimen: 'Subsidiado',
    modalidad: 'Capitación + RIAS',
    valorMensual: 1180,
    facturadoMes: 1180,
    radicado: 1180,
    glosaInicial: 42,
    glosaSustentada: 30,
    recaudado: 940,
    carteraVencida: 410,
    marcoLegal: 'Decreto 441 de 2022 - Nota técnica poblacional'
  },
  {
    id: 'CTR-2026-02',
    eps: 'Mutual Andina EPS (Simulada)',
    regimen: 'Contributivo',
    modalidad: 'Pago Global Prospectivo (PGP)',
    valorMensual: 960,
    facturadoMes: 960,
    radicado: 920,
    glosaInicial: 68,
    glosaSustentada: 25,
    recaudado: 750,
    carteraVencida: 320,
    marcoLegal: 'Decreto 441 de 2022 - Frecuencias y severidad'
  },
  {
    id: 'CTR-2026-03',
    eps: 'CoopVida Salud EPS (Simulada)',
    regimen: 'Subsidiado y Contributivo',
    modalidad: 'Pago por Evento (Tarifario SOAT/ISS + pacto)',
    valorMensual: 790,
    facturadoMes: 835,
    radicado: 790,
    glosaInicial: 115,
    glosaSustentada: 40,
    recaudado: 510,
    carteraVencida: 590,
    marcoLegal: 'Resolución 2284 de 2023 - Soportes de cobro'
  },
  {
    id: 'CTR-2026-04',
    eps: 'Secretaría Departamental de Salud (Población no asegurada / PIC)',
    regimen: 'Entidad Territorial',
    modalidad: 'Evento y Plan de Intervenciones Colectivas',
    valorMensual: 320,
    facturadoMes: 310,
    radicado: 310,
    glosaInicial: 18,
    glosaSustentada: 14,
    recaudado: 240,
    carteraVencida: 145,
    marcoLegal: 'Ley 715 de 2001 / Resolución 518 de 2015'
  }
];

const INITIAL_QUALITY = {
  tasaEventosAdversos: 2.8, // % por 100 egresos (meta < 2.0%)
  infeccionesIAAS: 1.9, // % (meta < 1.5%)
  caidasPacientes: 1.4, // por 1000 días estancia
  satisfaccionUsuario: 82.5, // % (meta >= 90%)
  adherenciaGuias: 84.0, // % (meta >= 92%)
  eventosReportados: [
    { id: 'EA-01', fecha: 'Día 1', servicio: 'Urgencias Adultos y Pediátricas', tipo: 'Evento Adverso Prevenible', descripcion: 'Caída de paciente adulto mayor sin barandas elevadas durante pico de sobredemanda nocturna.', causaRaiz: 'Sobrecarga asistencial por déficit de 2 auxiliares de enfermería en turno noche.', estado: 'En plan PHVA' },
    { id: 'EA-02', fecha: 'Día 1', servicio: 'Medicina Interna', tipo: 'Incidente sin daño', descripcion: 'Retraso de 50 minutos en administración de antibiótico intravenoso de segunda dosis.', causaRaiz: 'Falla de comunicación en entrega de turno y demora en despacho de farmacia.', estado: 'Investigado' }
  ],
  planesPHVA: [
    {
      id: 'PHVA-01',
      problema: 'Saturación y demora en Triage II/III de Urgencias (44 min vs. meta 30 min)',
      planear: 'Reorganizar flujo de consultorio de triage rápido y redistribuir 2 enfermeros de apoyo en horas pico.',
      hacer: 'Implementar protocolo de triage estructurado y habilitar área de observación rápida.',
      verificar: 'Medir diariamente el tiempo puerta-triage y puerta-médico en tablero de indicadores.',
      actuar: 'Estandarizar el modelo si la oportunidad baja de 30 minutos durante 2 semanas.',
      responsable: 'Coordinador(a) de Enfermería y Subgerente Científico',
      avance: 35
    }
  ]
};

const NORMATIVA_COLOMBIA = [
  {
    numero: 'Ley 100',
    anio: 1993,
    entidad: 'Congreso de la República',
    objeto: 'Crea el Sistema de Seguridad Social Integral y establece el Sistema General de Seguridad Social en Salud (SGSSS), regímenes contributivo y subsidiado, EPS, IPS y Empresas Sociales del Estado (E.S.E.).',
    tema: 'SGSSS y E.S.E.',
    articulos: 'Arts. 152–248 (Libro II Salud), Arts. 194–197 (Naturaleza jurídica de las E.S.E.)',
    estado: 'Modificada',
    modificaciones: 'Modificada parcialmente por Ley 1122 de 2007, Ley 1438 de 2011 y Ley Estatutaria 1751 de 2015.',
    fuente: 'SUIN-Juriscol / Diario Oficial 41.148',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Ley 266',
    anio: 1996,
    entidad: 'Congreso de la República',
    objeto: 'Reglamenta la profesión de Enfermería en Colombia, define su naturaleza, propósito, principios, entes rectores (ANEC, Tribunal Ético) y competencias en gestión del cuidado.',
    tema: 'Ejercicio de Enfermería',
    articulos: 'Arts. 1–24 (Definición, ámbito del ejercicio, dirección y gestión de servicios de enfermería)',
    estado: 'Vigente',
    modificaciones: 'Complementada en materia deontológica por la Ley 911 de 2004.',
    fuente: 'SUIN-Juriscol / Ministerio de Salud',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Ley 911',
    anio: 2004,
    entidad: 'Congreso de la República',
    objeto: 'Dicta disposiciones en materia de responsabilidad deontológica para el ejercicio de la profesión de Enfermería en Colombia y establece el régimen disciplinario.',
    tema: 'Ejercicio de Enfermería',
    articulos: 'Arts. 1–38 (Principios éticos, consentimiento informado, registros de enfermería, objeción de conciencia)',
    estado: 'Vigente',
    modificaciones: 'Sin derogatorias expresas.',
    fuente: 'SUIN-Juriscol / Diario Oficial 45.693',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Ley 1122',
    anio: 2007,
    entidad: 'Congreso de la República',
    objeto: 'Realiza ajustes al SGSSS en dirección, universalización, financiación, equilibrio entre actores, inspección, vigilancia y control (SuperSalud) y elección de gerentes de E.S.E.',
    tema: 'SGSSS y E.S.E.',
    articulos: 'Arts. 13 (Flujo de recursos), 28 (Gerentes de E.S.E.), 35–41 (IVC SuperSalud)',
    estado: 'Modificada',
    modificaciones: 'Modificada por Ley 1438 de 2011 y Ley 1949 de 2019.',
    fuente: 'SUIN-Juriscol / Diario Oficial 46.506',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Ley 1438',
    anio: 2011,
    entidad: 'Congreso de la República',
    objeto: 'Reforma el SGSSS orientándolo hacia la Atención Primaria en Salud (APS), redes integradas de servicios, portabilidad nacional, unificación del Plan de Beneficios y gestión por resultados.',
    tema: 'APS y Redes Integrales',
    articulos: 'Arts. 12–24 (APS), Arts. 60–64 (Redes Integradas), Art. 72 (Planes de gestión de E.S.E.)',
    estado: 'Vigente',
    modificaciones: 'Articulada con la Ley Estatutaria 1751 de 2015.',
    fuente: 'SUIN-Juriscol / Diario Oficial 47.957',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Ley Estatutaria 1751',
    anio: 2015,
    entidad: 'Congreso de la República',
    objeto: 'Regula el derecho fundamental a la salud (autónomo e irrenunciable), define sus elementos esenciales (disponibilidad, aceptabilidad, accesibilidad, calidad), prohibición de negación de urgencias y criterios de exclusión.',
    tema: 'Derecho Fundamental',
    articulos: 'Arts. 1–26 (Núcleo esencial del derecho, deberes del Estado, autonomía médica)',
    estado: 'Vigente',
    modificaciones: 'Revisada mediante Sentencia C-313 de 2014 de la Corte Constitucional.',
    fuente: 'SUIN-Juriscol / Diario Oficial 49.427',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Decreto 780',
    anio: 2016,
    entidad: 'Ministerio de Salud y Protección Social',
    objeto: 'Decreto Único Reglamentario del Sector Salud y Protección Social. Compila normas sobre afiliación, movilidad, portabilidad, SOGCS, contratación y administración de recursos.',
    tema: 'Reglamentación Sectorial',
    articulos: 'Parte 1 (Aseguramiento y afiliación), Parte 5 (Calidad SOGCS y contratación)',
    estado: 'Compilada',
    modificaciones: 'Actualizado periódicamente (incluye Decreto 441 de 2022 en materia de acuerdos de voluntades).',
    fuente: 'Ministerio de Salud / Función Pública',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Resolución 3100',
    anio: 2019,
    entidad: 'Ministerio de Salud y Protección Social',
    objeto: 'Define los procedimientos y condiciones de inscripción de los Prestadores de Servicios de Salud (IPS) y de habilitación de los servicios de salud (7 estándares de habilitación).',
    tema: 'Calidad y Habilitación',
    articulos: 'Estándares: Talento Humano, Infraestructura, Dotación, Medicamentos, Procesos Prioritarios, Historia Clínica, Interdependencia.',
    estado: 'Modificada',
    modificaciones: 'Modificada parcialmente por Resolución 544 de 2023 y Resolución 1138 de 2022.',
    fuente: 'Ministerio de Salud y Protección Social',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Decreto 441',
    anio: 2022,
    entidad: 'Ministerio de Salud y Protección Social',
    objeto: 'Sustituye el Capítulo 4 del Título 3 de la Parte 5 del Libro 2 del Decreto 780 de 2016, regulando los acuerdos de voluntades entre entidades responsables de pago (EPS) y prestadores (IPS).',
    tema: 'Contratación y Aseguramiento',
    articulos: 'Modalidades de pago (Evento, Capitación, PGP, Paquete), notas técnicas, indicadores de calidad y mecanismos de ajuste.',
    estado: 'Vigente',
    modificaciones: 'Compilado en el Decreto 780 de 2016.',
    fuente: 'Ministerio de Salud / Función Pública',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Resolución 2284',
    anio: 2023,
    entidad: 'Ministerio de Salud y Protección Social',
    objeto: 'Establece los soportes de cobro de la factura electrónica de venta en salud, el Manual Único de Devoluciones, Glosas y Respuestas y los tiempos perentorios de auditoría.',
    tema: 'Facturación y Glosas',
    articulos: 'Anexos técnicos de soportes de cobro y codificación unificada de glosas.',
    estado: 'Vigente',
    modificaciones: 'Reemplaza disposiciones previas de la Resolución 3047 de 2008 en materia de glosas y soportes.',
    fuente: 'Ministerio de Salud y Protección Social',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Resolución 1995',
    anio: 1999,
    entidad: 'Ministerio de Salud',
    objeto: 'Establece normas para el manejo de la Historia Clínica: obligatoriedad, características (integralidad, secuencialidad, racionalidad científica, disponibilidad, oportunidad), custodia y archivo.',
    tema: 'Sistemas de Información e HC',
    articulos: 'Arts. 1–20 (Diligenciamiento, apertura, custodia, acceso y comité de historias clínicas)',
    estado: 'Modificada',
    modificaciones: 'Articulada con Ley 2015 de 2020 (Historia Clínica Electrónica Interoperable) y Resolución 839 de 2017 (retención).',
    fuente: 'Ministerio de Salud y Protección Social',
    verificacion: 'Verificada en base normativa académica'
  },
  {
    numero: 'Proyecto de Ley 024 / Reforma Salud',
    anio: 2026,
    entidad: 'Congreso de la República',
    objeto: 'Iniciativa legislativa en trámite orientada al fortalecimiento de la red pública hospitalaria (E.S.E.), giro directo desde ADRES y reorganización territorial en CAPS.',
    tema: 'Reforma al SGSSS',
    articulos: 'Textos en debate legislativo sobre gobernanza territorial y formalización laboral.',
    estado: 'Proyecto normativo',
    modificaciones: 'En trámite legislativo — sujeto a aprobación parlamentaria y control constitucional.',
    fuente: 'Gaceta del Congreso / Seguimiento Legislativo',
    verificacion: 'Pendiente de validación final según trámite legislativo'
  }
];

const CURRICULUM_MODULES = [
  {
    id: 'mod1',
    codigo: 'MÓDULO I',
    titulo: 'Elementos y principios conceptuales de administración, gerencia y gestión',
    objetivo: 'Identificar conceptos, niveles de gestión (estratégico, táctico, operativo) y etapas del proceso administrativo aplicados a organizaciones de salud.',
    lecciones: [
      {
        titulo: '1. Administración, Gerencia y Gestión en Salud',
        contenido: 'La administración organiza racionalmente los recursos para alcanzar objetivos colectivos. La gerencia lidera la dirección estratégica y la toma de decisiones de alto impacto en la E.S.E., mientras que la gestión operacionaliza procesos asistenciales y administrativos con enfoque en resultados en salud.',
        aplicacionESE: 'En el Hospital Nueva Esperanza E.S.E., la Gerencia define el Plan de Desarrollo (estratégico), las Subgerencias coordinan presupuestos y servicios (táctico) y la Coordinación de Enfermería programa turnos diarios (operativo).'
      },
      {
        titulo: '2. Etapas del Proceso Administrativo: Planear, Organizar, Integrar, Dirigir y Controlar',
        contenido: 'Planeación (por valores, objetivos y procesos), Organización (estructura orgánica, manual de funciones y autoridad), Integración (dotación de talento humano e insumos), Dirección (liderazgo transformacional, comunicación asertiva y toma de decisiones) y Control (indicadores, auditoría y tableros de mando).',
        aplicacionESE: 'Cada decisión en la simulación exige justificación (Planeación), asignación de responsables (Organización), validación presupuestal (Integración) y medición en KPIs (Control).'
      }
    ],
    casoPractico: 'En Urgencias del Hospital Nueva Esperanza E.S.E., el tiempo de atención aumentó a 44 minutos y el personal reporta instrucciones contradictorias entre el médico de turno y la coordinación administrativa. Analice qué falla del proceso administrativo predomina.',
    quiz: [
      {
        pregunta: '¿Qué nivel de gestión corresponde principalmente a la programación de turnos de enfermería y verificación de carros de paro en un servicio clínico?',
        opciones: ['Nivel Estratégico', 'Nivel Táctico', 'Nivel Operativo', 'Nivel Legislativo'],
        correcta: 2,
        explicacion: 'El nivel operativo ejecuta las actividades cotidianas de prestación directa del cuidado con impacto inmediato en seguridad y oportunidad.'
      },
      {
        pregunta: 'Cuando un Gerente de E.S.E. alinea las metas anuales de reducción de mortalidad materna con el presupuesto por programas, está ejerciendo principalmente:',
        opciones: ['Planeación por objetivos y enfoque sistémico', 'Control punitivo posterior', 'Exclusivamente auditoría médica', 'Delegación sin seguimiento'],
        correcta: 0,
        explicacion: 'La planeación por objetivos con enfoque sistémico conecta las metas sanitarias con los recursos financieros y operativos necesarios.'
      }
    ]
  },
  {
    id: 'mod2',
    codigo: 'MÓDULO II',
    titulo: 'Marco normativo del Sistema General de Seguridad Social en Salud (SGSSS)',
    objetivo: 'Reconocer los fundamentos constitucionales, legales, financieros y operativos del SGSSS colombiano y el ejercicio profesional de Enfermería.',
    lecciones: [
      {
        titulo: '1. Derecho Fundamental a la Salud y Actores del SGSSS',
        contenido: 'La Ley Estatutaria 1751 de 2015 consagra la salud como derecho fundamental autónomo. Los actores incluyen Rectoría (MinSalud), Vigilancia (SuperSalud), Administración financiera (ADRES), Aseguramiento (EPS en regímenes contributivo y subsidiado) y Prestación (IPS públicas como las E.S.E. y privadas).',
        aplicacionESE: 'Ningún servicio de Urgencias del Hospital Nueva Esperanza puede exigir autorización previa ni pago anticipado para la atención inicial de urgencias.'
      },
      {
        titulo: '2. Modalidades de Contratación (Decreto 441/2022) y Facturación/Glosas (Res. 2284/2023)',
        contenido: 'Las IPS contratan mediante Pago por Evento (por actividad realizada), Capitación (suma fija por persona afiliada para baja complejidad/PyMS) y Pago Global Prospectivo - PGP (suma fija anticipada para un grupo de población y eventos pactados con gestión del riesgo). La Res. 2284 de 2023 estandariza soportes y respuesta a glosas.',
        aplicacionESE: 'El contrato PGP con Mutual Andina EPS exige controlar la frecuencia de uso y evitar glosas por historia clínica incompleta.'
      }
    ],
    casoPractico: 'CoopVida Salud EPS presenta glosas por $115 millones alegando falta de epicrisis y hojas de administración de medicamentos firmadas en hospitalización. ¿Qué norma regula los soportes válidos y tiempos de respuesta?',
    quiz: [
      {
        pregunta: '¿Qué modalidad de pago transfiere parcialmente el riesgo técnico de frecuencia y severidad a la IPS mediante una suma global anticipada para una población definida?',
        opciones: ['Pago por Evento puro', 'Pago Global Prospectivo (PGP)', 'Cuota moderadora', 'Reembolso de caja menor'],
        correcta: 1,
        explicacion: 'El Pago Global Prospectivo (PGP), regulado en el Decreto 441 de 2022, pacta un valor global anticipado asociado a una nota técnica poblacional.'
      },
      {
        pregunta: '¿Cuál ley establece la responsabilidad deontológica y ética del profesional de Enfermería en Colombia, incluyendo la calidad de los registros clínicos?',
        opciones: ['Ley 911 de 2004', 'Decreto 441 de 2022', 'Resolución 1995 de 1999', 'Ley 715 de 2001'],
        correcta: 0,
        explicacion: 'La Ley 911 de 2004 regula la responsabilidad deontológica en Enfermería y la veracidad, oportunidad y secuencialidad de los registros.'
      }
    ]
  },
  {
    id: 'mod3',
    codigo: 'MÓDULO III',
    titulo: 'Gestión de recursos: finanzas, presupuestos, talento humano y proyectos',
    objetivo: 'Aplicar herramientas de gestión presupuestal, dotación de talento humano, compras y metodología de Marco Lógico en salud.',
    lecciones: [
      {
        titulo: '1. Presupuesto Público en E.S.E. y Flujo de Caja',
        contenido: 'Las E.S.E. operan con presupuesto anual aprobado por Junta Directiva. Todo gasto requiere Certificado de Disponibilidad Presupuestal (CDP) y Registro Presupuestal (RP). El equilibrio depende del recaudo efectivo de cartera y el control de costos fijos (nómina).',
        aplicacionESE: 'Antes de contratar enfermeros adicionales o ampliar Urgencias, debe verificarse el saldo disponible en el rubro correspondiente.'
      },
      {
        titulo: '2. Gestión del Talento Humano y Metodología de Marco Lógico',
        contenido: 'El cálculo de dotación de enfermería considera complejidad, índice de ocupación y cobertura de novedades (vacaciones, incapacidades). Para proyectos de inversión se usa el Árbol de Problemas, Árbol de Objetivos y Matriz de Marco Lógico (Fin, Propósito, Componentes, Actividades).',
        aplicacionESE: 'Las incapacidades no cubiertas en Materno-Perinatal y Urgencias elevan directamente el riesgo de eventos adversos.'
      }
    ],
    casoPractico: 'El rubro de Inversión dispone de $180 millones mensuales y se requiere financiar un proyecto de telemonitoreo de gestantes de alto riesgo por $95 millones. Formule la lógica vertical del proyecto.',
    quiz: [
      {
        pregunta: 'En la Matriz de Marco Lógico, ¿qué nivel representa el impacto directo esperado al finalizar la ejecución del proyecto institucional?',
        opciones: ['Actividades', 'Propósito (Objetivo General)', 'Supuestos externos', 'Medios de verificación'],
        correcta: 1,
        explicacion: 'El Propósito describe el resultado directo que se logra una vez producidos los componentes del proyecto.'
      },
      {
        pregunta: '¿Qué consecuencia inmediata genera comprometer gastos de personal sin disponibilidad presupuestal suficiente en una E.S.E.?',
        opciones: ['Déficit presupuestal, riesgo fiscal y hallazgo disciplinario/fiscal', 'Aumento automático de la UPC', 'Condonación de cartera vencida', 'Ningún efecto operativo'],
        correcta: 0,
        explicacion: 'Ordenar gastos sin respaldo presupuestal viola el principio de legalidad del gasto público y compromete la sostenibilidad de la E.S.E.'
      }
    ]
  },
  {
    id: 'mod4',
    codigo: 'MÓDULO IV',
    titulo: 'Teorías y enfoques gerenciales aplicados en salud (Sistemas, Calidad y PHVA)',
    objetivo: 'Integrar la Teoría General de Sistemas, la gestión por procesos y el Ciclo PHVA en el mejoramiento continuo de la calidad.',
    lecciones: [
      {
        titulo: '1. Teoría General de Sistemas (TGS) y Enfoque Sistémico Hospitalario',
        contenido: 'Un hospital es un sistema abierto con Entradas (pacientes, talento humano, presupuesto, insumos), Procesos (atención clínica, apoyo diagnóstico, facturación), Salidas (egresos recuperados, indicadores, cuentas radicadas) y Retroalimentación (auditoría, satisfacción, eventos adversos).',
        aplicacionESE: 'Una falla en admisiones o historia clínica (entrada/proceso) genera glosas en facturación (salida) y reduce la liquidez para comprar insumos.'
      },
      {
        titulo: '2. Sistema Obligatorio de Garantía de Calidad (SOGCS) y Ciclo PHVA',
        contenido: 'El SOGCS comprende Habilitación (Res. 3100/2019), Auditoría para el Mejoramiento (PAMEC), Acreditación y Sistema de Información. El Ciclo PHVA (Planear, Hacer, Verificar, Actuar) estructura los planes de mejoramiento frente a hallazgos y eventos adversos.',
        aplicacionESE: 'Cada evento adverso registrado en el Hospital Nueva Esperanza debe traducirse en una acción correctiva verificable mediante PHVA.'
      }
    ],
    casoPractico: 'Tras analizar una caída en Urgencias, se identifica ausencia de valoración del riesgo de caídas (escala Downton) al ingreso. Diseñe el ciclo PHVA para cerrar la brecha.',
    quiz: [
      {
        pregunta: 'Dentro del Ciclo PHVA, ¿en qué fase se evalúan los indicadores de adherencia a la escala de valoración de riesgo de caídas tras su implementación piloto?',
        opciones: ['Planear', 'Hacer', 'Verificar', 'Descartar'],
        correcta: 2,
        explicacion: 'En la fase Verificar se miden y comparan los resultados obtenidos frente a las metas planeadas.'
      },
      {
        pregunta: 'Según la Teoría General de Sistemas, ¿cómo se clasifica el retraso en el pago de glosas por parte de las EPS que afecta la compra de medicamentos?',
        opciones: ['Interdependencia sistémica entre subsistema financiero y logístico-asistencial', 'Un fenómeno aislado sin relación operativa', 'Exclusivamente un problema de infraestructura física', 'Una mejora de liquidez'],
        correcta: 0,
        explicacion: 'Bajo el enfoque sistémico, todos los subsistemas hospitalarios son interdependientes; la iliquidez afecta el abastecimiento y la seguridad asistencial.'
      }
    ]
  }
];

const INITIAL_EVENTS = [
  {
    id: 'EVT-01',
    dia: 1,
    titulo: 'Saturación en Urgencias por Pico Respiratorio Estacional',
    prioridad: 'Alta',
    area: 'Urgencias Adultos y Pediátricas',
    descripcion: 'La ocupación de Urgencias alcanzó el 91% (meta <85%) con tiempos de espera de 44 minutos en Triage II/III y reporte de 1 caída prevenible.',
    opciones: [
      {
        id: 'opt1',
        texto: 'Habilitar módulo de expansión rápida (6 camillas) y contratar 2 enfermeros + 3 auxiliares temporales ($48M/mes)',
        costo: 48,
        rubroId: 'th',
        efecto: { ocupacionUrg: -14, oportunidadUrg: -16, eventosAdversos: -0.5, satisfaccion: +4.5 },
        resumenConsecuencia: 'Reducción significativa de congestión y mejora en oportunidad a 28 min; requiere respaldo presupuestal en Talento Humano.'
      },
      {
        id: 'opt2',
        texto: 'Reasignar turnos internos desde Consulta Externa y PyMS sin costo adicional ($0M)',
        costo: 0,
        rubroId: 'th',
        efecto: { ocupacionUrg: -6, oportunidadUrg: -7, eventosAdversos: +0.2, satisfaccion: -1.5 },
        resumenConsecuencia: 'Alivio parcial en Urgencias, pero genera fatiga laboral y demoras en programas de PyMS.'
      }
    ],
    resuelto: false
  },
  {
    id: 'EVT-02',
    dia: 4,
    titulo: 'Objeción y Glosas Masivas de CoopVida Salud EPS ($115M)',
    prioridad: 'Alta',
    area: 'Contratación y Auditoría de Cuentas',
    descripcion: 'CoopVida Salud EPS objetó $115M de facturación por evento alegando soportes clínicos incompletos según Resolución 2284 de 2023.',
    opciones: [
      {
        id: 'opt1',
        texto: 'Conformar mesa técnica de auditoría concurrente y radicar respuesta sustentada con soportes clínicos ($12M en apoyo auditoría)',
        costo: 12,
        rubroId: 'sgen',
        efecto: { glosaRecuperada: 75, carteraRecuperada: 95, satisfaccion: +1.0 },
        resumenConsecuencia: 'Se recuperan $75M de glosas inicialmente objetadas y se mejora el flujo de caja.'
      },
      {
        id: 'opt2',
        texto: 'Aceptar conciliación rápida con descuento del 45% para liquidez inmediata ($0M)',
        costo: 0,
        rubroId: 'sgen',
        efecto: { glosaRecuperada: 35, carteraRecuperada: 45, satisfaccion: 0 },
        resumenConsecuencia: 'Ingreso rápido de caja pero pérdida patrimonial definitiva de $52M para la E.S.E.'
      }
    ],
    resuelto: false
  },
  {
    id: 'EVT-03',
    dia: 9,
    titulo: 'Déficit Crítico de Enfermería en Atención Materno-Perinatal',
    prioridad: 'Crítica',
    area: 'Atención Materno-Perinatal / Talento Humano',
    descripcion: 'Incapacidad prolongada de enfermera líder y ausentismo en turno nocturno comprometen la vigilancia binomio madre-hijo.',
    opciones: [
      {
        id: 'opt1',
        texto: 'Autorizar reemplazo supernumerario calificado en enfermería obstétrica y reforzar ronda de seguridad ($24M/mes)',
        costo: 24,
        rubroId: 'th',
        efecto: { ocupacionUrg: 0, oportunidadUrg: -2, eventosAdversos: -0.6, satisfaccion: +3.0 },
        resumenConsecuencia: 'Se restablece la relación segura enfermera/paciente y se protegen los indicadores materno-perinatales.'
      },
      {
        id: 'opt2',
        texto: 'Recargar funciones en el personal presente mediante horas extras no planificadas ($14M/mes)',
        costo: 14,
        rubroId: 'th',
        efecto: { ocupacionUrg: 0, oportunidadUrg: 0, eventosAdversos: +0.4, satisfaccion: -2.0 },
        resumenConsecuencia: 'Aumenta el agotamiento del equipo de enfermería y el riesgo de error en medicación.'
      }
    ],
    resuelto: false
  },
  {
    id: 'EVT-04',
    dia: 16,
    titulo: 'Hallazgo Preventivo de Habilitación (Resolución 3100/2019)',
    prioridad: 'Media',
    area: 'Calidad, Infraestructura y Dotación',
    descripcion: 'Autoevaluación de estándares identifica mantenimiento preventivo vencido en 3 monitores multiparámetros y señalización incompleta en rutas de evacuación.',
    opciones: [
      {
        id: 'opt1',
        texto: 'Ejecutar plan inmediato de mantenimiento biomédico certificado y adecuación física ($32M)',
        costo: 32,
        rubroId: 'inf',
        efecto: { ocupacionUrg: 0, oportunidadUrg: -1, eventosAdversos: -0.4, satisfaccion: +2.5 },
        resumenConsecuencia: 'Cumplimiento del 100% en estándares de dotación e infraestructura de la Res. 3100/2019.'
      },
      {
        id: 'opt2',
        texto: 'Postergar mantenimiento biomédico para el próximo trimestre ($0M)',
        costo: 0,
        rubroId: 'inf',
        efecto: { ocupacionUrg: 0, oportunidadUrg: +3, eventosAdversos: +0.5, satisfaccion: -3.0 },
        resumenConsecuencia: 'Riesgo de cierre preventivo de camillas y deterioro de seguridad del paciente.'
      }
    ],
    resuelto: false
  }
];

const COMMITTEES_LIST = [
  { id: 'com-ger', nombre: 'Comité de Gerencia y Dirección Estratégica', frecuencia: 'Semanal', integrantes: 'Gerente, Subgerentes, Dir. Financiero, Resp. Planeación', temaBase: 'Análisis integral de ocupación, equilibrio presupuestal y priorización de contingencias.' },
  { id: 'com-cal', nombre: 'Comité de Garantía de Calidad (SOGCS)', frecuencia: 'Quincenal', integrantes: 'Coord. Calidad, Subgerente Científico, Coord. Enfermería', temaBase: 'Seguimiento a estándares de habilitación Res. 3100/2019 y planes PHVA.' },
  { id: 'com-seg', nombre: 'Comité de Seguridad del Paciente', frecuencia: 'Mensual / Extraordinario', integrantes: 'Coord. Calidad, Coord. Enfermería, Líderes de Servicio, Farmacia', temaBase: 'Análisis causal de eventos adversos (caídas, IAAS, medicación) y barreras de seguridad.' },
  { id: 'com-fin', nombre: 'Comité Financiero y de Sostenibilidad', frecuencia: 'Quincenal', integrantes: 'Gerente, Dir. Financiero, Subgerente Administrativo, Auditoría', temaBase: 'Ejecución presupuestal, flujo de caja, recaudo de cartera y control de costos.' },
  { id: 'com-com', nombre: 'Comité de Compras y Suministros', frecuencia: 'Semanal', integrantes: 'Subgerente Administrativo, Dir. Financiero, Almacén, Farmacia', temaBase: 'Prevención de desabastecimiento médico-quirúrgico y contratación transparente.' },
  { id: 'com-ctr', nombre: 'Comité de Contratación y Glosas', frecuencia: 'Quincenal', integrantes: 'Coord. Contratación, Auditor de Cuentas, Dir. Financiero', temaBase: 'Revisión de notas técnicas (Decreto 441/2022) y conciliación de glosas (Res. 2284/2023).' },
  { id: 'com-th', nombre: 'Comité de Talento Humano y Bienestar', frecuencia: 'Mensual', integrantes: 'Jefe Talento Humano, Coord. Enfermería, Subgerente Administrativo', temaBase: 'Cobertura de turnos, ausentismo, clima laboral y capacitación continua.' },
  { id: 'com-enf', nombre: 'Comité de Coordinación de Enfermería', frecuencia: 'Semanal', integrantes: 'Coord. Enfermería, Enfermeros Jefes de Servicio, Calidad', temaBase: 'Relación enfermera/paciente, adherencia a protocolos de cuidado y entrega de turno.' }
];

const INITIAL_STATE = {
  institucion: {
    nombre: 'HOSPITAL UNIVERSITARIO NUEVA ESPERANZA E.S.E.',
    naturaleza: 'Empresa Social del Estado — Entidad pública descentralizada del orden departamental con personería jurídica, patrimonio propio y autonomía administrativa (Ley 100 de 1993, Art. 194).',
    complejidad: 'Mediana Complejidad (Nivel II)',
    poblacionReferencia: 85000,
    mision: 'Brindar servicios de salud de mediana complejidad con calidad, humanización, seguridad del paciente y responsabilidad social a la población de referencia, articulando la docencia universitaria y la sostenibilidad institucional.',
    vision: 'Ser reconocida al 2030 como la Empresa Social del Estado líder en gestión clínica, innovación asistencial, seguridad del paciente y eficiencia financiera en la región.'
  },
  tiempo: {
    dia: 1,
    semana: 1,
    fase: 'Día 1: Diagnóstico Inicial Institucional'
  },
  kpis: {
    satisfaccionUsuario: 82.5,
    tasaEventosAdversos: 2.8,
    carteraRecuperadaPct: 68.0,
    cumplimientoNormativo: 88.0
  },
  servicios: INITIAL_SERVICES,
  presupuesto: INITIAL_BUDGET,
  personal: INITIAL_STAFF,
  contratos: INITIAL_CONTRACTS,
  calidad: INITIAL_QUALITY,
  acontecimientos: INITIAL_EVENTS,
  proyectos: [
    {
      id: 'PRY-01',
      nombre: 'Fortalecimiento de Telemonitoreo Materno-Perinatal y Ruta RIAS',
      problemaCentral: 'Alta incidencia de complicaciones hipertensivas y demoras en captación oportuna de gestantes en zona rural dispersa.',
      causas: 'Limitado acceso a consulta especializada oportuna; ausencia de seguimiento remoto de signos de alarma.',
      efectos: 'Incremento de urgencias obstétricas complejas y mayor estancia hospitalaria.',
      fin: 'Contribuir a la reducción de la morbilidad materna extrema en los 85.000 habitantes del área de influencia.',
      proposito: 'Implementar un sistema integral de seguimiento y teleorientación materno-perinatal articulado a la RIAS.',
      componentes: '1. Plataforma de teleorientación enfermería-obstetricia; 2. Kits de automonitoreo domiciliario; 3. Protocolos de referencia rápida.',
      actividades: 'Adquisición de equipos, capacitación a 12 enfermeros y articulación con EPS.',
      indicador: '85% de gestantes de alto riesgo con seguimiento semanal documentado.',
      medioVerificacion: 'Registros de historia clínica electrónica e informe mensual de PyMS.',
      supuestos: 'Conectividad móvil básica en cabeceras corregimentales y adherencia de las gestantes.',
      presupuestoEstimado: 85,
      responsable: 'Coordinación de Enfermería y Planeación',
      avance: 40,
      aprobado: true
    }
  ],
  actas: [
    {
      id: 'ACTA-001',
      comite: 'Comité de Gerencia y Dirección Estratégica',
      fecha: 'Mes 1 - Día 1',
      participantes: 'Gerente E.S.E., Subgerente Científico, Subgerente Administrativo, Dir. Financiero, Coord. Enfermería',
      diagnostico: 'Se instala la sesión mensual de gerencia. Se identifica ocupación crítica en Urgencias (91%), oportunidad de 44 minutos y cartera vencida relevante en contratación por evento.',
      decisiones: 'Priorizar plan de descongestión de Urgencias, auditar glosas de CoopVida Salud EPS y cubrir novedades de enfermería en Materno-Perinatal.',
      compromisos: 'Presentar propuesta presupuestal y ajuste de turnos en la primera semana.',
      responsable: 'Gerencia y Equipo Directivo',
      fechaSeguimiento: 'Mes 1 - Día 7'
    }
  ],
  documentos: [
    {
      id: 'DOC-001',
      tipo: 'Diagnóstico Situacional Inicial E.S.E.',
      titulo: 'Línea Base Gerencial — Hospital Universitario Nueva Esperanza E.S.E.',
      fecha: 'Mes 1 - Día 1',
      version: 'v1.0',
      autor: 'Equipo Directivo (Simulación)',
      contenido: 'Institución de mediana complejidad para 85.000 habitantes. Presupuesto mensual aprobado: $2.880 millones. Principales alertas: Ocupación de Urgencias al 91%, tasa de eventos adversos en 2.8% y cartera vencida acumulada de $1.465 millones.'
    }
  ],
  decisionesHistorial: [
    {
      id: 'DEC-000',
      dia: 1,
      cargo: 'Sistema Institucional',
      modulo: 'Apertura de Simulación',
      accion: 'Inicio del escenario: Gerenciar el Hospital Universitario Nueva Esperanza E.S.E. durante 1 mes.',
      justificacion: 'Establecimiento de línea base operativa, financiera, asistencial y normativa.',
      impacto: 'Estado inicial cargado con 10 servicios, presupuesto de $2.880M/mes y planta activa.'
    }
  ],
  progresoAcademico: {
    modulosCompletados: [],
    calificaciones: [
      { id: 'EVAL-BASE', actividad: 'Diagnóstico Inicial de Competencias Gerenciales', nota: 4.0, criterio: 'Comprensión preliminar del entorno E.S.E.' }
    ],
    equiposDocente: [
      { id: 'EQ-01', nombre: 'Equipo Alpha — Enfermería Gerencial', integrantes: 'Laura M., Carlos R., Sofía V., Julián P.', rolAsignado: 'Gerencia y Coordinación de Enfermería', notaRubrica: 4.5, estado: 'En Semana 2' },
      { id: 'EQ-02', nombre: 'Equipo Beta — Gestión Hospitalaria', integrantes: 'Daniela T., Mateo G., Valentina S.', rolAsignado: 'Dirección Financiera y Calidad', notaRubrica: 4.2, estado: 'En Semana 1' }
    ]
  }
};

// ============================================================================
// UTILIDAD PARA LLAMAR A GEMINI API (TUTOR INTELIGENTE CONTEXTUALIZADO)
// ============================================================================
async function callGeminiTutor(userPrompt, systemContext) {
  const apiKey =
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) ||
    '';
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: userPrompt }] }],
    systemInstruction: {
      parts: [{ text: systemContext }]
    }
  };

  let delay = 1000;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      throw new Error('Respuesta vacía del modelo');
    } catch (err) {
      if (attempt === 3) {
        return 'No fue posible conectar con el servicio de IA en este momento. Como guía metodológica: verifica siempre la disponibilidad presupuestal por rubro antes de comprometer gastos, sustenta tus decisiones con la Resolución 3100 de 2019 (habilitación), el Decreto 441 de 2022 (contratación) o la Resolución 2284 de 2023 (glosas), y documenta el impacto esperado en indicadores de calidad y oportunidad.';
      }
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
}

// ============================================================================
// COMPONENTE PRINCIPAL DE LA APLICACIÓN
// ============================================================================
export default function App() {
  // Autenticación y Perfil de Sesión
  const [fbUser, setFbUser] = useState(null);
  const [sessionProfile, setSessionProfile] = useState(null); // { nombre, modalidad: 'Estudiante Individual' | 'Equipo Colaborativo' | 'Docente', codigoCurso }
  const [loginName, setLoginName] = useState('Est. Camila Andrea Ortiz');
  const [loginModalidad, setLoginModalidad] = useState('Estudiante Individual');
  const [loginCurso, setLoginCurso] = useState('ENF-402 · Administración y Gerencia en Salud');

  // Estado Institucional Persistente
  const [simState, setSimState] = useState(INITIAL_STATE);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedRole, setSelectedRole] = useState(ROLES_ESE[0]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Notificaciones / Toast (Sin alert() ni confirm())
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'info') => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast((prev) => (prev && Date.now() - prev.id >= 3900 ? null : prev)), 4000);
  };

  // Tutor IA Contextualizado (Drawer lateral)
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorMessages, setTutorMessages] = useState([
    {
      role: 'assistant',
      text: 'Bienvenido(a) a GESTIÓN SALUD 360°. Soy tu Tutor Académico y Gerencial IA. Analizo en tiempo real el estado del Hospital Universitario Nueva Esperanza E.S.E. (presupuesto, ocupación, talento humano, contratos y calidad) para ayudarte a interpretar indicadores, fundamentar decisiones en normatividad colombiana y estructurar documentos. ¿Qué situación deseas analizar hoy?'
    }
  ]);

  // Modal de Flujo de Decisión de 10 Pasos (Intervención Mayor)
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardData, setWizardData] = useState({
    tipoIntervencion: 'Ampliación de Capacidad Instalada en Urgencias (+8 camillas y equipo asistencial)',
    necesidad: 'Ocupación del 91% en Urgencias con tiempo de espera de 44 minutos (meta <30 min) y riesgo de eventos adversos.',
    analisisDemanda: '112 consultas diarias en urgencias para población de 85.000 habitantes; pico respiratorio incrementa demanda en 18%.',
    infraestructura: 'Área anexa de observación rápida disponible; requiere adecuación de redes de oxígeno y monitores ($45M en Infraestructura).',
    personalRequerido: '2 Enfermeros Profesionales y 4 Auxiliares de Enfermería adicionales ($65M/mes en Talento Humano).',
    costoTotal: 110,
    rubroPrincipal: 'th',
    normatividad: 'Resolución 3100 de 2019 (Estándares de Infraestructura, Dotación y Talento Humano) y Ley 1751 de 2015 (Atención de urgencias).',
    planImplementacion: 'Semana 1: Adecuación física y vinculación; Semana 2: Inducción y apertura de 8 camillas; Semana 3-4: Monitoreo de oportunidad.',
    justificacionGerencial: ''
  });

  // Inicialización de Firebase Auth
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        // Continúa en modo memoria si Auth no está disponible
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setFbUser(u));
    return () => unsub();
  }, []);

  // Sincronización con Firestore (Ruta estricta /artifacts/{appId}/users/{userId}/simulaciones)
  useEffect(() => {
    if (!db || !fbUser) return;
    const docRef = doc(db, 'artifacts', appId, 'users', fbUser.uid, 'simulaciones', 'hospital_nueva_esperanza');
    const unsub = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.data();
          if (remote && remote.institucion) {
            setSimState((prev) => ({ ...prev, ...remote }));
          }
        }
      },
      () => {
        // Error callback controlado para evitar fallos silenciosos
      }
    );
    return () => unsub();
  }, [fbUser]);

  // Guardar estado actualizado en Firestore + bitácora
  const persistState = async (newState, auditEntry = null) => {
    const finalState = auditEntry
      ? {
          ...newState,
          decisionesHistorial: [auditEntry, ...newState.decisionesHistorial]
        }
      : newState;

    setSimState(finalState);

    if (db && fbUser) {
      try {
        const docRef = doc(db, 'artifacts', appId, 'users', fbUser.uid, 'simulaciones', 'hospital_nueva_esperanza');
        await setDoc(docRef, finalState, { merge: true });
        if (auditEntry) {
          const auditCol = collection(db, 'artifacts', appId, 'users', fbUser.uid, 'bitacora_auditoria');
          await addDoc(auditCol, { ...auditEntry, timestamp: serverTimestamp() });
        }
      } catch (e) {
        // Mantiene estado en memoria sin interrumpir la experiencia
      }
    }
  };

  // ============================================================================
  // CÁLCULOS DE INDICADORES EN TIEMPO REAL (COHERENCIA SISTÉMICA)
  // ============================================================================
  const metrics = useMemo(() => {
    const totalAsignadoMes = simState.presupuesto.reduce((acc, r) => acc + r.asignadoMes, 0);
    const totalEjecutadoMes = simState.presupuesto.reduce((acc, r) => acc + r.ejecutadoMes, 0);
    const totalDisponibleMes = totalAsignadoMes - totalEjecutadoMes;
    const ejecucionPct = totalAsignadoMes > 0 ? ((totalEjecutadoMes / totalAsignadoMes) * 100).toFixed(1) : 0;

    const ocupacionPromedio = (
      simState.servicios.reduce((acc, s) => acc + s.ocupacion, 0) / simState.servicios.length
    ).toFixed(1);

    const urgencias = simState.servicios.find((s) => s.id === 'urg') || simState.servicios[0];
    const totalRecaudado = simState.contratos.reduce((acc, c) => acc + c.recaudado, 0);
    const totalFacturado = simState.contratos.reduce((acc, c) => acc + c.facturadoMes, 0);
    const totalCarteraVencida = simState.contratos.reduce((acc, c) => acc + c.carteraVencida, 0);
    const totalGlosaNeta = simState.contratos.reduce((acc, c) => acc + (c.glosaInicial - c.glosaSustentada), 0);

    const novedadesActivas = simState.personal.filter((p) => p.estado !== 'Activo').length;

    return {
      totalAsignadoMes,
      totalEjecutadoMes,
      totalDisponibleMes,
      ejecucionPct,
      ocupacionPromedio,
      oportunidadUrgencias: urgencias.oportunidadMin,
      ocupacionUrgencias: urgencias.ocupacion,
      totalRecaudado,
      totalFacturado,
      totalCarteraVencida,
      totalGlosaNeta,
      novedadesActivas
    };
  }, [simState]);

  // ============================================================================
  // MOTOR DE TIEMPO INSTITUCIONAL (AVANZAR DÍA / SEMANA / REINICIAR)
  // ============================================================================
  const advanceTime = (daysToAdd) => {
    const nextDay = Math.min(30, simState.tiempo.dia + daysToAdd);
    const nextWeek = Math.min(4, Math.ceil(nextDay / 7));

    const phaseMap = {
      1: 'Semana 1: Reunión de gerencia, diagnóstico y priorización',
      2: 'Semana 2: Gestión presupuestal, talento humano y contratación',
      3: 'Semana 3: Seguimiento de procesos, auditoría y calidad PHVA',
      4: 'Semana 4: Cierre mensual, evaluación e informe gerencial'
    };

    // Impacto dinámico coherente al avanzar el tiempo
    const urg = simState.servicios.find((s) => s.id === 'urg');
    const isSaturated = urg && urg.ocupacion > 85;
    const hasStaffGap = simState.personal.some((p) => p.estado !== 'Activo');

    const updatedServices = simState.servicios.map((s) => {
      if (s.id === 'urg' && isSaturated) {
        return {
          ...s,
          ocupacion: Math.min(99, s.ocupacion + 2),
          oportunidadMin: Math.min(65, s.oportunidadMin + 3)
        };
      }
      return s;
    });

    const updatedQuality = {
      ...simState.calidad,
      tasaEventosAdversos: Number(
        Math.min(5.5, simState.calidad.tasaEventosAdversos + (hasStaffGap || isSaturated ? 0.15 : -0.05)).toFixed(2)
      ),
      satisfaccionUsuario: Number(
        Math.max(60, Math.min(98, simState.kpis.satisfaccionUsuario + (isSaturated ? -1.2 : 0.4))).toFixed(1)
      )
    };

    const nextState = {
      ...simState,
      tiempo: {
        dia: nextDay,
        semana: nextWeek,
        fase: nextDay === 30 ? 'Día 30: Cierre Gerencial Mensual Completado' : phaseMap[nextWeek]
      },
      servicios: updatedServices,
      calidad: updatedQuality,
      kpis: {
        ...simState.kpis,
        tasaEventosAdversos: updatedQuality.tasaEventosAdversos,
        satisfaccionUsuario: updatedQuality.satisfaccionUsuario
      }
    };

    persistState(nextState, {
      id: `DEC-${Date.now()}`,
      dia: nextDay,
      cargo: selectedRole.nombre,
      modulo: 'Motor de Tiempo Institucional',
      accion: `Avance de tiempo a Día ${nextDay} (Semana ${nextWeek}).`,
      justificacion: 'Seguimiento evolutivo de indicadores operativos, financieros y asistenciales.',
      impacto: isSaturated
        ? 'Alerta: La ocupación >85% en Urgencias incrementó tiempos de espera y riesgo de eventos adversos.'
        : 'Operación institucional estable dentro de parámetros controlados.'
    });

    showToast(`Simulación avanzada al Día ${nextDay} (Semana ${nextWeek})`, 'success');
  };

  const resetSimulation = () => {
    const preservedHistory = [
      {
        id: `DEC-RST-${Date.now()}`,
        dia: 1,
        cargo: selectedRole.nombre,
        modulo: 'Control de Escenario',
        accion: 'Reinicio controlado del escenario mensual conservando bitácora histórica.',
        justificacion: 'Nueva iteración de entrenamiento gerencial en el Hospital Nueva Esperanza E.S.E.',
        impacto: 'Indicadores y presupuesto restaurados a línea base.'
      },
      ...simState.decisionesHistorial
    ];

    persistState({
      ...INITIAL_STATE,
      decisionesHistorial: preservedHistory,
      progresoAcademico: simState.progresoAcademico
    });
    showToast('Escenario reiniciado conservando el historial de auditoría.', 'info');
  };

  // ============================================================================
  // EJECUCIÓN DEL FLUJO DE DECISIÓN DE 10 PASOS
  // ============================================================================
  const executeWizardDecision = () => {
    if (!wizardData.justificacionGerencial || wizardData.justificacionGerencial.trim().length < 20) {
      showToast('Debes redactar una justificación gerencial y normativa sólida (mínimo 20 caracteres).', 'error');
      return;
    }

    const rubro = simState.presupuesto.find((r) => r.id === wizardData.rubroPrincipal);
    const disponibleRubro = rubro ? rubro.asignadoMes - rubro.ejecutadoMes : 0;

    if (wizardData.costoTotal > disponibleRubro) {
      showToast(
        `Bloqueo presupuestal: El costo ($${wizardData.costoTotal}M) supera el saldo disponible en ${rubro?.rubro} ($${disponibleRubro}M). Realiza primero un traslado presupuestal.`,
        'error'
      );
      return;
    }

    const updatedBudget = simState.presupuesto.map((r) =>
      r.id === wizardData.rubroPrincipal
        ? { ...r, ejecutadoMes: r.ejecutadoMes + wizardData.costoTotal, comprometido: r.comprometido + wizardData.costoTotal }
        : r
    );

    const updatedServices = simState.servicios.map((s) =>
      s.id === 'urg'
        ? {
            ...s,
            capacidad: s.capacidad + 8,
            ocupacion: Math.max(68, s.ocupacion - 16),
            oportunidadMin: Math.max(22, s.oportunidadMin - 18),
            enfermeras: s.enfermeras + 2,
            auxiliares: s.auxiliares + 4
          }
        : s
    );

    const updatedQuality = {
      ...simState.calidad,
      tasaEventosAdversos: Number(Math.max(1.2, simState.calidad.tasaEventosAdversos - 0.7).toFixed(2)),
      satisfaccionUsuario: Number(Math.min(96, simState.kpis.satisfaccionUsuario + 5.5).toFixed(1))
    };

    const nextState = {
      ...simState,
      presupuesto: updatedBudget,
      servicios: updatedServices,
      calidad: updatedQuality,
      kpis: {
        ...simState.kpis,
        tasaEventosAdversos: updatedQuality.tasaEventosAdversos,
        satisfaccionUsuario: updatedQuality.satisfaccionUsuario
      }
    };

    persistState(nextState, {
      id: `DEC-${Date.now()}`,
      dia: simState.tiempo.dia,
      cargo: selectedRole.nombre,
      modulo: 'Intervención Estratégica (10 Pasos)',
      accion: `Ejecutada: ${wizardData.tipoIntervencion} ($${wizardData.costoTotal}M).`,
      justificacion: wizardData.justificacionGerencial,
      impacto: 'Capacidad Urgencias +8 camillas, ocupación reducida en 16%, oportunidad mejorada en 18 min y reducción de eventos adversos.'
    });

    setWizardOpen(false);
    setWizardStep(1);
    showToast('Intervención ejecutada con respaldo presupuestal y normativo.', 'success');
  };

  // ============================================================================
  // ENVÍO DE CONSULTA AL TUTOR IA CONTEXTUALIZADO
  // ============================================================================
  const handleSendTutor = async (customPrompt = null) => {
    const question = customPrompt || tutorInput.trim();
    if (!question) return;

    setTutorMessages((prev) => [...prev, { role: 'user', text: question }]);
    if (!customPrompt) setTutorInput('');
    setTutorLoading(true);

    const systemContext = `
Eres el Tutor Inteligente Contextualizado de "GESTIÓN SALUD 360°", laboratorio virtual universitario de administración y gerencia en salud para estudiantes de Enfermería y docentes en Colombia.
CONTEXTO ACTUAL DE LA SIMULACIÓN EN VIVO:
- Institución: ${simState.institucion.nombre} (Mediana complejidad, 85.000 habitantes).
- Cargo asumido por el usuario: ${selectedRole.nombre} (${selectedRole.nivel}).
- Tiempo institucional: Día ${simState.tiempo.dia}, Semana ${simState.tiempo.semana} (${simState.tiempo.fase}).
- Módulo activo en pantalla: ${activeTab.toUpperCase()}.
- Presupuesto mensual: Asignado $${metrics.totalAsignadoMes}M | Ejecutado $${metrics.totalEjecutadoMes}M (${metrics.ejecucionPct}%) | Disponible $${metrics.totalDisponibleMes}M.
- Indicadores críticos: Ocupación Urgencias ${metrics.ocupacionUrgencias}% (Oportunidad: ${metrics.oportunidadUrgencias} min, meta <30 min), Tasa Eventos Adversos ${simState.calidad.tasaEventosAdversos}%, Satisfacción Usuario ${simState.kpis.satisfaccionUsuario}%, Cartera vencida total $${metrics.totalCarteraVencida}M, Novedades de personal activas: ${metrics.novedadesActivas}.

REGLAS ESTRICTAS:
1. Responde en español académico, claro, estructurado y aplicado a enfermería y gerencia hospitalaria colombiana.
2. Interpreta los datos reales de la simulación proporcionados arriba.
3. Cita únicamente normatividad colombiana verificada (Ley 100/1993, Ley 266/1996, Ley 911/2004, Ley 1438/2011, Ley Estatutaria 1751/2015, Decreto 780/2016, Resolución 3100/2019, Decreto 441/2022, Resolución 2284/2023, Resolución 1995/1999). Nunca inventes normas.
4. NUNCA afirmes que modificas presupuestos, notas o registros directamente; orienta al estudiante para que ejecute la decisión en los módulos correspondientes.
`;

    const reply = await callGeminiTutor(question, systemContext);
    setTutorMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    setTutorLoading(false);
  };

  // ============================================================================
  // PANTALLA DE INGRESO INSTITUCIONAL (ACCESO INMEDIATO)
  // ============================================================================
  if (!sessionProfile) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white text-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
          {/* Panel Izquierdo Institucional */}
          <div className="lg:col-span-6 bg-gradient-to-br from-blue-900 via-blue-800 to-emerald-800 text-white p-8 flex flex-col justify-between">
            <div>
              <div className="mb-5 flex items-center gap-3 bg-white/95 text-slate-900 px-4 py-2.5 rounded-xl w-fit shadow-sm">
                <img
                  src="/logo-universidad.png"
                  alt="Logo Universidad"
                  className="h-12 w-auto object-contain"
                  onError={(e) => {
                    if (e.currentTarget.parentElement) {
                      e.currentTarget.parentElement.style.display = 'none';
                    }
                  }}
                />
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-emerald-200 text-xs font-semibold tracking-wide mb-6">
                <ShieldCheck className="w-4 h-4" />
                ENTORNO DE SIMULACIÓN EDUCATIVA · COLOMBIA
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                GESTIÓN SALUD <span className="text-emerald-300">360°</span>
              </h1>
              <p className="mt-3 text-blue-100 text-base leading-relaxed">
                Laboratorio virtual de administración, gestión y gerencia del Sistema General de Seguridad Social en Salud (SGSSS).
              </p>

              <div className="mt-8 space-y-4 text-sm text-blue-50">
                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Hospital Universitario Nueva Esperanza E.S.E.</p>
                    <p className="text-blue-200 text-xs">Institución ficticia de mediana complejidad (85.000 habitantes) con 10 servicios clínicos y presupuesto dinámico.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Stethoscope className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Diseñado para Enfermería y Ciencias de la Salud</p>
                    <p className="text-blue-200 text-xs">Asume 10 cargos directivos, gestiona turnos, presupuesto, contratación (Decreto 441/2022), calidad PHVA y Marco Lógico.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Tutor Inteligente Contextualizado (IA)</p>
                    <p className="text-blue-200 text-xs">Acompañamiento pedagógico basado en indicadores reales de tu simulación y normatividad colombiana verificada.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/15 text-xs text-blue-200 flex items-center justify-between">
              <span>Datos 100% ficticios con fines académicos</span>
              <span className="font-mono">v1.0 · SGSSS</span>
            </div>
          </div>

          {/* Panel Derecho de Ingreso */}
          <div className="lg:col-span-6 p-8 flex flex-col justify-center bg-slate-50">
            <h2 className="text-2xl font-bold text-slate-900">Ingreso al Laboratorio Virtual</h2>
            <p className="text-sm text-slate-600 mt-1">
              Selecciona tu modalidad académica e inicia la simulación gerencial mensual.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Nombre del Estudiante, Equipo o Docente
                </label>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="Ej. Est. Laura Sofía Gómez"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Modalidad de Participación
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {['Estudiante Individual', 'Equipo Colaborativo', 'Docente'].map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setLoginModalidad(mod)}
                      className={`p-2.5 rounded-lg border text-xs font-semibold text-center transition ${
                        loginModalidad === mod
                          ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {mod}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Asignatura / Cohorte Universitaria
                </label>
                <input
                  type="text"
                  value={loginCurso}
                  onChange={(e) => setLoginCurso(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Cargo Inicial en la E.S.E.
                </label>
                <select
                  value={selectedRole.id}
                  onChange={(e) => {
                    const found = ROLES_ESE.find((r) => r.id === e.target.value);
                    if (found) setSelectedRole(found);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {ROLES_ESE.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.nombre} ({role.nivel})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!loginName.trim()) return;
                  setSessionProfile({
                    nombre: loginName.trim(),
                    modalidad: loginModalidad,
                    curso: loginCurso.trim()
                  });
                  if (loginModalidad === 'Docente') {
                    setActiveTab('docente');
                  }
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-700 to-emerald-600 hover:from-blue-800 hover:to-emerald-700 text-white font-semibold text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Ingresar al Hospital Universitario Nueva Esperanza E.S.E.
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // NAVEGACIÓN PRINCIPAL DE LOS 11 MÓDULOS CONECTADOS
  // ============================================================================
  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard y Organigrama', icon: LayoutDashboard, badge: `Día ${simState.tiempo.dia}` },
    { id: 'finanzas', label: 'Finanzas y Presupuesto', icon: Wallet, badge: `$${metrics.totalDisponibleMes}M` },
    { id: 'talento', label: 'Talento Humano y Turnos', icon: Users, badge: metrics.novedadesActivas > 0 ? `${metrics.novedadesActivas} nov.` : null },
    { id: 'contratacion', label: 'Contratación y Glosas (SGSSS)', icon: Briefcase },
    { id: 'calidad', label: 'Calidad, Seguridad y PHVA', icon: HeartPulse, badge: `${simState.calidad.tasaEventosAdversos}%` },
    { id: 'proyectos', label: 'Proyectos (Marco Lógico)', icon: FolderKanban },
    { id: 'comites', label: 'Comités y Actas', icon: MessageSquare },
    { id: 'documentos', label: 'Documentos Administrativos', icon: FileText },
    { id: 'academia', label: 'Aula Virtual (4 Módulos)', icon: GraduationCap },
    { id: 'normativa', label: 'Centro Normativo Colombia', icon: Scale },
    { id: 'docente', label: sessionProfile.modalidad === 'Docente' ? 'Panel Docente y Rúbricas' : 'Mi Desempeño y Evaluación', icon: Award }
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col">
      {/* Banner Superior de Entorno Educativo */}
      <div className="bg-blue-950 text-blue-100 text-xs px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-blue-900">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
            SIMULACIÓN EDUCATIVA
          </span>
          <span className="font-medium truncate">{simState.institucion.nombre} · 85.000 hab.</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-blue-300">{simState.tiempo.fase}</span>
          <span className="font-mono text-emerald-300">
            {sessionProfile.nombre} ({sessionProfile.modalidad})
          </span>
          <button
            onClick={() => setSessionProfile(null)}
            className="underline text-blue-300 hover:text-white cursor-pointer"
          >
            Cambiar perfil
          </button>
        </div>
      </div>

      {/* Toast Flotante */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-xl shadow-xl border flex items-start gap-3 text-sm transition-all ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-900'
              : toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-blue-50 border-blue-300 text-blue-900'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1">{toast.msg}</div>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Principal */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <img
                src="/logo-universidad.png"
                alt="Logo Universidad"
                className="h-9 w-auto object-contain rounded-lg bg-white p-0.5 border border-slate-200"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 to-emerald-600 flex items-center justify-center text-white font-bold shadow-xs">
                360°
              </div>
              <div>
                <h1 className="font-extrabold text-slate-900 text-base sm:text-lg leading-none">
                  GESTIÓN SALUD <span className="text-emerald-600">360°</span>
                </h1>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Laboratorio Virtual de Gerencia en Salud · Colombia
                </p>
              </div>
            </div>
          </div>

          {/* Selector de Cargo Activo + Controles de Simulación */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden md:flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
              <UserCheck className="w-4 h-4 text-blue-700" />
              <select
                value={selectedRole.id}
                onChange={(e) => {
                  const r = ROLES_ESE.find((item) => item.id === e.target.value);
                  if (r) {
                    setSelectedRole(r);
                    showToast(`Rol asumido: ${r.nombre}`, 'info');
                  }
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {ROLES_ESE.map((r) => (
                  <option key={r.id} value={r.id}>
                    Cargo: {r.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => advanceTime(1)}
              className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Avanzar 1 día institucional"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>+1 Día</span>
            </button>

            <button
              onClick={() => advanceTime(7)}
              className="hidden sm:flex px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold items-center gap-1.5 shadow-xs cursor-pointer"
              title="Avanzar 1 semana institucional"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>+1 Semana</span>
            </button>

            <button
              onClick={() => setWizardOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Decisión 10 Pasos</span>
              <span className="sm:hidden">10 Pasos</span>
            </button>

            <button
              onClick={() => setTutorOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Tutor IA</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenedor Principal: Sidebar + Área de Trabajo */}
      <div className="flex-1 flex relative">
        {/* Sidebar Lateral */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 block w-72 shadow-2xl' : 'hidden'
          } lg:block lg:w-68 bg-white border-r border-slate-200 shrink-0 overflow-y-auto`}
        >
          <div className="p-3 border-b border-slate-100 flex items-center justify-between lg:hidden">
            <span className="font-bold text-sm text-slate-900">Módulos del Laboratorio</span>
            <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 text-slate-500">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Buscador rápido */}
          <div className="p-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Filtrar módulos o temas..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <nav className="px-2 pb-4 space-y-1">
            {NAV_ITEMS.filter((item) =>
              item.label.toLowerCase().includes(globalSearch.toLowerCase())
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-300' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Tarjeta Resumen del Cargo Actual */}
          <div className="m-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-900">Cargo Activo</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-semibold">
                {selectedRole.nivel}
              </span>
            </div>
            <p className="font-semibold text-slate-800">{selectedRole.nombre}</p>
            <p className="text-slate-600 leading-relaxed text-[11px]">{selectedRole.objetivo}</p>
            <button
              onClick={resetSimulation}
              className="w-full mt-2 py-1.5 px-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Reiniciar Mes (Conservar Bitácora)
            </button>
          </div>
        </aside>

        {/* Área Principal de Contenido */}
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden max-w-full">
          {activeTab === 'dashboard' && (
            <DashboardModule
              simState={simState}
              metrics={metrics}
              selectedRole={selectedRole}
              setSelectedRole={setSelectedRole}
              persistState={persistState}
              showToast={showToast}
              setActiveTab={setActiveTab}
              openWizard={() => setWizardOpen(true)}
            />
          )}

          {activeTab === 'finanzas' && (
            <FinanceModule
              simState={simState}
              metrics={metrics}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'talento' && (
            <HumanResourcesModule
              simState={simState}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'contratacion' && (
            <ContractingModule
              simState={simState}
              metrics={metrics}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'calidad' && (
            <QualityModule
              simState={simState}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'proyectos' && (
            <ProjectsModule
              simState={simState}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'comites' && (
            <CommitteesModule
              simState={simState}
              metrics={metrics}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'documentos' && (
            <DocumentsModule
              simState={simState}
              metrics={metrics}
              selectedRole={selectedRole}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'academia' && (
            <AcademyModule
              simState={simState}
              sessionProfile={sessionProfile}
              persistState={persistState}
              showToast={showToast}
            />
          )}

          {activeTab === 'normativa' && <NormativeCenterModule />}

          {activeTab === 'docente' && (
            <TeacherStudentPanelModule
              simState={simState}
              metrics={metrics}
              sessionProfile={sessionProfile}
              persistState={persistState}
              showToast={showToast}
              resetSimulation={resetSimulation}
            />
          )}
        </main>
      </div>

      {/* ========================================================================
          MODAL: FLUJO DE DECISIÓN GERENCIAL DE 10 PASOS
      ======================================================================== */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
                  Protocolo de Decisión Estructurada · 10 Pasos
                </span>
                <h3 className="text-lg font-bold">Intervención Gerencial Mayor en la E.S.E.</h3>
              </div>
              <button onClick={() => setWizardOpen(false)} className="text-blue-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Barra de Progreso 10 Pasos */}
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
                <span>Paso {wizardStep} de 10</span>
                <span>
                  {[
                    '1. Identificar necesidad',
                    '2. Analizar demanda',
                    '3. Revisar infraestructura',
                    '4. Evaluar personal',
                    '5. Calcular costos',
                    '6. Verificar presupuesto',
                    '7. Validar normatividad',
                    '8. Plan implementación',
                    '9. Ejecutar con justificación',
                    '10. Proyectar KPIs'
                  ][wizardStep - 1]}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${wizardStep * 10}%` }}
                />
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm">
              {wizardStep === 1 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 1: Identificación de la Necesidad Institucional
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Define el problema prioritario detectado en el Hospital Universitario Nueva Esperanza E.S.E.
                  </p>
                  <textarea
                    rows={3}
                    value={wizardData.necesidad}
                    onChange={(e) => setWizardData({ ...wizardData, necesidad: e.target.value })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 2 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 2: Análisis de Demanda y Capacidad Instalada
                  </label>
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 mb-3">
                    Datos en tiempo real: Urgencias presenta {metrics.ocupacionUrgencias}% de ocupación y {metrics.oportunidadUrgencias} min de oportunidad (meta &lt; 30 min).
                  </div>
                  <textarea
                    rows={3}
                    value={wizardData.analisisDemanda}
                    onChange={(e) => setWizardData({ ...wizardData, analisisDemanda: e.target.value })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 3 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 3: Revisión de Infraestructura y Dotación Biomédica
                  </label>
                  <textarea
                    rows={3}
                    value={wizardData.infraestructura}
                    onChange={(e) => setWizardData({ ...wizardData, infraestructura: e.target.value })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 4 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 4: Evaluación de Disponibilidad de Talento Humano
                  </label>
                  <textarea
                    rows={3}
                    value={wizardData.personalRequerido}
                    onChange={(e) => setWizardData({ ...wizardData, personalRequerido: e.target.value })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 5 && (
                <div className="space-y-3">
                  <label className="block font-bold text-slate-800">
                    Paso 5: Cálculo de Costos Estimados (Millones COP)
                  </label>
                  <input
                    type="number"
                    value={wizardData.costoTotal}
                    onChange={(e) => setWizardData({ ...wizardData, costoTotal: Number(e.target.value) })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm font-mono"
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Rubro Presupuestal a Afectar</label>
                    <select
                      value={wizardData.rubroPrincipal}
                      onChange={(e) => setWizardData({ ...wizardData, rubroPrincipal: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                    >
                      {simState.presupuesto.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.rubro} (Disponible: ${r.asignadoMes - r.ejecutadoMes}M)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {wizardStep === 6 && (
                <div>
                  <h4 className="font-bold text-slate-800 mb-2">Paso 6: Validación Automática de Disponibilidad Presupuestal</h4>
                  {(() => {
                    const r = simState.presupuesto.find((item) => item.id === wizardData.rubroPrincipal);
                    const disp = r ? r.asignadoMes - r.ejecutadoMes : 0;
                    const ok = wizardData.costoTotal <= disp;
                    return (
                      <div className={`p-4 rounded-xl border ${ok ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'}`}>
                        <p className="font-bold">
                          {ok ? 'Certificado de Disponibilidad Viable' : 'Insuficiencia Presupuestal Detectada'}
                        </p>
                        <p className="text-xs mt-1">
                          Rubro: <strong>{r?.rubro}</strong> · Saldo disponible: <strong>${disp}M</strong> · Costo requerido: <strong>${wizardData.costoTotal}M</strong>.
                        </p>
                        {!ok && (
                          <p className="text-xs mt-2 font-semibold">
                            Debes reducir el costo o realizar primero un traslado presupuestal en el módulo de Finanzas.
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {wizardStep === 7 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 7: Verificación de Requisitos Normativos Colombianos
                  </label>
                  <textarea
                    rows={3}
                    value={wizardData.normatividad}
                    onChange={(e) => setWizardData({ ...wizardData, normatividad: e.target.value })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 8 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 8: Plan de Implementación y Cronograma Operativo
                  </label>
                  <textarea
                    rows={3}
                    value={wizardData.planImplementacion}
                    onChange={(e) => setWizardData({ ...wizardData, planImplementacion: e.target.value })}
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 9 && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Paso 9: Justificación Gerencial Obligatoria para Firma de Acto Administrativo
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Sustenta técnicamente por qué esta decisión mejora la calidad, oportunidad y sostenibilidad de la E.S.E.
                  </p>
                  <textarea
                    rows={4}
                    value={wizardData.justificacionGerencial}
                    onChange={(e) => setWizardData({ ...wizardData, justificacionGerencial: e.target.value })}
                    placeholder="Ej. Considerando la ocupación del 91% en Urgencias y en cumplimiento de la Ley 1751 de 2015 y Resolución 3100 de 2019..."
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              )}

              {wizardStep === 10 && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-800">Paso 10: Proyección de Impacto en Indicadores Institucionales</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="text-slate-600">Ocupación Urgencias</p>
                      <p className="text-lg font-bold text-emerald-700">-16% estimado</p>
                    </div>
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                      <p className="text-slate-600">Oportunidad Atención</p>
                      <p className="text-lg font-bold text-blue-700">-18 minutos</p>
                    </div>
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                      <p className="text-slate-600">Seguridad Paciente</p>
                      <p className="text-lg font-bold text-indigo-700">-0.7% eventos adv.</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    Al confirmar, la decisión quedará registrada en la bitácora de auditoría bajo el cargo <strong>{selectedRole.nombre}</strong>.
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => Math.max(1, s - 1))}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              {wizardStep < 10 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => Math.min(10, s + 1))}
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Siguiente Paso
                </button>
              ) : (
                <button
                  type="button"
                  onClick={executeWizardDecision}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  Ejecutar Decisión Gerencial
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          DRAWER LATERAL: TUTOR INTELIGENTE CONTEXTUALIZADO (GEMINI API)
      ======================================================================== */}
      {tutorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="bg-gradient-to-r from-indigo-900 to-blue-800 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-emerald-300" />
                <div>
                  <h3 className="font-bold text-sm">Tutor Inteligente Contextualizado</h3>
                  <p className="text-[11px] text-indigo-200">
                    Contexto: {selectedRole.nombre} · Día {simState.tiempo.dia}
                  </p>
                </div>
              </div>
              <button onClick={() => setTutorOpen(false)} className="text-indigo-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sugerencias rápidas contextualizadas */}
            <div className="p-2.5 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap gap-1.5">
              {[
                'Analiza los indicadores críticos actuales de la E.S.E.',
                '¿Cómo aplicar la Res. 2284/2023 a las glosas actuales?',
                'Ayúdame a redactar una justificación gerencial para Urgencias'
              ].map((sug, i) => (
                <button
                  key={i}
                  onClick={() => handleSendTutor(sug)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-100 transition cursor-pointer text-left"
                >
                  {sug}
                </button>
              ))}
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50">
              {tutorMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-blue-700 text-white ml-8'
                      : 'bg-white border border-slate-200 text-slate-800 mr-6 shadow-2xs'
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {tutorLoading && (
                <div className="p-3 rounded-2xl bg-white border border-slate-200 text-xs text-indigo-700 mr-8 animate-pulse">
                  Analizando indicadores de la E.S.E. y marco normativo colombiano...
                </div>
              )}
            </div>

            <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendTutor()}
                placeholder="Consulta sobre indicadores, normas o decisiones..."
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              <button
                onClick={() => handleSendTutor()}
                disabled={tutorLoading}
                className="p-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MÓDULO 1: DASHBOARD INSTITUCIONAL, ACONTECIMIENTOS Y ORGANIGRAMA
// ============================================================================
function DashboardModule({
  simState,
  metrics,
  selectedRole,
  setSelectedRole,
  persistState,
  showToast,
  setActiveTab,
  openWizard
}) {
  const [selectedOrgRole, setSelectedOrgRole] = useState(selectedRole);

  const handleResolveEvent = (eventObj, optionObj) => {
    const rubro = simState.presupuesto.find((r) => r.id === optionObj.rubroId);
    const disponible = rubro ? rubro.asignadoMes - rubro.ejecutadoMes : 0;

    if (optionObj.costo > disponible) {
      showToast(
        `Presupuesto insuficiente en ${rubro?.rubro}. Requieres $${optionObj.costo}M y hay $${disponible}M disponibles.`,
        'error'
      );
      return;
    }

    const updatedBudget = simState.presupuesto.map((r) =>
      r.id === optionObj.rubroId ? { ...r, ejecutadoMes: r.ejecutadoMes + optionObj.costo } : r
    );

    const updatedServices = simState.servicios.map((s) =>
      s.id === 'urg'
        ? {
            ...s,
            ocupacion: Math.max(60, Math.min(99, s.ocupacion + (optionObj.efecto.ocupacionUrg || 0))),
            oportunidadMin: Math.max(15, s.oportunidadMin + (optionObj.efecto.oportunidadUrg || 0))
          }
        : s
    );

    const updatedContracts = simState.contratos.map((c) =>
      c.id === 'CTR-2026-03' && optionObj.efecto.glosaRecuperada
        ? {
            ...c,
            glosaSustentada: c.glosaSustentada + optionObj.efecto.glosaRecuperada,
            recaudado: c.recaudado + (optionObj.efecto.carteraRecuperada || 0),
            carteraVencida: Math.max(0, c.carteraVencida - (optionObj.efecto.carteraRecuperada || 0))
          }
        : c
    );

    const updatedQuality = {
      ...simState.calidad,
      tasaEventosAdversos: Number(
        Math.max(1.0, simState.calidad.tasaEventosAdversos + (optionObj.efecto.eventosAdversos || 0)).toFixed(2)
      ),
      satisfaccionUsuario: Number(
        Math.min(98, Math.max(60, simState.kpis.satisfaccionUsuario + (optionObj.efecto.satisfaccion || 0))).toFixed(1)
      )
    };

    const updatedEvents = simState.acontecimientos.map((ev) =>
      ev.id === eventObj.id ? { ...ev, resuelto: true, opcionElegida: optionObj.texto } : ev
    );

    persistState(
      {
        ...simState,
        presupuesto: updatedBudget,
        servicios: updatedServices,
        contratos: updatedContracts,
        calidad: updatedQuality,
        acontecimientos: updatedEvents,
        kpis: {
          ...simState.kpis,
          tasaEventosAdversos: updatedQuality.tasaEventosAdversos,
          satisfaccionUsuario: updatedQuality.satisfaccionUsuario
        }
      },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Acontecimientos Dinámicos',
        accion: `Atendido: ${eventObj.titulo} -> ${optionObj.texto}`,
        justificacion: `Intervención oportuna ante contingencia en ${eventObj.area} con costo de $${optionObj.costo}M.`,
        impacto: optionObj.resumenConsecuencia
      }
    );

    showToast('Decisión aplicada. Los indicadores y el presupuesto fueron actualizados.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Encabezado de Institución y Cronograma */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
              {simState.institucion.complejidad}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              Población: 85.000 habitantes
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
              Día {simState.tiempo.dia} · Semana {simState.tiempo.semana}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
            {simState.institucion.nombre}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">{simState.institucion.mision}</p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={openWizard}
            className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
            Ejecutar Decisión 10 Pasos
          </button>
          <button
            onClick={() => setActiveTab('comites')}
            className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            Convocar Comité
          </button>
        </div>
      </div>

      {/* Línea de Tiempo de las 4 Semanas de Simulación */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { sem: 1, titulo: 'Semana 1: Diagnóstico y Priorización', desc: 'Revisión presupuestal, planta de personal y Comité de Gerencia.' },
          { sem: 2, titulo: 'Semana 2: Recursos y Contratación', desc: 'Ajustes de turnos, glosas EPS (Res. 2284/2023) y contingencias.' },
          { sem: 3, titulo: 'Semana 3: Calidad, Auditoría y PHVA', desc: 'Seguridad del paciente, habilitación Res. 3100 y procesos.' },
          { sem: 4, titulo: 'Semana 4: Cierre e Informe Gerencial', desc: 'Evaluación mensual de KPIs y Plan de Mejoramiento.' }
        ].map((item) => {
          const isCurrent = simState.tiempo.semana === item.sem;
          const isPast = simState.tiempo.semana > item.sem;
          return (
            <div
              key={item.sem}
              className={`p-3.5 rounded-xl border transition ${
                isCurrent
                  ? 'bg-blue-50 border-blue-400 shadow-2xs'
                  : isPast
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-white border-slate-200 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={isCurrent ? 'text-blue-800' : isPast ? 'text-emerald-700' : 'text-slate-600'}>
                  {item.titulo}
                </span>
                {isPast && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Tarjetas de KPIs en Tiempo Real */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Ejecución Presupuestal"
          value={`${metrics.ejecucionPct}%`}
          subtitle={`Disponible: $${metrics.totalDisponibleMes}M`}
          status={Number(metrics.ejecucionPct) > 95 ? 'danger' : 'good'}
          icon={DollarSign}
        />
        <KpiCard
          title="Ocupación Urgencias"
          value={`${metrics.ocupacionUrgencias}%`}
          subtitle="Meta institucional: < 85%"
          status={metrics.ocupacionUrgencias > 85 ? 'danger' : 'good'}
          icon={Activity}
        />
        <KpiCard
          title="Oportunidad Urgencias"
          value={`${metrics.oportunidadUrgencias} min`}
          subtitle="Meta Triage II/III: ≤ 30 min"
          status={metrics.oportunidadUrgencias > 30 ? 'warning' : 'good'}
          icon={Clock}
        />
        <KpiCard
          title="Eventos Adversos"
          value={`${simState.calidad.tasaEventosAdversos}%`}
          subtitle="Meta seguridad: < 2.0%"
          status={simState.calidad.tasaEventosAdversos > 2.0 ? 'danger' : 'good'}
          icon={ShieldAlert}
        />
        <KpiCard
          title="Cartera Vencida EPS"
          value={`$${metrics.totalCarteraVencida}M`}
          subtitle={`Glosa neta: $${metrics.totalGlosaNeta}M`}
          status={metrics.totalCarteraVencida > 1200 ? 'warning' : 'good'}
          icon={Briefcase}
        />
        <KpiCard
          title="Satisfacción Usuario"
          value={`${simState.kpis.satisfaccionUsuario}%`}
          subtitle="Meta SIAU: ≥ 90%"
          status={simState.kpis.satisfaccionUsuario < 88 ? 'warning' : 'good'}
          icon={HeartPulse}
        />
      </div>

      {/* Acontecimientos Dinámicos Coherentes con el Estado */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Sistema de Acontecimientos Dinámicos y Contingencias Institucionales
            </h3>
            <p className="text-xs text-slate-500">
              Situaciones generadas según la ocupación, rotación de personal y cartera de la E.S.E. Cada intervención modifica el presupuesto y los indicadores.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {simState.acontecimientos.map((ev) => (
            <div
              key={ev.id}
              className={`p-4 rounded-xl border ${
                ev.resuelto ? 'bg-slate-50 border-slate-200' : 'bg-amber-50/40 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  {ev.area} · Día {ev.dia}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    ev.resuelto
                      ? 'bg-emerald-100 text-emerald-800'
                      : ev.prioridad === 'Crítica'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {ev.resuelto ? 'Gestionado' : `Prioridad ${ev.prioridad}`}
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">{ev.titulo}</h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ev.descripcion}</p>

              {!ev.resuelto ? (
                <div className="mt-3 space-y-2">
                  {ev.opciones.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => handleResolveEvent(ev, opt)}
                      className="w-full text-left p-2.5 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-400 transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                        <span>{opt.texto}</span>
                        <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] shrink-0">
                          ${opt.costo}M
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{opt.resumenConsecuencia}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  <strong>Decisión ejecutada:</strong> {ev.opcionElegida}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tabla de Capacidad Instalada y 10 Servicios Asistenciales */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">
          Capacidad Instalada y Producción de los 10 Servicios Asistenciales
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Interconexión entre capacidad física, demanda diaria, dotación de enfermería/medicina y costo operativo mensual.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <th className="py-2.5 px-3">Servicio Asistencial</th>
                <th className="py-2.5 px-3">Capacidad</th>
                <th className="py-2.5 px-3">Demanda/Día</th>
                <th className="py-2.5 px-3">Ocupación</th>
                <th className="py-2.5 px-3">Dotación (Enf / Aux / Méd)</th>
                <th className="py-2.5 px-3">Oportunidad</th>
                <th className="py-2.5 px-3">Costo/Mes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {simState.servicios.map((srv) => (
                <tr key={srv.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{srv.nombre}</td>
                  <td className="py-2.5 px-3">
                    {srv.capacidad} {srv.unidad}
                  </td>
                  <td className="py-2.5 px-3">{srv.demandaDiaria} pac.</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        srv.ocupacion > 85
                          ? 'bg-red-100 text-red-800'
                          : srv.ocupacion > 78
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {srv.ocupacion}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono">
                    {srv.enfermeras} Enf · {srv.auxiliares} Aux · {srv.medicos} Méd
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={srv.oportunidadMin > srv.metaOportunidad ? 'text-red-700 font-bold' : 'text-slate-700'}>
                      {srv.oportunidadMin} min
                    </span>{' '}
                    <span className="text-slate-400">(meta ≤{srv.metaOportunidad})</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold">${srv.costoMensual}M</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Organigrama Interactivo y Manual de Funciones */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Network className="w-5 h-5 text-blue-700" />
              Organigrama Jerárquico Interactivo y Manual de Funciones (10 Cargos Asumibles)
            </h3>
            <p className="text-xs text-slate-500">
              Selecciona cualquier cargo directivo o táctico para consultar sus responsabilidades y asumirlo en la simulación.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Estructura Jerárquica Visual */}
          <div className="lg:col-span-7 space-y-3">
            <div className="p-3 rounded-xl bg-blue-950 text-white text-center text-xs font-bold">
              JUNTA DIRECTIVA E.S.E. (Gobernación / Dirección Territorial / Estamentos Científicos y Usuarios)
            </div>
            <div className="flex justify-center">
              <button
                onClick={() => setSelectedOrgRole(ROLES_ESE[0])}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  selectedOrgRole.id === 'gerente'
                    ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                    : 'bg-blue-50 text-blue-900 border-blue-200 hover:bg-blue-100'
                }`}
              >
                {ROLES_ESE[0].nombre} (Nivel Estratégico)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-slate-200">
              {ROLES_ESE.slice(1).map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedOrgRole(role)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                    selectedOrgRole.id === role.id
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-bold leading-snug">{role.nombre}</div>
                  <div className={`text-[10px] mt-0.5 ${selectedOrgRole.id === role.id ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {role.dependencia}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Ficha de Manual de Funciones */}
          <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold">
                  {selectedOrgRole.nivel}
                </span>
                <span className="text-[11px] text-slate-500">{selectedOrgRole.dependencia}</span>
              </div>
              <h4 className="font-extrabold text-slate-900 text-base mt-2">{selectedOrgRole.nombre}</h4>
              <p className="text-xs text-slate-600 mt-1">
                <strong>Objetivo del cargo:</strong> {selectedOrgRole.objetivo}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                <strong>Permisos en laboratorio:</strong> {selectedOrgRole.permisos}
              </p>

              <div className="mt-3">
                <p className="text-xs font-bold text-slate-800 mb-1">Funciones Esenciales:</p>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {selectedOrgRole.funciones.map((fn, i) => (
                    <li key={i}>{fn}</li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedRole(selectedOrgRole);
                showToast(`Has asumido el cargo de ${selectedOrgRole.nombre}.`, 'success');
              }}
              className="mt-4 w-full py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              Asumir este Cargo en la Simulación
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, status, icon: Icon }) {
  const colors = {
    good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-red-50 text-red-700 border-red-200'
  };
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{title}</span>
        <div className={`p-1.5 rounded-lg border ${colors[status]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-2">
        <div className="text-2xl font-extrabold text-slate-900">{value}</div>
        <div className="text-[11px] text-slate-500 mt-0.5">{subtitle}</div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 2: GESTIÓN FINANCIERA Y PRESUPUESTAL
// ============================================================================
function FinanceModule({ simState, metrics, selectedRole, persistState, showToast }) {
  const [expenseRubro, setExpenseRubro] = useState(simState.presupuesto[0].id);
  const [expenseConcept, setExpenseConcept] = useState('');
  const [expenseAmount, setExpenseAmount] = useState(25);

  const [fromRubro, setFromRubro] = useState('inv');
  const [toRubro, setToRubro] = useState('th');
  const [transferAmount, setTransferAmount] = useState(30);

  const handleRegisterExpense = (e) => {
    e.preventDefault();
    const target = simState.presupuesto.find((r) => r.id === expenseRubro);
    const available = target ? target.asignadoMes - target.ejecutadoMes : 0;

    if (!expenseConcept.trim()) {
      showToast('Indica el concepto y soporte del gasto (CDP/RP).', 'error');
      return;
    }
    if (expenseAmount <= 0 || expenseAmount > available) {
      showToast(
        `Gasto rechazado: El monto ($${expenseAmount}M) excede la disponibilidad presupuestal de $${available}M en ${target?.rubro}.`,
        'error'
      );
      return;
    }

    const updated = simState.presupuesto.map((r) =>
      r.id === expenseRubro
        ? { ...r, ejecutadoMes: r.ejecutadoMes + Number(expenseAmount), comprometido: r.comprometido + Number(expenseAmount) }
        : r
    );

    persistState(
      { ...simState, presupuesto: updated },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Gestión Financiera',
        accion: `Registro de gasto por $${expenseAmount}M en ${target.rubro}.`,
        justificacion: expenseConcept,
        impacto: `Nuevo saldo disponible en rubro: $${available - expenseAmount}M.`
      }
    );

    setExpenseConcept('');
    showToast('Gasto registrado con validación de disponibilidad presupuestal.', 'success');
  };

  const handleBudgetTransfer = (e) => {
    e.preventDefault();
    if (fromRubro === toRubro) {
      showToast('Selecciona rubros de origen y destino diferentes.', 'error');
      return;
    }
    const source = simState.presupuesto.find((r) => r.id === fromRubro);
    const available = source ? source.asignadoMes - source.ejecutadoMes : 0;

    if (transferAmount <= 0 || transferAmount > available) {
      showToast(`No es posible trasladar $${transferAmount}M: saldo libre en origen es $${available}M.`, 'error');
      return;
    }

    const updated = simState.presupuesto.map((r) => {
      if (r.id === fromRubro) return { ...r, asignadoMes: r.asignadoMes - Number(transferAmount) };
      if (r.id === toRubro) return { ...r, asignadoMes: r.asignadoMes + Number(transferAmount) };
      return r;
    });

    const dest = simState.presupuesto.find((r) => r.id === toRubro);
    persistState(
      { ...simState, presupuesto: updated },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Traslado Presupuestal',
        accion: `Traslado de $${transferAmount}M desde "${source.rubro}" hacia "${dest.rubro}".`,
        justificacion: 'Reasignación presupuestal para garantizar continuidad operativa y cobertura de servicios prioritarios.',
        impacto: 'Equilibrio presupuestal preservado sin incrementar el techo total del gasto.'
      }
    );
    showToast('Traslado presupuestal aprobado y aplicado.', 'success');
  };

  const chartData = simState.presupuesto.map((r) => ({
    name: r.rubro.split(' ')[0] + ' ' + (r.rubro.split(' ')[1] || ''),
    Planeado: r.asignadoMes,
    Ejecutado: r.ejecutadoMes,
    Disponible: r.asignadoMes - r.ejecutadoMes
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">Gestión Financiera y Presupuestal de la E.S.E.</h2>
        <p className="text-xs text-slate-500">
          Control de ingresos proyectados vs. recaudados, ejecución por rubros, disponibilidad presupuestal (CDP/RP) y traslados internos.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <p className="text-xs text-blue-700 font-semibold">Presupuesto Mensual Aprobado</p>
            <p className="text-2xl font-extrabold text-blue-950 mt-1">${metrics.totalAsignadoMes}M</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-xs text-amber-700 font-semibold">Ejecutado Acumulado Mes</p>
            <p className="text-2xl font-extrabold text-amber-950 mt-1">${metrics.totalEjecutadoMes}M</p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-xs text-emerald-700 font-semibold">Disponibilidad Libre (CDP)</p>
            <p className="text-2xl font-extrabold text-emerald-950 mt-1">${metrics.totalDisponibleMes}M</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300">
            <p className="text-xs text-slate-600 font-semibold">Flujo de Caja (Recaudo - Gasto)</p>
            <p className={`text-2xl font-extrabold mt-1 ${metrics.totalRecaudado - metrics.totalEjecutadoMes >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              ${metrics.totalRecaudado - metrics.totalEjecutadoMes}M
            </p>
          </div>
        </div>
      </div>

      {/* Gráfico Comparativo + Tabla Presupuestal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Ejecución Presupuestal por Rubro (Millones COP)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Planeado" fill="#1e40af" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Ejecutado" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs overflow-x-auto">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Detalle de Ejecución Presupuestal Mensual y Anual</h3>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <th className="py-2 px-2">Rubro Presupuestal</th>
                <th className="py-2 px-2">Anual</th>
                <th className="py-2 px-2">Mes Plan.</th>
                <th className="py-2 px-2">Ejecutado</th>
                <th className="py-2 px-2">Disponible</th>
                <th className="py-2 px-2">% Ejec.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {simState.presupuesto.map((r) => {
                const disp = r.asignadoMes - r.ejecutadoMes;
                const pct = ((r.ejecutadoMes / r.asignadoMes) * 100).toFixed(1);
                return (
                  <tr key={r.id}>
                    <td className="py-2.5 px-2 font-semibold text-slate-800">{r.rubro}</td>
                    <td className="py-2.5 px-2 font-mono">${r.asignadoAnual}M</td>
                    <td className="py-2.5 px-2 font-mono">${r.asignadoMes}M</td>
                    <td className="py-2.5 px-2 font-mono text-blue-800 font-semibold">${r.ejecutadoMes}M</td>
                    <td className="py-2.5 px-2 font-mono text-emerald-700 font-bold">${disp}M</td>
                    <td className="py-2.5 px-2">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Formularios de Ejecución de Gasto y Traslados */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleRegisterExpense} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Registrar Compromiso / Orden de Gasto (Con Validación CDP)</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Rubro Presupuestal</label>
            <select
              value={expenseRubro}
              onChange={(e) => setExpenseRubro(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            >
              {simState.presupuesto.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.rubro} (Saldo: ${r.asignadoMes - r.ejecutadoMes}M)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Objeto y Justificación del Gasto</label>
            <input
              type="text"
              value={expenseConcept}
              onChange={(e) => setExpenseConcept(e.target.value)}
              placeholder="Ej. Compra urgente de insumos de terapia respiratoria para Urgencias"
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Valor (Millones COP)</label>
            <input
              type="number"
              min="1"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(Number(e.target.value))}
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
          >
            Expedir CDP/RP y Ejecutar Gasto
          </button>
        </form>

        <form onSubmit={handleBudgetTransfer} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Traslado Presupuestal Interno (Crédito / Contracrédito)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Rubro Origen (Contracrédito)</label>
              <select
                value={fromRubro}
                onChange={(e) => setFromRubro(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
              >
                {simState.presupuesto.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.rubro} (${r.asignadoMes - r.ejecutadoMes}M)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Rubro Destino (Crédito)</label>
              <select
                value={toRubro}
                onChange={(e) => setToRubro(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
              >
                {simState.presupuesto.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.rubro}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Monto a Trasladar (Millones COP)</label>
            <input
              type="number"
              min="1"
              value={transferAmount}
              onChange={(e) => setTransferAmount(Number(e.target.value))}
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Aprobar Resolución de Traslado Presupuestal
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 3: GESTIÓN DEL TALENTO HUMANO Y ENFERMERÍA
// ============================================================================
function HumanResourcesModule({ simState, selectedRole, persistState, showToast }) {
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Enfermero(a) Profesional');
  const [newStaffService, setNewStaffService] = useState(simState.servicios[0].nombre);
  const [newStaffSalary, setNewStaffSalary] = useState(5.4);

  const handleCoverNovelty = (empId) => {
    const thRubro = simState.presupuesto.find((r) => r.id === 'th');
    const disp = thRubro ? thRubro.asignadoMes - thRubro.ejecutadoMes : 0;
    const costCover = 4.5;

    if (disp < costCover) {
      showToast('Saldo insuficiente en el rubro de Talento Humano para cubrir supernumerario.', 'error');
      return;
    }

    const updatedStaff = simState.personal.map((p) =>
      p.id === empId ? { ...p, estado: 'Activo (Cubierto con supernumerario)' } : p
    );

    const updatedBudget = simState.presupuesto.map((r) =>
      r.id === 'th' ? { ...r, ejecutadoMes: Number((r.ejecutadoMes + costCover).toFixed(1)) } : r
    );

    const updatedQuality = {
      ...simState.calidad,
      tasaEventosAdversos: Number(Math.max(1.2, simState.calidad.tasaEventosAdversos - 0.25).toFixed(2))
    };

    persistState(
      {
        ...simState,
        personal: updatedStaff,
        presupuesto: updatedBudget,
        calidad: updatedQuality,
        kpis: { ...simState.kpis, tasaEventosAdversos: updatedQuality.tasaEventosAdversos }
      },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Talento Humano',
        accion: `Cobertura de novedad con personal supernumerario (${empId}).`,
        justificacion: 'Garantizar continuidad del cuidado de enfermería y relación segura enfermera/paciente.',
        impacto: 'Costo $4.5M; reducción de riesgo de eventos adversos asistenciales.'
      }
    );

    showToast('Novedad cubierta con personal supernumerario. Seguridad asistencial fortalecida.', 'success');
  };

  const handleHireStaff = (e) => {
    e.preventDefault();
    if (!newStaffName.trim()) {
      showToast('Ingresa el nombre del profesional a vincular.', 'error');
      return;
    }
    const thRubro = simState.presupuesto.find((r) => r.id === 'th');
    const disp = thRubro ? thRubro.asignadoMes - thRubro.ejecutadoMes : 0;

    if (newStaffSalary > disp) {
      showToast(`No hay disponibilidad presupuestal en Talento Humano ($${disp}M disponibles).`, 'error');
      return;
    }

    const created = {
      id: `EMP-${simState.personal.length + 1}`,
      nombre: newStaffName.trim(),
      cargo: newStaffRole,
      profesion: newStaffRole.includes('Enfermer') ? 'Enfermería' : 'Salud',
      servicio: newStaffService,
      vinculacion: 'Planta Temporal',
      salario: Number(newStaffSalary),
      turno: 'Rotativo 24/7',
      estado: 'Activo',
      desempeno: 4.5
    };

    const updatedServices = simState.servicios.map((s) =>
      s.nombre === newStaffService
        ? {
            ...s,
            enfermeras: newStaffRole.includes('Enfermero(a)') ? s.enfermeras + 1 : s.enfermeras,
            auxiliares: newStaffRole.includes('Auxiliar') ? s.auxiliares + 1 : s.auxiliares,
            oportunidadMin: Math.max(15, s.oportunidadMin - 2)
          }
        : s
    );

    const updatedBudget = simState.presupuesto.map((r) =>
      r.id === 'th' ? { ...r, ejecutadoMes: Number((r.ejecutadoMes + Number(newStaffSalary)).toFixed(1)) } : r
    );

    persistState(
      {
        ...simState,
        personal: [created, ...simState.personal],
        servicios: updatedServices,
        presupuesto: updatedBudget
      },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Talento Humano',
        accion: `Vinculación de ${created.nombre} (${created.cargo}) en ${created.servicio}.`,
        justificacion: 'Fortalecimiento de la planta asistencial según estándares de habilitación Res. 3100/2019.',
        impacto: `Compromiso mensual de $${newStaffSalary}M y mejora de oportunidad en ${created.servicio}.`
      }
    );

    setNewStaffName('');
    showToast('Profesional vinculado y asignado al servicio.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">Gestión del Talento Humano y Dotación de Enfermería</h2>
        <p className="text-xs text-slate-500">
          Administración de planta ficticia, vinculación, turnos, cobertura de ausentismo/incapacidades e impacto directo en calidad asistencial.
        </p>
      </div>

      {/* Formulario de Vinculación */}
      <form onSubmit={handleHireStaff} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre Completo (Ficticio)</label>
          <input
            type="text"
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            placeholder="Ej. Enf. Natalia Pardo"
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Cargo / Perfil</label>
          <select
            value={newStaffRole}
            onChange={(e) => setNewStaffRole(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          >
            <option>Enfermero(a) Profesional</option>
            <option>Auxiliar de Enfermería</option>
            <option>Médico(a) General</option>
            <option>Auditor(a) de Cuentas</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Servicio Asignado</label>
          <select
            value={newStaffService}
            onChange={(e) => setNewStaffService(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          >
            {simState.servicios.map((s) => (
              <option key={s.id} value={s.nombre}>
                {s.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Salario Mes ($M)</label>
          <input
            type="number"
            step="0.1"
            value={newStaffSalary}
            onChange={(e) => setNewStaffSalary(Number(e.target.value))}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono"
          />
        </div>
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
        >
          + Vincular Personal
        </button>
      </form>

      {/* Tabla de Planta de Personal */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs overflow-x-auto">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Planta de Personal Activa y Gestión de Novedades</h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <th className="py-2 px-3">Colaborador</th>
              <th className="py-2 px-3">Cargo y Servicio</th>
              <th className="py-2 px-3">Vinculación</th>
              <th className="py-2 px-3">Turno</th>
              <th className="py-2 px-3">Salario</th>
              <th className="py-2 px-3">Estado / Novedad</th>
              <th className="py-2 px-3">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {simState.personal.map((emp) => {
              const hasAlert = !emp.estado.startsWith('Activo');
              return (
                <tr key={emp.id} className={hasAlert ? 'bg-amber-50/50' : ''}>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{emp.nombre}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium">{emp.cargo}</div>
                    <div className="text-[11px] text-slate-500">{emp.servicio}</div>
                  </td>
                  <td className="py-2.5 px-3">{emp.vinculacion}</td>
                  <td className="py-2.5 px-3">{emp.turno}</td>
                  <td className="py-2.5 px-3 font-mono">${emp.salario}M</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        hasAlert ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {emp.estado}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    {hasAlert ? (
                      <button
                        onClick={() => handleCoverNovelty(emp.id)}
                        className="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Cubrir Turno ($4.5M)
                      </button>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Desempeño: {emp.desempeno}/5.0</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 4: CONTRATACIÓN, ASEGURAMIENTO Y AUDITORÍA DE GLOSAS (SGSSS)
// ============================================================================
function ContractingModule({ simState, metrics, selectedRole, persistState, showToast }) {
  const handleContestGlosa = (contractId) => {
    const target = simState.contratos.find((c) => c.id === contractId);
    if (!target) return;
    const pendiente = target.glosaInicial - target.glosaSustentada;
    if (pendiente <= 0) {
      showToast('Todas las glosas de este contrato ya fueron sustentadas y conciliadas.', 'info');
      return;
    }

    const recovered = Math.round(pendiente * 0.75);
    const updated = simState.contratos.map((c) =>
      c.id === contractId
        ? {
            ...c,
            glosaSustentada: c.glosaSustentada + recovered,
            recaudado: c.recaudado + recovered,
            carteraVencida: Math.max(0, c.carteraVencida - recovered)
          }
        : c
    );

    persistState(
      { ...simState, contratos: updated },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Contratación y Cuentas Médicas',
        accion: `Respuesta técnica a glosas y conciliación con ${target.eps} (Res. 2284/2023).`,
        justificacion: 'Presentación de soportes clínicos completos (epicrisis, registros de enfermería y órdenes médicas).',
        impacto: `Recuperación efectiva de $${recovered}M al flujo de caja institucional.`
      }
    );

    showToast(`Glosas sustentadas con éxito: +$${recovered}M recuperados para la E.S.E.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">
          Contratación, Aseguramiento y Auditoría de Cuentas Médicas (SGSSS)
        </h2>
        <p className="text-xs text-slate-500">
          Acuerdos de voluntades bajo Decreto 441 de 2022 (Evento, Capitación, PGP) y gestión de facturación, glosas y cartera según Resolución 2284 de 2023.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <p className="text-xs text-blue-700 font-semibold">Facturación Mensual Radicada</p>
            <p className="text-2xl font-extrabold text-blue-950 mt-1">${metrics.totalFacturado}M</p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-xs text-emerald-700 font-semibold">Recaudo Efectivo del Mes</p>
            <p className="text-2xl font-extrabold text-emerald-950 mt-1">${metrics.totalRecaudado}M</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-xs text-amber-700 font-semibold">Glosas Pendientes de Conciliar</p>
            <p className="text-2xl font-extrabold text-amber-950 mt-1">${metrics.totalGlosaNeta}M</p>
          </div>
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
            <p className="text-xs text-red-700 font-semibold">Cartera Vencida Acumulada</p>
            <p className="text-2xl font-extrabold text-red-950 mt-1">${metrics.totalCarteraVencida}M</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {simState.contratos.map((ctr) => {
          const glosaPendiente = ctr.glosaInicial - ctr.glosaSustentada;
          return (
            <div key={ctr.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono text-slate-500">{ctr.id} · {ctr.regimen}</span>
                  <h3 className="font-bold text-slate-900 text-base">{ctr.eps}</h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold">
                  {ctr.modalidad}
                </span>
              </div>

              <p className="text-xs text-slate-600">
                <strong>Marco Contractual:</strong> {ctr.marcoLegal}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block text-[11px]">Facturado</span>
                  <strong className="font-mono">${ctr.facturadoMes}M</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Recaudado</span>
                  <strong className="font-mono text-emerald-700">${ctr.recaudado}M</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Glosa Neta</span>
                  <strong className="font-mono text-amber-700">${glosaPendiente}M</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Cartera Venc.</span>
                  <strong className="font-mono text-red-700">${ctr.carteraVencida}M</strong>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500">
                  Soportes validados según Res. 2284/2023
                </span>
                <button
                  onClick={() => handleContestGlosa(ctr.id)}
                  disabled={glosaPendiente <= 0}
                  className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                >
                  {glosaPendiente > 0 ? 'Sustentar Glosas y Conciliar' : 'Glosas Conciliadas'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 5: CALIDAD, SEGURIDAD DEL PACIENTE Y CICLO PHVA
// ============================================================================
function QualityModule({ simState, selectedRole, persistState, showToast }) {
  const [phvaForm, setPhvaForm] = useState({
    problema: '',
    planear: '',
    hacer: '',
    verificar: '',
    actuar: ''
  });

  const handleCreatePHVA = (e) => {
    e.preventDefault();
    if (!phvaForm.problema.trim() || !phvaForm.planear.trim()) {
      showToast('Completa al menos el problema identificado y la fase Planear.', 'error');
      return;
    }

    const newPlan = {
      id: `PHVA-0${simState.calidad.planesPHVA.length + 1}`,
      ...phvaForm,
      responsable: selectedRole.nombre,
      avance: 25
    };

    const updatedQuality = {
      ...simState.calidad,
      tasaEventosAdversos: Number(Math.max(1.1, simState.calidad.tasaEventosAdversos - 0.2).toFixed(2)),
      planesPHVA: [newPlan, ...simState.calidad.planesPHVA]
    };

    persistState(
      {
        ...simState,
        calidad: updatedQuality,
        kpis: { ...simState.kpis, tasaEventosAdversos: updatedQuality.tasaEventosAdversos }
      },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Calidad y Seguridad (PHVA)',
        accion: `Formulado Plan de Mejoramiento ${newPlan.id}: ${newPlan.problema}`,
        justificacion: 'Implementación del Sistema Obligatorio de Garantía de Calidad (PAMEC / Res. 3100/2019).',
        impacto: 'Fortalecimiento de barreras de seguridad clínica y descenso en tasa de eventos adversos.'
      }
    );

    setPhvaForm({ problema: '', planear: '', hacer: '', verificar: '', actuar: '' });
    showToast('Plan de Mejoramiento PHVA registrado y activado.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">
          Centro de Calidad, Seguridad del Paciente y Planes de Mejoramiento (Ciclo PHVA)
        </h2>
        <p className="text-xs text-slate-500">
          Vigilancia epidemiológica de eventos adversos, cumplimiento de estándares de habilitación (Resolución 3100 de 2019) y mejora continua.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4">
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
            <p className="text-xs text-red-700 font-semibold">Tasa Eventos Adversos</p>
            <p className="text-2xl font-extrabold text-red-950 mt-1">{simState.calidad.tasaEventosAdversos}%</p>
            <p className="text-[11px] text-red-600">Meta institucional: &lt; 2.0%</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-xs text-amber-700 font-semibold">Tasa Infecciones (IAAS)</p>
            <p className="text-2xl font-extrabold text-amber-950 mt-1">{simState.calidad.infeccionesIAAS}%</p>
            <p className="text-[11px] text-amber-600">Meta institucional: &lt; 1.5%</p>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <p className="text-xs text-blue-700 font-semibold">Adherencia Guías Clínicas</p>
            <p className="text-2xl font-extrabold text-blue-950 mt-1">{simState.calidad.adherenciaGuias}%</p>
            <p className="text-[11px] text-blue-600">Meta PAMEC: ≥ 92%</p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-xs text-emerald-700 font-semibold">Satisfacción Global Usuario</p>
            <p className="text-2xl font-extrabold text-emerald-950 mt-1">{simState.kpis.satisfaccionUsuario}%</p>
            <p className="text-[11px] text-emerald-600">Meta SIAU: ≥ 90%</p>
          </div>
        </div>
      </div>

      {/* Eventos Adversos Reportados */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Registro de Eventos Adversos e Incidentes (Análisis Causal)</h3>
        <div className="space-y-3">
          {simState.calidad.eventosReportados.map((ea) => (
            <div key={ea.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{ea.id} · {ea.servicio} ({ea.tipo})</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">{ea.estado}</span>
              </div>
              <p className="text-slate-700 mt-1">{ea.descripcion}</p>
              <p className="text-slate-500 mt-1">
                <strong>Causa raíz sistémica:</strong> {ea.causaRaiz}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Constructor de Plan de Mejoramiento PHVA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreatePHVA} className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Formular Plan de Mejoramiento (Ciclo PHVA)</h3>
          <input
            type="text"
            placeholder="Problema / Oportunidad de mejora detectada"
            value={phvaForm.problema}
            onChange={(e) => setPhvaForm({ ...phvaForm, problema: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <textarea
            rows={2}
            placeholder="P - Planear: ¿Qué acciones, metas y responsables se definen?"
            value={phvaForm.planear}
            onChange={(e) => setPhvaForm({ ...phvaForm, planear: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <textarea
            rows={2}
            placeholder="H - Hacer: Ejecución piloto y capacitación del personal"
            value={phvaForm.hacer}
            onChange={(e) => setPhvaForm({ ...phvaForm, hacer: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <textarea
            rows={2}
            placeholder="V - Verificar: Indicador de seguimiento y auditoría"
            value={phvaForm.verificar}
            onChange={(e) => setPhvaForm({ ...phvaForm, verificar: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <textarea
            rows={2}
            placeholder="A - Actuar: Estandarización institucional"
            value={phvaForm.actuar}
            onChange={(e) => setPhvaForm({ ...phvaForm, actuar: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Guardar Plan de Mejoramiento PHVA
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {simState.calidad.planesPHVA.map((plan) => (
            <div key={plan.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-900">{plan.id} · {plan.problema}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                  Avance: {plan.avance}%
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <strong className="text-blue-800">1. Planear:</strong> {plan.planear}
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <strong className="text-emerald-800">2. Hacer:</strong> {plan.hacer || 'En despliegue operativo'}
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <strong className="text-amber-800">3. Verificar:</strong> {plan.verificar || 'Medición semanal'}
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <strong className="text-indigo-800">4. Actuar:</strong> {plan.actuar || 'Estandarización según resultados'}
                </div>
              </div>
              <p className="text-[11px] text-slate-500">Responsable: {plan.responsable}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 6: GESTIÓN DE PROYECTOS (ÁRBOL DE PROBLEMAS Y MARCO LÓGICO)
// ============================================================================
function ProjectsModule({ simState, selectedRole, persistState, showToast }) {
  const [proj, setProj] = useState({
    nombre: '',
    problemaCentral: '',
    causas: '',
    efectos: '',
    fin: '',
    proposito: '',
    componentes: '',
    actividades: '',
    indicador: '',
    medioVerificacion: '',
    supuestos: '',
    presupuestoEstimado: 45
  });

  const handleSaveProject = (e) => {
    e.preventDefault();
    if (!proj.nombre.trim() || !proj.problemaCentral.trim() || !proj.proposito.trim()) {
      showToast('Diligencia el nombre del proyecto, el problema central y el propósito.', 'error');
      return;
    }

    const invRubro = simState.presupuesto.find((r) => r.id === 'inv');
    const disp = invRubro ? invRubro.asignadoMes - invRubro.ejecutadoMes : 0;

    if (proj.presupuestoEstimado > disp) {
      showToast(
        `El presupuesto del proyecto ($${proj.presupuestoEstimado}M) supera el saldo disponible en Inversión ($${disp}M).`,
        'error'
      );
      return;
    }

    const created = {
      id: `PRY-0${simState.proyectos.length + 1}`,
      ...proj,
      responsable: selectedRole.nombre,
      avance: 15,
      aprobado: true
    };

    const updatedBudget = simState.presupuesto.map((r) =>
      r.id === 'inv' ? { ...r, ejecutadoMes: r.ejecutadoMes + Number(proj.presupuestoEstimado) } : r
    );

    persistState(
      {
        ...simState,
        proyectos: [created, ...simState.proyectos],
        presupuesto: updatedBudget
      },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Gestión de Proyectos (Marco Lógico)',
        accion: `Aprobado proyecto ${created.id}: ${created.nombre} ($${proj.presupuestoEstimado}M).`,
        justificacion: `Abordaje estructurado de: ${proj.problemaCentral}`,
        impacto: 'Compromiso presupuestal en rubro de Inversión y Proyectos.'
      }
    );

    setProj({
      nombre: '',
      problemaCentral: '',
      causas: '',
      efectos: '',
      fin: '',
      proposito: '',
      componentes: '',
      actividades: '',
      indicador: '',
      medioVerificacion: '',
      supuestos: '',
      presupuestoEstimado: 45
    });
    showToast('Proyecto de Marco Lógico aprobado y financiado.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">
          Gestión de Proyectos en Salud — Árbol de Problemas y Matriz de Marco Lógico
        </h2>
        <p className="text-xs text-slate-500">
          Formulación de proyectos institucionales vinculados al presupuesto de inversión del Hospital Universitario Nueva Esperanza E.S.E.
        </p>
      </div>

      <form onSubmit={handleSaveProject} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Constructor de Proyecto bajo Metodología de Marco Lógico</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Título del Proyecto Institucional</label>
            <input
              type="text"
              value={proj.nombre}
              onChange={(e) => setProj({ ...proj, nombre: e.target.value })}
              placeholder="Ej. Implementación de Unidad de Gestión del Riesgo Cardiovascular y Crónicos"
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Presupuesto Requerido ($M)</label>
            <input
              type="number"
              value={proj.presupuestoEstimado}
              onChange={(e) => setProj({ ...proj, presupuestoEstimado: Number(e.target.value) })}
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
        </div>

        {/* Árbol de Problemas */}
        <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-amber-900 mb-1">Causas (Raíces del Problema)</label>
            <textarea
              rows={2}
              value={proj.causas}
              onChange={(e) => setProj({ ...proj, causas: e.target.value })}
              className="w-full p-2 border border-amber-300 rounded-lg text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-amber-900 mb-1">Problema Central (Tronco)</label>
            <textarea
              rows={2}
              value={proj.problemaCentral}
              onChange={(e) => setProj({ ...proj, problemaCentral: e.target.value })}
              className="w-full p-2 border border-amber-300 rounded-lg text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-amber-900 mb-1">Efectos (Consecuencias)</label>
            <textarea
              rows={2}
              value={proj.efectos}
              onChange={(e) => setProj({ ...proj, efectos: e.target.value })}
              className="w-full p-2 border border-amber-300 rounded-lg text-xs bg-white"
            />
          </div>
        </div>

        {/* Matriz de Marco Lógico */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Fin (Impacto sanitario superior)"
            value={proj.fin}
            onChange={(e) => setProj({ ...proj, fin: e.target.value })}
            className="p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <input
            type="text"
            placeholder="Propósito (Objetivo general del proyecto)"
            value={proj.proposito}
            onChange={(e) => setProj({ ...proj, proposito: e.target.value })}
            className="p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <input
            type="text"
            placeholder="Componentes / Productos entregables"
            value={proj.componentes}
            onChange={(e) => setProj({ ...proj, componentes: e.target.value })}
            className="p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <input
            type="text"
            placeholder="Actividades clave y cronograma"
            value={proj.actividades}
            onChange={(e) => setProj({ ...proj, actividades: e.target.value })}
            className="p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <input
            type="text"
            placeholder="Indicador objetivamente verificable"
            value={proj.indicador}
            onChange={(e) => setProj({ ...proj, indicador: e.target.value })}
            className="p-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <input
            type="text"
            placeholder="Medios de verificación y supuestos"
            value={proj.supuestos}
            onChange={(e) => setProj({ ...proj, supuestos: e.target.value })}
            className="p-2.5 border border-slate-300 rounded-xl text-xs"
          />
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
        >
          Radicar y Financiar Proyecto en el Plan Operativo
        </button>
      </form>

      {/* Proyectos Activos */}
      <div className="space-y-4">
        {simState.proyectos.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold text-slate-900 text-sm">
                {p.id} · {p.nombre}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                Presupuesto: ${p.presupuestoEstimado}M · Avance: {p.avance}%
              </span>
            </div>
            <p className="text-slate-600">
              <strong>Problema Central:</strong> {p.problemaCentral}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <strong>Fin:</strong> {p.fin}
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <strong>Propósito:</strong> {p.proposito}
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <strong>Indicador:</strong> {p.indicador}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 7: COMITÉS INSTITUCIONALES Y ACTAS FORMALES
// ============================================================================
function CommitteesModule({ simState, metrics, selectedRole, persistState, showToast }) {
  const [selectedCommittee, setSelectedCommittee] = useState(COMMITTEES_LIST[0]);
  const [decisionText, setDecisionText] = useState('');
  const [compromisosText, setCompromisosText] = useState('');

  const handleGenerateActa = (e) => {
    e.preventDefault();
    if (!decisionText.trim() || !compromisosText.trim()) {
      showToast('Registra las decisiones adoptadas y los compromisos con responsables.', 'error');
      return;
    }

    const newActa = {
      id: `ACTA-00${simState.actas.length + 1}`,
      comite: selectedCommittee.nombre,
      fecha: `Mes 1 - Día ${simState.tiempo.dia}`,
      participantes: `${selectedRole.nombre} (Preside), ${selectedCommittee.integrantes}`,
      diagnostico: `Estado al Día ${simState.tiempo.dia}: Ejecución presupuestal ${metrics.ejecucionPct}%, Ocupación Urgencias ${metrics.ocupacionUrgencias}%, Eventos Adversos ${simState.calidad.tasaEventosAdversos}%.`,
      decisiones: decisionText,
      compromisos: compromisosText,
      responsable: selectedRole.nombre,
      fechaSeguimiento: `Mes 1 - Día ${Math.min(30, simState.tiempo.dia + 7)}`
    };

    persistState(
      { ...simState, actas: [newActa, ...simState.actas] },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Comités y Gobernanza',
        accion: `Suscrita ${newActa.id} en ${selectedCommittee.nombre}.`,
        justificacion: decisionText,
        impacto: `Compromisos asignados para seguimiento en Día ${Math.min(30, simState.tiempo.dia + 7)}.`
      }
    );

    setDecisionText('');
    setCompromisosText('');
    showToast(`Acta formal ${newActa.id} generada y archivada.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">Salas de Comités Institucionales y Generación de Actas</h2>
        <p className="text-xs text-slate-500">
          8 comités reglamentarios del Hospital Universitario Nueva Esperanza E.S.E. conectados al estado en tiempo real.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
          {COMMITTEES_LIST.map((com) => (
            <button
              key={com.id}
              onClick={() => setSelectedCommittee(com)}
              className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer ${
                selectedCommittee.id === com.id
                  ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="font-bold leading-snug">{com.nombre}</div>
              <div className={`text-[10px] mt-1 ${selectedCommittee.id === com.id ? 'text-blue-200' : 'text-slate-500'}`}>
                Periodicidad: {com.frecuencia}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleGenerateActa} className="lg:col-span-6 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950">
            <p className="font-bold">{selectedCommittee.nombre}</p>
            <p className="mt-1"><strong>Integrantes:</strong> {selectedCommittee.integrantes}</p>
            <p className="mt-1"><strong>Agenda Base:</strong> {selectedCommittee.temaBase}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Decisiones Adoptadas en Sesión</label>
            <textarea
              rows={3}
              value={decisionText}
              onChange={(e) => setDecisionText(e.target.value)}
              placeholder="Redacta las determinaciones técnicas y administrativas aprobadas por el comité..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Compromisos, Responsables y Fechas</label>
            <textarea
              rows={2}
              value={compromisosText}
              onChange={(e) => setCompromisosText(e.target.value)}
              placeholder="Ej. Coordinación de Enfermería entregará ajuste de turnos en 48 horas..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Suscribir Acta Formal del Comité
          </button>
        </form>

        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Historial de Actas Suscritas ({simState.actas.length})</h3>
          {simState.actas.map((acta) => (
            <div key={acta.id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs text-xs space-y-1.5">
              <div className="flex items-center justify-between font-bold text-blue-900">
                <span>{acta.id} · {acta.comite}</span>
                <span className="text-slate-500 font-mono">{acta.fecha}</span>
              </div>
              <p className="text-slate-500"><strong>Participantes:</strong> {acta.participantes}</p>
              <p className="text-slate-700"><strong>Situación analizada:</strong> {acta.diagnostico}</p>
              <p className="text-slate-800"><strong>Decisiones:</strong> {acta.decisiones}</p>
              <p className="text-emerald-800"><strong>Compromisos:</strong> {acta.compromisos} (Seguimiento: {acta.fechaSeguimiento})</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 8: GENERADOR DINÁMICO DE DOCUMENTOS ADMINISTRATIVOS
// ============================================================================
function DocumentsModule({ simState, metrics, selectedRole, persistState, showToast }) {
  const [docType, setDocType] = useState('Informe Gerencial Mensual');
  const [customNotes, setCustomNotes] = useState('');

  const buildDynamicContent = (type) => {
    const baseHeader = `HOSPITAL UNIVERSITARIO NUEVA ESPERANZA E.S.E. (ENTORNO DE SIMULACIÓN EDUCATIVA)\nDOCUMENTO: ${type.toUpperCase()}\nFECHA SIMULACIÓN: Mes 1 - Día ${simState.tiempo.dia} (Semana ${simState.tiempo.semana})\nRESPONSABLE: ${selectedRole.nombre}\n--------------------------------------------------------------------\n`;

    if (type === 'Matriz DOFA Institucional') {
      return `${baseHeader}1. DEBILIDADES: Ocupación crítica en Urgencias (${metrics.ocupacionUrgencias}%), oportunidad de ${metrics.oportunidadUrgencias} min y cartera vencida acumulada de $${metrics.totalCarteraVencida}M.\n2. OPORTUNIDADES: Articulación con redes integradas (Ley 1438/2011), contratación prospectiva (Decreto 441/2022) y convenios docencia-servicio.\n3. FORTALEZAS: Equipo de enfermería y especialistas comprometidos, 10 servicios habilitados (Res. 3100/2019) y disponibilidad presupuestal libre de $${metrics.totalDisponibleMes}M.\n4. AMENAZAS: Picos epidemiológicos respiratorios y glosas por objeciones de soportes (Res. 2284/2023).\n\nOBSERVACIONES GERENCIALES:\n${customNotes || 'Se prioriza equilibrio financiero y seguridad del paciente.'}`;
    }

    if (type === 'Plan Operativo Anual (POA)') {
      return `${baseHeader}OBJETIVO ESTRATÉGICO: Garantizar la atención integral de mediana complejidad a 85.000 habitantes.\nPRESUPUESTO MENSUAL ASIGNADO: $${metrics.totalAsignadoMes}M | EJECUTADO: $${metrics.totalEjecutadoMes}M (${metrics.ejecucionPct}%).\nMETAS PRIORITARIAS:\n- Reducir tiempo de atención en Urgencias a ≤ 30 min (Actual: ${metrics.oportunidadUrgencias} min).\n- Mantener tasa de eventos adversos < 2.0% (Actual: ${simState.calidad.tasaEventosAdversos}%).\n- Ejecutar proyectos de inversión aprobados (${simState.proyectos.length} activos).\n\nNOTAS ADICIONALES:\n${customNotes || 'Seguimiento semanal en Comité de Gerencia.'}`;
    }

    return `${baseHeader}RESUMEN EJECUTIVO DE GESTIÓN:\nDurante el periodo evaluado (hasta Día ${simState.tiempo.dia}), la E.S.E. registra una ejecución presupuestal del ${metrics.ejecucionPct}% ($${metrics.totalEjecutadoMes}M de $${metrics.totalAsignadoMes}M), un recaudo efectivo de $${metrics.totalRecaudado}M y una satisfacción global del usuario del ${simState.kpis.satisfaccionUsuario}%.\n\nACCIONES Y DECISIONES RELEVANTES (${simState.decisionesHistorial.length} registradas):\n${simState.decisionesHistorial
      .slice(0, 4)
      .map((d) => `- [Día ${d.dia}] ${d.accion} (${d.impacto})`)
      .join('\n')}\n\nCONCLUSIONES DEL DIRECTIVO:\n${customNotes || 'Se recomienda continuar el monitoreo de cartera y adherencia a protocolos de enfermería.'}`;
  };

  const handleCreateDocument = () => {
    const newDoc = {
      id: `DOC-00${simState.documentos.length + 1}`,
      tipo: docType,
      titulo: `${docType} — Corte Día ${simState.tiempo.dia}`,
      fecha: `Mes 1 - Día ${simState.tiempo.dia}`,
      version: `v${simState.documentos.length + 1}.0`,
      autor: selectedRole.nombre,
      contenido: buildDynamicContent(docType)
    };

    persistState(
      { ...simState, documentos: [newDoc, ...simState.documentos] },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: selectedRole.nombre,
        modulo: 'Gestión Documental',
        accion: `Generado documento oficial: ${newDoc.titulo} (${newDoc.version}).`,
        justificacion: 'Consolidación documental alimentada con indicadores reales de la simulación.',
        impacto: 'Documento disponible para consulta y descarga.'
      }
    );

    setCustomNotes('');
    showToast('Documento administrativo generado con datos reales de la E.S.E.', 'success');
  };

  const handleDownloadTxt = (docItem) => {
    const blob = new Blob([docItem.contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docItem.id}_${docItem.tipo.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Generador Dinámico de Documentos Administrativos</h2>
          <p className="text-xs text-slate-500">
            Elabora informes gerenciales, Planes Operativos Anuales, Matrices DOFA y Planes de Mejoramiento alimentados en tiempo real por los datos de tu gestión.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Documento</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            >
              <option>Informe Gerencial Mensual</option>
              <option>Plan Operativo Anual (POA)</option>
              <option>Matriz DOFA Institucional</option>
              <option>Matriz de Riesgos Asistenciales y Financieros</option>
              <option>Plan de Desarrollo Institucional</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Análisis o Conclusiones Directivas</label>
            <input
              type="text"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Añade tu análisis técnico para incorporar al documento..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
            />
          </div>
        </div>

        <button
          onClick={handleCreateDocument}
          className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
        >
          Generar Documento Institucional con Datos en Vivo
        </button>
      </div>

      <div className="space-y-4">
        {simState.documentos.map((docItem) => (
          <div key={docItem.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold mr-2">
                  {docItem.version}
                </span>
                <span className="font-bold text-slate-900 text-sm">{docItem.titulo}</span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Autor: {docItem.autor} · Fecha: {docItem.fecha}
                </p>
              </div>
              <button
                onClick={() => handleDownloadTxt(docItem)}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar Archivo
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed">
              {docItem.contenido}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 9: SISTEMA ACADÉMICO (4 MÓDULOS CURRICULARES + EVALUACIÓN 1.0 - 5.0)
// ============================================================================
function AcademyModule({ simState, sessionProfile, persistState, showToast }) {
  const [selectedMod, setSelectedMod] = useState(CURRICULUM_MODULES[0]);
  const [answers, setAnswers] = useState({});
  const [caseJustification, setCaseJustification] = useState('');

  const handleSubmitEvaluation = () => {
    if (caseJustification.trim().length < 25) {
      showToast('Redacta el análisis y justificación del caso práctico institucional (mínimo 25 caracteres).', 'error');
      return;
    }

    let correctCount = 0;
    selectedMod.quiz.forEach((q, idx) => {
      if (answers[idx] === q.correcta) correctCount++;
    });

    const quizScore = (correctCount / selectedMod.quiz.length) * 3.0;
    const justificationScore = caseJustification.trim().length >= 60 ? 2.0 : 1.5;
    const finalGrade = Number(Math.max(1.0, Math.min(5.0, quizScore + justificationScore)).toFixed(1));

    const newEval = {
      id: `EVAL-${Date.now()}`,
      actividad: `${selectedMod.codigo}: ${selectedMod.titulo}`,
      nota: finalGrade,
      criterio: `Aciertos conceptuales: ${correctCount}/${selectedMod.quiz.length} · Razonamiento aplicado: ${caseJustification.slice(0, 70)}...`
    };

    const completedSet = Array.from(new Set([...simState.progresoAcademico.modulosCompletados, selectedMod.id]));

    persistState(
      {
        ...simState,
        progresoAcademico: {
          ...simState.progresoAcademico,
          modulosCompletados: completedSet,
          calificaciones: [newEval, ...simState.progresoAcademico.calificaciones]
        }
      },
      {
        id: `DEC-${Date.now()}`,
        dia: simState.tiempo.dia,
        cargo: sessionProfile.nombre,
        modulo: 'Aula Virtual',
        accion: `Evaluación completada en ${selectedMod.codigo} con calificación ${finalGrade}/5.0.`,
        justificacion: caseJustification,
        impacto: `Progreso curricular: ${completedSet.length}/4 módulos aprobados.`
      }
    );

    setCaseJustification('');
    showToast(`Evaluación calificada: ${finalGrade} / 5.0 (incluye valoración de tu justificación gerencial).`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h2 className="text-lg font-extrabold text-slate-900">Aula Virtual — Cuatro Módulos Curriculares de Gerencia en Salud</h2>
        <p className="text-xs text-slate-500">
          Contenidos universitarios aplicados al Hospital Universitario Nueva Esperanza E.S.E. con evaluación integral (escala 1.0 a 5.0).
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          {CURRICULUM_MODULES.map((mod) => {
            const completed = simState.progresoAcademico.modulosCompletados.includes(mod.id);
            const active = selectedMod.id === mod.id;
            return (
              <button
                key={mod.id}
                onClick={() => {
                  setSelectedMod(mod);
                  setAnswers({});
                }}
                className={`p-3.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>{mod.codigo}</span>
                  {completed && <CheckCircle2 className={`w-4 h-4 ${active ? 'text-emerald-300' : 'text-emerald-600'}`} />}
                </div>
                <p className="font-semibold mt-1 line-clamp-2">{mod.titulo}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lecciones del Módulo Seleccionado */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase">{selectedMod.codigo}</span>
          <h3 className="text-lg font-bold text-slate-900">{selectedMod.titulo}</h3>
          <p className="text-xs text-slate-600 mt-1">
            <strong>Objetivo de aprendizaje:</strong> {selectedMod.objetivo}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {selectedMod.lecciones.map((lec, i) => (
            <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <h4 className="font-bold text-blue-950 text-sm">{lec.titulo}</h4>
              <p className="text-slate-700 leading-relaxed">{lec.contenido}</p>
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950">
                <strong>Aplicación en Hospital Nueva Esperanza E.S.E.:</strong> {lec.aplicacionESE}
              </div>
            </div>
          ))}
        </div>

        {/* Evaluación de Conocimientos + Caso Práctico */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <h4 className="font-bold text-slate-900 text-sm">Evaluación de Competencias y Caso Práctico Institucional (Escala 1.0 – 5.0)</h4>

          <div className="space-y-3">
            {selectedMod.quiz.map((q, qIdx) => (
              <div key={qIdx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <p className="font-bold text-slate-800 mb-2">
                  {qIdx + 1}. {q.pregunta}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.opciones.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setAnswers({ ...answers, [qIdx]: oIdx })}
                      className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                        answers[qIdx] === oIdx
                          ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-2">
            <p className="font-bold text-blue-950">Caso Clínico-Administrativo Aplicado:</p>
            <p className="text-slate-800">{selectedMod.casoPractico}</p>
            <textarea
              rows={3}
              value={caseJustification}
              onChange={(e) => setCaseJustification(e.target.value)}
              placeholder="Redacta tu análisis técnico, fundamento normativo y decisión gerencial propuesta..."
              className="w-full p-2.5 border border-blue-300 rounded-xl bg-white text-xs mt-2"
            />
          </div>

          <button
            onClick={handleSubmitEvaluation}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Enviar Evaluación y Registrar Calificación (1.0 – 5.0)
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 10: CENTRO NORMATIVO COLOMBIANO VERIFICADO
// ============================================================================
function NormativeCenterModule() {
  const [searchNorm, setSearchNorm] = useState('');
  const [filterEstado, setFilterEstado] = useState('Todos');
  const [filterTema, setFilterTema] = useState('Todos');

  const temas = ['Todos', ...Array.from(new Set(NORMATIVA_COLOMBIA.map((n) => n.tema)))];
  const estados = ['Todos', 'Vigente', 'Modificada', 'Compilada', 'Proyecto normativo'];

  const filtered = NORMATIVA_COLOMBIA.filter((n) => {
    const matchText =
      n.numero.toLowerCase().includes(searchNorm.toLowerCase()) ||
      n.objeto.toLowerCase().includes(searchNorm.toLowerCase()) ||
      n.entidad.toLowerCase().includes(searchNorm.toLowerCase());
    const matchEstado = filterEstado === 'Todos' || n.estado === filterEstado;
    const matchTema = filterTema === 'Todos' || n.tema === filterTema;
    return matchText && matchEstado && matchTema;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Centro Normativo Sanitario Colombiano</h2>
          <p className="text-xs text-slate-500">
            Biblioteca jurídica verificada (MinSalud, Congreso, ADRES, SuperSalud, Función Pública, SUIN-Juriscol). Diferencia vigencia, modificaciones y proyectos en trámite.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchNorm}
              onChange={(e) => setSearchNorm(e.target.value)}
              placeholder="Buscar por número (ej. 3100, 1751, 2284, 911), entidad u objeto..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>
          <select
            value={filterTema}
            onChange={(e) => setFilterTema(e.target.value)}
            className="p-2 border border-slate-300 rounded-xl text-xs"
          >
            {temas.map((t) => (
              <option key={t} value={t}>
                Tema: {t}
              </option>
            ))}
          </select>
          <select
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
            className="p-2 border border-slate-300 rounded-xl text-xs"
          >
            {estados.map((est) => (
              <option key={est} value={est}>
                Estado: {est}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((norma, idx) => {
          const badgeStyle =
            norma.estado === 'Vigente'
              ? 'bg-emerald-100 text-emerald-800'
              : norma.estado === 'Modificada'
              ? 'bg-blue-100 text-blue-800'
              : norma.estado === 'Compilada'
              ? 'bg-indigo-100 text-indigo-800'
              : 'bg-amber-100 text-amber-800';

          return (
            <div key={idx} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs text-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500">{norma.entidad} · {norma.tema}</span>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {norma.numero} de {norma.anio}
                  </h3>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] shrink-0 ${badgeStyle}`}>
                  {norma.estado}
                </span>
              </div>

              <p className="text-slate-700 leading-relaxed">{norma.objeto}</p>
              <p className="text-slate-600">
                <strong>Artículos / Estándares clave:</strong> {norma.articulos}
              </p>
              <p className="text-slate-600">
                <strong>Modificaciones / Notas:</strong> {norma.modificaciones}
              </p>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500">
                <span>Fuente: {norma.fuente}</span>
                <span className="font-semibold text-slate-700">{norma.verificacion}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// MÓDULO 11: PANEL DEL DOCENTE Y PANEL DEL ESTUDIANTE (RÚBRICAS 1.0 - 5.0)
// ============================================================================
function TeacherStudentPanelModule({
  simState,
  metrics,
  sessionProfile,
  persistState,
  showToast,
  resetSimulation
}) {
  const [teamName, setTeamName] = useState('');
  const [teamMembers, setTeamMembers] = useState('');
  const [rubricScores, setRubricScores] = useState({
    analisis: 4.5,
    justificacion: 4.4,
    recursos: 4.2,
    normatividad: 4.6,
    calidad: 4.3
  });

  const avgRubric = Number(
    (
      (rubricScores.analisis +
        rubricScores.justificacion +
        rubricScores.recursos +
        rubricScores.normatividad +
        rubricScores.calidad) /
      5
    ).toFixed(1)
  );

  const handleCreateTeam = (e) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    const newTeam = {
      id: `EQ-0${simState.progresoAcademico.equiposDocente.length + 1}`,
      nombre: teamName.trim(),
      integrantes: teamMembers.trim() || 'Integrantes asignados por docente',
      rolAsignado: 'Equipo Directivo Integral E.S.E.',
      notaRubrica: avgRubric,
      estado: `Día ${simState.tiempo.dia}`
    };

    persistState({
      ...simState,
      progresoAcademico: {
        ...simState.progresoAcademico,
        equiposDocente: [newTeam, ...simState.progresoAcademico.equiposDocente]
      }
    });

    setTeamName('');
    setTeamMembers('');
    showToast('Equipo colaborativo creado y asignado al escenario.', 'success');
  };

  const handleApplyRubric = () => {
    const newGrade = {
      id: `RUB-${Date.now()}`,
      actividad: `Evaluación por Rúbrica Gerencial (Corte Día ${simState.tiempo.dia})`,
      nota: avgRubric,
      criterio: `Análisis (${rubricScores.analisis}), Justificación (${rubricScores.justificacion}), Recursos (${rubricScores.recursos}), Normatividad (${rubricScores.normatividad}), Calidad (${rubricScores.calidad}).`
    };

    persistState({
      ...simState,
      progresoAcademico: {
        ...simState.progresoAcademico,
        calificaciones: [newGrade, ...simState.progresoAcademico.calificaciones]
      }
    });

    showToast(`Rúbrica registrada con nota definitiva: ${avgRubric} / 5.0`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            {sessionProfile.modalidad === 'Docente'
              ? 'Panel de Gestión Docente, Rúbricas y Seguimiento de Equipos'
              : 'Panel del Estudiante — Desempeño Académico y Bitácora de Decisiones'}
          </h2>
          <p className="text-xs text-slate-500">
            Curso: {sessionProfile.curso} · Escala de evaluación universitaria: 1.0 a 5.0.
          </p>
        </div>
        <button
          onClick={resetSimulation}
          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reiniciar Escenario (Conservar Historial)
        </button>
      </div>

      {/* Rúbrica de Evaluación Gerencial (1.0 - 5.0) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Rúbrica de Competencias Gerenciales (1.0 – 5.0)</h3>
            <span className="px-3 py-1 rounded-full bg-blue-700 text-white text-xs font-extrabold">
              Promedio: {avgRubric} / 5.0
            </span>
          </div>

          {[
            { key: 'analisis', label: '1. Capacidad de análisis sistémico e interpretación de KPIs' },
            { key: 'justificacion', label: '2. Justificación técnica y razonamiento de las decisiones' },
            { key: 'recursos', label: '3. Uso racional del presupuesto y talento humano' },
            { key: 'normatividad', label: '4. Aplicación rigurosa de la normatividad sanitaria colombiana' },
            { key: 'calidad', label: '5. Gestión de riesgos y seguridad del paciente (PHVA)' }
          ].map((crit) => (
            <div key={crit.key} className="text-xs">
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>{crit.label}</span>
                <span className="font-mono text-blue-800">{rubricScores[crit.key]} / 5.0</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="0.1"
                value={rubricScores[crit.key]}
                onChange={(e) =>
                  setRubricScores({ ...rubricScores, [crit.key]: Number(e.target.value) })
                }
                className="w-full accent-blue-700"
              />
            </div>
          ))}

          <button
            onClick={handleApplyRubric}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            Registrar Calificación en Libro Académico
          </button>
        </div>

        {/* Calificaciones y Gestión de Equipos */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Calificaciones Registradas (Escala 1.0 – 5.0)</h3>
            <div className="space-y-2">
              {simState.progresoAcademico.calificaciones.map((cal) => (
                <div key={cal.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{cal.actividad}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">{cal.criterio}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-extrabold text-sm shrink-0">
                    {cal.nota}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateTeam} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">Equipos Colaborativos Asignados al Escenario</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Nombre del Equipo (Ej. Equipo Gamma)"
                className="p-2 border border-slate-300 rounded-xl text-xs"
              />
              <input
                type="text"
                value={teamMembers}
                onChange={(e) => setTeamMembers(e.target.value)}
                placeholder="Integrantes (separados por coma)"
                className="p-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              + Crear Equipo Colaborativo
            </button>

            <div className="space-y-2 pt-2">
              {simState.progresoAcademico.equiposDocente.map((eq) => (
                <div key={eq.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{eq.nombre}</p>
                    <p className="text-[11px] text-slate-500">{eq.integrantes} · {eq.rolAsignado}</p>
                  </div>
                  <span className="font-mono font-bold text-blue-800">{eq.notaRubrica}/5.0</span>
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>

      {/* Bitácora Completa de Auditoría de Decisiones */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <History className="w-4 h-4 text-blue-700" />
          Bitácora de Auditoría y Trazabilidad de Decisiones ({simState.decisionesHistorial.length})
        </h3>
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {simState.decisionesHistorial.map((dec) => (
            <div key={dec.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-900">
                <span>
                  [Día {dec.dia}] {dec.modulo} — {dec.cargo}
                </span>
                <span className="text-[11px] font-mono text-slate-500">{dec.id}</span>
              </div>
              <p className="text-slate-800 mt-1">{dec.accion}</p>
              <p className="text-slate-600 mt-0.5">
                <strong>Justificación:</strong> {dec.justificacion}
              </p>
              <p className="text-emerald-800 mt-0.5">
                <strong>Consecuencia / Resultado:</strong> {dec.impacto}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
