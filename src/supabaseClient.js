import { createClient } from '@supabase/supabase-js'

// Aquí extraemos los valores del archivo .env usando la sintaxis de Vite
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Pasamos esas constantes al cliente
export const supabase = createClient(supabaseUrl, supabaseAnonKey)