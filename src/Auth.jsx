import { useState } from 'react'
import { supabase } from './supabaseClient'

export default function Auth() {
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) alert(error.message)
    setLoading(false)
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) alert('Revisa tu email para confirmar el registro')
    else alert('¡Registro con éxito!')
    setLoading(false)
  }

  const handleResetPassword = async () => {
    if (!email) return alert('Introduce tu email primero')
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) alert(error.message)
    else alert('Email de recuperación enviado')
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 text-slate-300 font-sans">
      <div className="max-w-sm w-full space-y-8 text-center">
        <div>
          <h2 className="text-xl font-light tracking-[0.5em] text-white uppercase">COINTRACK</h2>
          <div className="h-[1px] w-8 bg-blue-600 mx-auto mt-4"></div>
        </div>

        <form className="space-y-4">
          <input 
            type="email" placeholder="Email" value={email}
            className="w-full bg-transparent border-b border-white/10 p-4 outline-none text-white font-light focus:border-blue-600 transition-all text-sm"
            onChange={(e) => setEmail(e.target.value)} 
          />
          <input 
            type="password" placeholder="Contraseña" value={password}
            className="w-full bg-transparent border-b border-white/10 p-4 outline-none text-white font-light focus:border-blue-600 transition-all text-sm"
            onChange={(e) => setPassword(e.target.value)} 
          />
          
          <div className="pt-6 space-y-3">
            <button onClick={handleLogin} disabled={loading} className="w-full bg-white text-black p-4 rounded-2xl font-black text-[10px] tracking-[0.3em] uppercase hover:bg-blue-600 hover:text-white transition-all">
              {loading ? '...' : 'ENTRAR'}
            </button>
            <button onClick={handleSignUp} disabled={loading} className="w-full text-[9px] font-bold text-slate-500 hover:text-white tracking-widest uppercase">
              Crear cuenta nueva
            </button>
            <button type="button" onClick={handleResetPassword} className="block w-full text-[9px] text-slate-700 hover:text-blue-400 transition-colors uppercase font-bold">
              ¿Olvidaste tu contraseña?
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}