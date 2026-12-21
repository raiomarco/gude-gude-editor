// Executadas no Chromium, antes dos módulos do jogo.
export function iniciar(fixar) {
  const agora = performance.now.bind(performance)
  const agendar = window.setTimeout
  window.lotes = []
  window.setTimeout = (f,ms,...args) => {
    if (f?.name !== 'lote') return agendar(f,ms,...args)
    return agendar(()=>{
      const inicio=agora()
      const relogio=performance.now
      performance.now=agora
      try { f() } finally { performance.now=relogio }
      lotes.push(agora()-inicio)
    },ms)
  }
  Math.random = () => (123456789 - 100000000 + 0.5) / 4194967295
  if (fixar) performance.now = () => 1000
  const fila = new Map()
  let id = 0
  window.requestAnimationFrame = f => { fila.set(++id,f); return id }
  window.cancelAnimationFrame = i => fila.delete(i)
  window.quadroF135 = () => {
    const atual = [...fila.values()]
    fila.clear()
    for (const f of atual) f(1000)
  }
  const enviar = Worker.prototype.postMessage
  Worker.prototype.postMessage = function(m,...args) {
    if (m.acao === 'criar') {
      if (m.pista?.ladoDasParedes?.length !== m.pista?.paredes.length) throw Error('Worker sem lados')
      window.workerF135 = this
      window.rodadaF135 = m.rodada
    }
    return enviar.call(this,m,...args)
  }
}

export async function editar({pista,codigo,modo,atraso}) {
  const B = await import('./blocos.js')
  const $ = s => document.querySelector(s)
  const ed = editorDeCima, t = testeDoEditor
  const ms = {}
  function medir(nome,f) {
    const a = performance.now()
    f()
    ms[nome] = performance.now()-a
  }
  if (codigo) $('.ext-campo').value = codigo
  medir('abrir',()=>codigo ? $('.ext-abrir button').click() : abrirF135(B.PISTAS_OFICIAIS[pista]))
  if (!ed.rascunho) throw Error($('.ext-erro').textContent)
  const erros = () => ed.analise.erros.filter(e=>!e.semFinal).map(e=>e.texto)
  const iniciais = erros()
  const tecla = (key,ctrlKey=false) => dispatchEvent(new KeyboardEvent('keydown',{key,ctrlKey}))
  const undo = () => tecla('z',true)
  const foto = () => JSON.stringify(ed.rascunho.blocos)
  const antes = foto()
  const bloco = ed.rascunho.blocos.find(b=>b.tipo==='canhao') || ed.rascunho.blocos.at(-1)
  ed.marcados.add(bloco.id)
  medir('girar',()=>tecla('e'))
  const depois = foto()
  if (antes===depois) throw Error('Não girou')
  let voltou
  medir('historico',()=>{ undo(); voltou=ed.rascunho.blocos; tecla('y',true) })
  if (JSON.stringify(voltou)!==antes || foto()!==depois) throw Error('Histórico')
  // Volta à geometria válida. Para a corrida, deixa uma alteração real no tema.
  undo()
  if (foto()!==antes) throw Error('Não restaurou')
  if (modo==='corrida') {
    const tema = ed.rascunho.tema
    $('#ed-tema').click()
    $('#ed-temas button:not(.escolhido):enabled').click()
    if (ed.rascunho.tema===tema) throw Error('Tema não mudou')
  }
  ed.marcados.clear()
  const pendente = ed.analise.pista.ladoDasParedes===null
  const hash = async seletor => {
    const c = $(seletor)
    const rgba = c.getContext('2d').getImageData(0,0,c.width,c.height).data
    if (!rgba.some(x=>x)) throw Error('Tela vazia')
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba)),x=>x.toString(16).padStart(2,'0')).join('')
  }
  const hashes = {}
  if (modo==='imagem') { quadroF135(); hashes.editor = await hash('#ed-tela') }
  $('#teste-quantas').value = 1000
  const resultado = {ms,pendente,hashes,iniciais,blocos:ed.rascunho.blocos.length}
  if (iniciais.length) {
    if (pista!=='cima4' || ed.analise.erros.some(e=>!e.campo)) throw Error(JSON.stringify(iniciais))
    $('#ed-testar').click()
    if (t.pista) throw Error('Aceitou fora do campo')
    // Apenas na bancada, libere a área para exercitar o Testar da oficial inteira.
    window.campoF135 = true
  }
  if (atraso) await new Promise(r=>setTimeout(r,atraso))
  Object.assign(resultado,{atraso,lotes,pronta:!!ed.analise.pista.ladoDasParedes})
  medir('testar',()=>$('#ed-testar').click())
  if (!t.pista || t.pista.ladoDasParedes?.length!==t.pista.paredes.length) throw Error('Testar '+JSON.stringify(erros()))
  resultado.reuso = t.pista===ed.analise.pista
  if (modo==='ganho') return resultado
  const limite = Date.now()+60000
  while (!t.sim && !t.erro && Date.now()<limite) await new Promise(r=>setTimeout(r,10))
  if (!t.sim || t.erro || t.sim.bolinhas.length!==1000) throw Error('Simulação '+$('#teste-situacao').textContent)
  if (modo==='imagem') {
    quadroF135()
    hashes.simples = await hash('#teste-tela')
    $('[data-modo="3d"]').click()
    quadroF135()
    if (t.erro || !t.desenho || t.modo!=='3d') throw Error('Falha no 3D')
    hashes.tresD = await hash('#teste-tela')
  }
  if (modo==='corrida') {
    const worker = location.search==='?worker=1'
    if (worker!==!!t.motor || t.sim.passos!==0) throw Error('Motor incorreto')
    $('#teste-largar').click()
    if (worker) {
      await t.motor.esperarAcao()
      if (!t.sim.largou) throw Error('Não largou')
      const rodada = window.rodadaF135
      const fim = new Promise((ok,falha)=>workerF135.addEventListener('message',({data:m})=>{
        if (m.acao==='falhou') falha(Error(m.mensagem))
        if (m.acao==='assinatura' && m.rodada===rodada) ok(m)
      }))
      while (t.sim.passos<3600) {
        if (t.sim.passos<=3592) t.motor.adiantar()
        if (await t.motor.avancar()===false) throw Error('Falha no avanço')
      }
      workerF135.postMessage({acao:'assinatura',rodada})
      resultado.corrida = await fim
    } else {
      const F = await import('./fisica.js')
      if (!t.sim.largou) throw Error('Não largou')
      while (t.sim.passos<3600) F.passo(t.sim)
      resultado.corrida = {passos:t.sim.passos,assinatura:F.assinatura(t.sim)}
    }
    const lados = t.pista.ladoDasParedes
    $('#teste-voltar').click()
    ed.rascunho.checkpoints = [{bloco:bloco.id,x:0,y:0}]
    $('#ed-testar').click()
    const fimCheckpoint = Date.now()+60000
    while (!t.sim && !t.erro && Date.now()<fimCheckpoint) await new Promise(r=>setTimeout(r,10))
    if (t.erro || t.sim?.bolinhas.length!==30 || t.comeco!==0 || !!t.motor!==worker) throw Error('Checkpoint')
    if (t.pista.ladoDasParedes?.length!==t.pista.paredes.length ||
        JSON.stringify(lados)!==JSON.stringify(t.pista.ladoDasParedes)) throw Error('Lados do checkpoint')
    resultado.checkpoint = t.sim.bolinhas.length
  }
  return resultado
}
