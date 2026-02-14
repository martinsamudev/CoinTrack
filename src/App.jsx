import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from './supabaseClient'
import Auth from './Auth'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'

const App = () => {
  const [session, setSession] = useState(null)
  const [tab, setTab] = useState('cartera')
  const [lang, setLang] = useState('es')
  const [movimientos, setMovimientos] = useState([])
  const [metas, setMetas] = useState([])
  const [recordatorios, setRecordatorios] = useState([])
  
  const [mesActual, setMesActual] = useState(new Date().getMonth())
  const [anioActual, setAnioActual] = useState(new Date().getFullYear())

  // Form Recordatorios
  const [nuevoRecTitulo, setNuevoRecTitulo] = useState('')
  const [nuevoRecFecha, setNuevoRecFecha] = useState('')

  // Form Huchas
  const [nuevaHuchaNombre, setNuevaHuchaNombre] = useState('')
  const [nuevaHuchaObjetivo, setNuevaHuchaObjetivo] = useState('')

  // States Form Operar
  const [nombre, setNombre] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [tipo, setTipo] = useState('gasto')
  const [fechaManual, setFechaManual] = useState(new Date().toISOString().split('T')[0])
  const [cantAhorro, setCantAhorro] = useState({})

  const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    supabase.auth.onAuthStateChange((_event, session) => setSession(session))
  }, [])

  const fetchData = useCallback(async () => {
    if (!session?.user) return
    const { data: movs } = await supabase.from('gastos').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false })
    const { data: mts } = await supabase.from('metas').select('*').eq('user_id', session.user.id)
    const { data: recs } = await supabase.from('recordatorios').select('*').eq('user_id', session.user.id).eq('completado', false).order('fecha_limite', { ascending: true })
    setMovimientos(movs || [])
    setMetas(mts || [])
    setRecordatorios(recs || [])
  }, [session])

  useEffect(() => { fetchData() }, [fetchData])

  const metasCalculadas = useMemo(() => {
    return metas.map(m => {
      const ahorroReal = movimientos
        .filter(mov => mov.nombre === `Hucha: ${m.nombre}` && mov.tipo === 'gasto')
        .reduce((acc, mov) => acc + Number(mov.cantidad), 0)
      return { ...m, ahorrado: ahorroReal }
    })
  }, [metas, movimientos])

  const statsMes = useMemo(() => {
    const filtrados = movimientos.filter(m => {
      const d = new Date(m.created_at)
      return d.getMonth() === mesActual && d.getFullYear() === anioActual
    })
    const ingresos = filtrados.filter(m => m.tipo === 'ingreso').reduce((acc, m) => acc + Number(m.cantidad), 0)
    const gastos = filtrados.filter(m => m.tipo === 'gasto').reduce((acc, m) => acc + Number(m.cantidad), 0)
    let tempSaldo = 0
    const historico = [...filtrados].reverse().map(m => {
      tempSaldo += m.tipo === 'ingreso' ? Number(m.cantidad) : -Number(m.cantidad)
      return { saldo: tempSaldo }
    })
    return { balance: ingresos - gastos, ingresos, gastos, historico, filtrados }
  }, [movimientos, mesActual, anioActual])

  const aportarAMeta = async (meta) => {
    const monto = parseFloat(cantAhorro[meta.id])
    if (!monto || monto <= 0) return
    await supabase.from('gastos').insert([{ 
      nombre: `Hucha: ${meta.nombre}`, 
      cantidad: monto, 
      tipo: 'gasto', 
      categoria: 'Ahorro', 
      user_id: session.user.id,
      created_at: new Date().toISOString() 
    }])
    setCantAhorro({ ...cantAhorro, [meta.id]: '' })
    fetchData()
  }

  const crearHucha = async (e) => {
    e.preventDefault()
    if(!nuevaHuchaNombre || !nuevaHuchaObjetivo) return
    await supabase.from('metas').insert([{ nombre: nuevaHuchaNombre, objetivo: parseFloat(nuevaHuchaObjetivo), user_id: session.user.id }])
    setNuevaHuchaNombre(''); setNuevaHuchaObjetivo('')
    fetchData()
  }

  const crearRecordatorio = async (e) => {
    e.preventDefault()
    if(!nuevoRecTitulo || !nuevoRecFecha) return
    await supabase.from('recordatorios').insert([{ titulo: nuevoRecTitulo, fecha_limite: nuevoRecFecha, user_id: session.user.id }])
    setNuevoRecTitulo(''); setNuevoRecFecha('')
    fetchData()
  }

  if (!session) return <Auth />

  return (
    <div className="min-h-screen bg-[#050505] text-slate-200 pb-40 font-sans antialiased text-lg">
      
      {/* HEADER */}
      <header className="p-8 flex justify-between items-center max-w-4xl mx-auto border-b border-white/5">
        <h1 className="text-white text-sm font-black tracking-[0.4em] uppercase">CoinTrack</h1>
        <div className="flex gap-6 items-center">
            <button onClick={() => setLang(lang === 'es' ? 'en' : 'es')} className="text-xs font-bold border border-white/20 px-3 py-1.5 rounded uppercase">{lang}</button>
            <button onClick={() => supabase.auth.signOut()} className="text-xs font-bold text-red-500 hover:text-red-400 uppercase tracking-widest font-black transition-colors">SALIR</button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 md:p-8">
        
        {/* MI CARTERA */}
        {tab === 'cartera' && (
          <div className="space-y-10">
            <div className="flex justify-between items-center bg-[#0a0a0a] p-3 rounded-2xl border border-white/10">
                <button onClick={() => setMesActual(mesActual === 0 ? 11 : mesActual - 1)} className="p-3 text-slate-400 hover:text-white text-2xl">←</button>
                <span className="text-sm font-black uppercase tracking-widest text-white">{MESES[mesActual]} {anioActual}</span>
                <button onClick={() => setMesActual(mesActual === 11 ? 0 : mesActual + 1)} className="p-3 text-slate-400 hover:text-white text-2xl">→</button>
            </div>

            <div className="text-center py-4">
                <h2 className="text-7xl font-thin text-white tracking-tighter mb-4">{statsMes.balance.toFixed(2)}€</h2>
                <div className="flex justify-center gap-10 mt-6">
                    <div className="flex flex-col text-center">
                        <span className="text-[10px] uppercase font-black text-slate-500 tracking-widest mb-1">Ingresos</span>
                        <span className="text-emerald-400 font-bold text-xl">↑ {statsMes.ingresos.toFixed(0)}€</span>
                    </div>
                    <div className="flex flex-col text-center">
                        <span className="text-[10px] uppercase font-black text-slate-500 tracking-widest mb-1">Gastos</span>
                        <span className="text-red-400 font-bold text-xl">↓ {statsMes.gastos.toFixed(0)}€</span>
                    </div>
                </div>
            </div>

            <div className="h-40 w-full opacity-60">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={statsMes.historico}>
                        <Area type="monotone" dataKey="saldo" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} strokeWidth={2} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <div className="space-y-6">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest border-l-4 border-blue-600 pl-4">Movimientos</h3>
                <div className="space-y-3">
                    {statsMes.filtrados.map(m => (
                        <div key={m.id} className="bg-[#0c0c0c] border border-white/5 p-6 rounded-3xl flex justify-between items-center group">
                            <div className="flex-1">
                                <p className="text-lg text-white font-semibold mb-1">{m.nombre}</p>
                                <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">{new Date(m.created_at).toLocaleDateString()}</p>
                            </div>
                            <div className="flex items-center gap-6">
                                <span className={`font-mono text-lg font-black ${m.tipo === 'ingreso' ? 'text-emerald-400' : 'text-slate-300'}`}>
                                    {m.tipo === 'ingreso' ? '+' : '-'}{m.cantidad.toFixed(2)}€
                                </span>
                                <div className="flex gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={async () => {
                                        const n = prompt("Nuevo nombre:", m.nombre); const c = prompt("Nueva cantidad:", m.cantidad);
                                        if(n && c) { await supabase.from('gastos').update({nombre: n, cantidad: parseFloat(c)}).eq('id', m.id); fetchData(); }
                                    }} className="text-blue-500 text-xl">✎</button>
                                    <button onClick={async () => { if(confirm("¿Eliminar?")) { await supabase.from('gastos').delete().eq('id', m.id); fetchData(); }}} className="text-red-900 text-xl">✕</button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          </div>
        )}

        {/* OPERAR */}
        {tab === 'operar' && (
          <div className="space-y-10">
            <form className="space-y-8 bg-[#0a0a0a] p-10 rounded-[3rem] border border-white/10" onSubmit={async (e) => {
                e.preventDefault();
                if(!nombre || !cantidad) return;
                const fechaFinal = new Date(fechaManual).toISOString();
                await supabase.from('gastos').insert([{ nombre, cantidad: parseFloat(cantidad), tipo, user_id: session.user.id, created_at: fechaFinal }]);
                setNombre(''); setCantidad(''); setTab('cartera'); fetchData();
            }}>
                <div className="flex bg-black p-2 border border-white/10 rounded-3xl">
                    <button type="button" onClick={()=>setTipo('gasto')} className={`flex-1 py-5 text-xs font-black rounded-2xl transition-all ${tipo === 'gasto' ? 'bg-white text-black' : 'text-slate-600'}`}>GASTO</button>
                    <button type="button" onClick={()=>setTipo('ingreso')} className={`flex-1 py-5 text-xs font-black rounded-2xl transition-all ${tipo === 'ingreso' ? 'bg-white text-black' : 'text-slate-600'}`}>INGRESO</button>
                </div>
                <div className="space-y-6">
                  <input className="w-full bg-[#111] border border-white/10 p-5 rounded-2xl text-white text-xl outline-none focus:border-blue-600" value={nombre} onChange={e=>setNombre(e.target.value)} placeholder="Concepto" />
                  <input type="number" step="0.01" className="w-full bg-transparent border-b-2 border-white/10 p-5 text-white text-6xl font-thin outline-none" value={cantidad} onChange={e=>setCantidad(e.target.value)} placeholder="0.00 €" />
                  <div className="space-y-3 pt-4">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-2">Fecha del Movimiento</label>
                    <input type="date" className="w-full bg-[#111] border border-white/10 p-5 rounded-2xl text-white text-lg outline-none" value={fechaManual} onChange={e=>setFechaManual(e.target.value)} />
                  </div>
                </div>
                <button className="w-full bg-blue-600 text-white py-6 rounded-3xl font-black text-sm tracking-widest uppercase shadow-2xl">Registrar</button>
            </form>
          </div>
        )}

        {/* HUCHAS */}
        {tab === 'huchas' && (
          <div className="space-y-10">
             {/* FORMULARIO INTEGRADO HUCHAS */}
             <div className="bg-[#0a0a0a] border border-white/10 p-8 rounded-[2.5rem] space-y-6">
                <h3 className="text-xs font-black text-white uppercase tracking-widest text-center">Crear Nueva Hucha</h3>
                <div className="grid grid-cols-1 gap-4">
                  <input className="bg-black border border-white/10 p-5 rounded-2xl text-white text-lg outline-none focus:border-blue-600" placeholder="Nombre de la hucha" value={nuevaHuchaNombre} onChange={e=>setNuevaHuchaNombre(e.target.value)} />
                  <input type="number" className="bg-black border border-white/10 p-5 rounded-2xl text-white text-lg outline-none focus:border-blue-600" placeholder="Objetivo €" value={nuevaHuchaObjetivo} onChange={e=>setNuevaHuchaObjetivo(e.target.value)} />
                  <button onClick={crearHucha} className="bg-white text-black py-5 rounded-2xl font-black text-xs uppercase tracking-widest">Crear Hucha</button>
                </div>
             </div>

             <div className="grid gap-6">
                {metasCalculadas.map(m => {
                    const porc = Math.min((m.ahorrado / m.objetivo) * 100, 100);
                    const completada = m.ahorrado >= m.objetivo;
                    return (
                        <div key={m.id} className={`bg-[#0a0a0a] border p-8 rounded-[2.5rem] space-y-6 group transition-all ${completada ? 'border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.05)]' : 'border-white/5'}`}>
                            <div className="flex justify-between items-start">
                                <div className="space-y-2">
                                    <p className="text-xl font-black uppercase text-white tracking-tight">{m.nombre}</p>
                                    <p className="text-sm font-bold text-slate-500 font-mono italic">{m.ahorrado.toFixed(0)}€ / {m.objetivo}€</p>
                                </div>
                                <div className="flex gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={async () => {
                                        const n = prompt("Nuevo nombre:", m.nombre); const o = prompt("Nuevo objetivo:", m.objetivo);
                                        if(n && o) { await supabase.from('metas').update({nombre: n, objetivo: parseFloat(o)}).eq('id', m.id); fetchData(); }
                                    }} className="text-slate-400 text-xl">✎</button>
                                    <button onClick={async () => { if(confirm("¿Eliminar?")) { await supabase.from('metas').delete().eq('id', m.id); fetchData(); }}} className="text-red-900 text-xl">✕</button>
                                </div>
                            </div>
                            <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className={`h-full transition-all duration-1000 ${completada ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-blue-600'}`} style={{width: `${porc}%`}}></div>
                            </div>
                            {!completada ? (
                                <div className="flex gap-3 pt-2">
                                    <input type="number" className="flex-1 bg-black border border-white/10 p-4 rounded-2xl text-lg outline-none" placeholder="Añadir..." value={cantAhorro[m.id] || ''} onChange={(e) => setCantAhorro({...cantAhorro, [m.id]: e.target.value})} />
                                    <button onClick={() => aportarAMeta(m)} className="bg-white text-black px-8 rounded-2xl text-xs font-black uppercase tracking-tighter">Ahorrar</button>
                                </div>
                            ) : (
                                <div className="bg-emerald-500/10 py-5 rounded-3xl border border-emerald-500/20 text-center">
                                    <p className="text-xs font-black text-emerald-500 tracking-[0.3em] uppercase italic">¡Objetivo alcanzado! 🏆</p>
                                </div>
                            )}
                        </div>
                    )
                })}
             </div>
          </div>
        )}

        {/* RECORDATORIOS */}
        {tab === 'recordatorios' && (
          <div className="space-y-10">
             {/* FORMULARIO INTEGRADO RECORDATORIOS */}
             <div className="bg-[#0a0a0a] border border-white/10 p-8 rounded-[2.5rem] space-y-6">
                <h3 className="text-xs font-black text-white uppercase tracking-widest text-center">Nuevo Recordatorio</h3>
                <div className="grid grid-cols-1 gap-4">
                  <input className="bg-black border border-white/10 p-5 rounded-2xl text-white text-lg outline-none focus:border-blue-600" placeholder="¿Qué quieres recordar?" value={nuevoRecTitulo} onChange={e=>setNuevoRecTitulo(e.target.value)} />
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-2">Fecha límite</label>
                    <input type="date" className="w-full bg-black border border-white/10 p-5 rounded-2xl text-white text-lg outline-none" value={nuevoRecFecha} onChange={e=>setNuevoRecFecha(e.target.value)} />
                  </div>
                  <button onClick={crearRecordatorio} className="bg-blue-600 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest mt-2 shadow-lg">Guardar Recordatorio</button>
                </div>
             </div>

            <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest border-l-4 border-blue-600 pl-4">Pendientes</h3>
                {recordatorios.map(r => (
                    <div key={r.id} className="flex justify-between items-center p-7 bg-[#0a0a0a] border border-white/5 rounded-[2rem] hover:border-white/10 transition-all">
                        <div>
                            <p className="text-xl text-white font-semibold mb-1">{r.titulo}</p>
                            <p className="text-xs text-slate-500 font-black uppercase tracking-widest">{new Date(r.fecha_limite).toLocaleDateString()}</p>
                        </div>
                        <button onClick={async () => { await supabase.from('recordatorios').update({ completado: true }).eq('id', r.id); fetchData(); }} className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 border-2 border-emerald-500/20 text-2xl hover:bg-emerald-500 hover:text-white transition-all">✓</button>
                    </div>
                ))}
            </div>
          </div>
        )}

        {/* PERFIL */}
        {tab === 'perfil' && (
          <div className="space-y-8">
            <h2 className="text-white font-black uppercase tracking-widest text-xs text-center italic">Perfil y Seguridad</h2>
            <div className="bg-[#0a0a0a] p-10 rounded-[3rem] border border-white/5 space-y-8 text-center">
                <p className="text-sm font-bold text-slate-600 tracking-tighter uppercase">{session.user.email}</p>
                <div className="space-y-4">
                    <input id="p-new" type="password" placeholder="Nueva Contraseña" className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none text-white text-lg text-center" />
                    <button onClick={async () => {
                        const p = document.getElementById('p-new').value;
                        const { error } = await supabase.auth.updateUser({ password: p });
                        alert(error ? error.message : "Contraseña actualizada");
                    }} className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-xs tracking-widest uppercase">Actualizar Seguridad</button>
                </div>
            </div>
          </div>
        )}

      </main>

      {/* NAVBAR */}
      <nav className="fixed bottom-0 left-0 right-0 bg-black/95 backdrop-blur-3xl border-t border-white/10 px-4 py-8 flex justify-between items-center z-50">
        {[
            {id: 'cartera', label: 'Cartera'},
            {id: 'huchas', label: 'Huchas'},
            {id: 'operar', label: '+', special: true},
            {id: 'recordatorios', label: 'Recordatorios'},
            {id: 'perfil', label: 'Perfil'}
        ].map(item => (
            <button key={item.id} onClick={() => setTab(item.id)} className={`transition-all duration-300 ${item.special ? 'bg-blue-600 text-white w-16 h-16 rounded-full -mt-16 text-4xl font-light shadow-2xl shadow-blue-600/40' : (tab === item.id ? 'text-white scale-110' : 'text-slate-500 hover:text-slate-300')}`}>
                <span className={item.special ? '' : 'text-[9px] font-black uppercase tracking-widest'}>{item.label}</span>
            </button>
        ))}
      </nav>

    </div>
  )
}

export default App