# GESTIÓN SALUD 360° — Laboratorio Virtual de Gerencia en Salud

Proyecto web completo (React + TypeScript + Vite + Tailwind CSS v4) listo para desplegar en Vercel, Netlify o Firebase Hosting conservando los 11 módulos, gráficos, simulador de 10 pasos, Tutor IA y persistencia en Firestore.

## 1. Ejecución local
1. Descomprime esta carpeta y abre una terminal dentro de ella.
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. (Opcional) Copia `.env.example` a `.env` y pega tu `VITE_GEMINI_API_KEY` (obtenida en Google AI Studio) y tu `VITE_FIREBASE_CONFIG` (objeto JSON de tu proyecto Firebase en una sola línea).
4. Inicia el servidor local:
   ```bash
   npm run dev
   ```

## 2. Despliegue en la nube (Vercel / Netlify)
1. Sube esta carpeta a un repositorio en **GitHub**.
2. Importa el repositorio en **Vercel** o **Netlify**.
3. En la sección **Environment Variables**, agrega:
   - `VITE_GEMINI_API_KEY`: tu clave de API de Gemini.
   - `VITE_FIREBASE_CONFIG`: el JSON de configuración de Firebase (opcional; si no se agrega, la app opera en modo sesión en memoria).
   - `VITE_APP_ID`: `gestion-salud-360-ese`
4. Haz clic en **Deploy**.
