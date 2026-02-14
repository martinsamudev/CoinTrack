CoinTrack

**CoinTrack** es una solución PWA (Progressive Web App) diseñada para la gestión financiera personal, enfocada en la simplicidad, la velocidad de registro y el control de objetivos de ahorro.

- **Frontend**: [React.js](https://reactjs.org/) (Vite)
- **Estilos**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Base de Datos & Auth**: [Supabase](https://supabase.com/) (PostgreSQL)
- **Gráficas**: [Recharts](https://recharts.org/)
- **Despliegue**: [Vercel](https://vercel.com/)

## ✨ Funcionalidades Clave

- **Gestión Mensual**: Filtrado inteligente de ingresos y gastos por mes y año.
- **Sistema de Huchas**: Seguimiento dinámico de metas de ahorro con cálculo de progreso en tiempo real.
- **Persistencia Asíncrona**: Sincronización inmediata con la base de datos para evitar pérdida de información.
- **Recordatorios**: Panel de gestión de eventos financieros próximos.
- **Arquitectura Segura**: Protección de datos mediante Row Level Security (RLS) en base de datos.

## 🚀 Instalación y Configuración Local

Si deseas ejecutar este proyecto localmente, sigue estos pasos:

1. Clonar el repositorio
2. Instalar dependencias - npm install
3. Registrate en Supabase o si ya estas registrado crea un proyecto CoinTrack
4. Configurar variables de entorno
    - Crea un archivo llamado ".env.local" en la raiz del proyecto y añade tus credenciales de Supabase
        VITE_SUPABASE_URL=tu_url_de_proyecto
        VITE_SUPABASE_ANON_KEY=tu_clave_publica_anon
5. Estructura de la base de datos
    Para que la app funcione debe de tener las siguientes tablas:
        - gastos: (id, nombre, cantidad, tipo, user_id, created_at)
        - metas: (id, nombre, objetivo, user_id)
        - recordatorios: (id, titulo, fecha_limite, completado, user_id)

        O si quieres copia y lanza en SQL Editor de Supabase lo siguiente:
            -- Tabla de Gastos/Ingresos
            create table gastos (
            id uuid default gen_random_uuid() primary key,
            nombre text,
            cantidad decimal,
            tipo text, -- 'gasto' o 'ingreso'
            user_id uuid references auth.users(id),
            created_at timestamp with time zone default now()
            );

            -- Tabla de Metas (Huchas)
            create table metas (
            id uuid default gen_random_uuid() primary key,
            nombre text,
            objetivo decimal,
            user_id uuid references auth.users(id)
            );

            -- Tabla de Recordatorios
            create table recordatorios (
            id uuid default gen_random_uuid() primary key,
            titulo text,
            fecha_limite date,
            completado boolean default false,
            user_id uuid references auth.users(id)
            );
6. Lanza la aplicacion:
    Abre una terminal donde hayas clonado el repositorio y lanza
    "npm run dev"


Proyecto desplegado en [https://portfolio-martinsamu.vercel.app/]