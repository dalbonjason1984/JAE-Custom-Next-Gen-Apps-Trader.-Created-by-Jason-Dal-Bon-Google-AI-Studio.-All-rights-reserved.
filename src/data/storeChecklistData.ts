import { StorePlatformId } from '../types/jae';

export interface StoreChecklistRequirement {
  id: string;
  label: string;
  detail: string;
}

export interface StorePlatformSpec {
  id: StorePlatformId;
  name: string;
  category: string;
  summary: string;
  requirements: StoreChecklistRequirement[];
}

export const INITIAL_INTERNAL_SUBCATEGORIES: string[] = [
  'Core Engine',
  'HUD & Visuals',
  'Telemetry & Analytics',
  'AI Routing & Bridges',
  'Security & Auth',
  'Commerce & Publishing',
];

export const STORE_PLATFORM_CHECKLISTS: StorePlatformSpec[] = [
  {
    id: 'session_standalone',
    name: 'Sesión & Distribución Standalone',
    category: 'Ejecución Privada / PWA',
    summary: 'Requisitos para ejecución offline autónoma, sandbox seguro y control de integridad.',
    requirements: [
      { id: 'ss-doctype', label: 'Estructura HTML5 + Viewport responsivo', detail: 'Incluye <!doctype html> y meta viewport.' },
      { id: 'ss-csp', label: 'Aislamiento Sandbox & CSP', detail: 'Sin secretos literales ni dependencias externas frágiles.' },
      { id: 'ss-sha', label: 'Firma de integridad SHA-256', detail: 'Checksum verificado y pie Created by Jason Dal Bon.' },
      { id: 'ss-offline', label: 'Operación offline verificada', detail: 'Probado en Studio Mónaco sin errores de consola.' },
    ],
  },
  {
    id: 'direct_sale',
    name: 'Venta Directa & Compra Única',
    category: 'Comercialización',
    summary: 'Preparación comercial para licencias perpetuas, facturas y entrega por descarga.',
    requirements: [
      { id: 'ds-price', label: 'Precio y SKU comercial definido', detail: 'Tarifa USD y términos de licencia asignados.' },
      { id: 'ds-rights', label: 'Titularidad & Copyright explícito', detail: 'Created by Jason Dal Bon, all rights reserved.' },
      { id: 'ds-payload', label: 'Conector Base44 / Checkout listo', detail: 'Enlace de pago o factura JSON exportable.' },
    ],
  },
  {
    id: 'subscription',
    name: 'Publicación por Suscripción (SaaS)',
    category: 'Ingresos Recurrentes',
    summary: 'Controles para planes mensuales/anuales, cuotas FinOps y aislamiento por tenant.',
    requirements: [
      { id: 'sub-tier', label: 'Plan mensual / anual configurado', detail: 'Periodicidad y límites de asientos definidos.' },
      { id: 'sub-rls', label: 'Aislamiento RLS & Control de acceso', detail: 'Políticas por usuario en Supabase/Firestore.' },
      { id: 'sub-finops', label: 'Límite FinOps Circuit Breaker', detail: 'Tope de consumo por suscriptor verificado.' },
    ],
  },
  {
    id: 'play_store',
    name: 'Google Play Store',
    category: 'Tienda Android / TWA',
    summary: 'Requisitos obligatorios para empaquetado Trusted Web Activity (.aab) y ficha Play Console.',
    requirements: [
      { id: 'ps-pkg', label: 'Application ID único (reverse domain)', detail: 'Ej. com.jaecustom.appname definido.' },
      { id: 'ps-aab', label: 'Android App Bundle (.aab) + Digital Asset Links', detail: 'assetlinks.json firmado con SHA-256.' },
      { id: 'ps-privacy', label: 'Política de Privacidad & Data Safety Form', detail: 'URL pública y declaración de datos.' },
      { id: 'ps-assets', label: 'Icono 512x512, Feature Graphic 1024x500 y IARC', detail: 'Clasificación de contenido y capturas.' },
    ],
  },
  {
    id: 'app_store',
    name: 'Apple App Store',
    category: 'Tienda iOS / macOS',
    summary: 'Requisitos de App Store Connect, Apple Developer y revisión de App Review Guidelines.',
    requirements: [
      { id: 'as-bundle', label: 'Bundle Identifier & Certificados Apple Developer', detail: 'Provisioning profile válido.' },
      { id: 'as-privacy', label: 'App Privacy Nutrition Labels', detail: 'Declaración exacta de recopilación de datos.' },
      { id: 'as-42', label: 'Cumplimiento Guideline 4.2 (Minimum Functionality)', detail: 'Experiencia nativa/interactiva completa.' },
      { id: 'as-testflight', label: 'Build validado en TestFlight & Capturas', detail: 'Revisión previa sin advertencias.' },
    ],
  },
  {
    id: 'palm_store',
    name: 'PalmStore / AppGallery / Alternativas',
    category: 'Tiendas Emergentes & APK',
    summary: 'Requisitos para PalmStore, Huawei AppGallery, Amazon Appstore y distribución directa.',
    requirements: [
      { id: 'pm-apk', label: 'APK firmado v2/v3 (ARM64-v8a / Universal)', detail: 'Sin dependencia estricta de GMS.' },
      { id: 'pm-l10n', label: 'Ficha localizada (ES / EN) & Capturas HD', detail: 'Descripción clara, categoría y soporte.' },
      { id: 'pm-compat', label: 'Compatibilidad offline y bajo consumo', detail: 'Validado en dispositivos gama media.' },
    ],
  },
  {
    id: 'web_hub',
    name: 'Web Hub / GitHub / Chrome & Similares',
    category: 'Distribución Web & Portales',
    summary: 'Empaquetado para Google Sites Master Hub, GitHub Releases, Itch.io o Chrome Web Store.',
    requirements: [
      { id: 'wh-csp', label: 'Manifest v3 / Headers CSP estrictos', detail: 'Seguridad verificada en navegador.' },
      { id: 'wh-tag', label: 'Release tag semántico firmado + Changelog', detail: 'Control de versiones en repositorio.' },
      { id: 'wh-share', label: 'Metadatos OpenGraph & Ficha compartible', detail: 'Título, descripción y vista previa listos.' },
    ],
  },
];
