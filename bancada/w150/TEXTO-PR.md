Trecho para trocar no corpo do `pr/worker-testar` («Se o Worker falhar ou demorar demais»). Já conta com o conserto da largada; sem ele, a última linha não vale.

---

**Se algo falhar:**
- **O Worker falha ao abrir o Testar, ao Recomeçar ou ao trocar de checkpoint:** a pessoa vê «Carregando a física…» por mais tempo, e o Testar segue sozinho no modo normal. O aviso sai só no console. Se o Worker travar sem dar erro, a espera pode passar de um minuto.
- **O Worker falha com a pista já aberta:** aparece um aviso com os botões Recomeçar e Voltar ao editor. A corrida se perde, e Recomeçar usa o modo normal. Se ele travar sem dar erro, a imagem fica parada até 20 segundos antes do aviso.
- **O navegador tira a tela do teste, com o Worker funcionando:** aparece um aviso, e a corrida continua de onde estava quando a tela volta. Se a pessoa tinha acabado de clicar em Largar, a largada vale.

Depois de uma falha do Worker, vale o modo normal até recarregar a página.
