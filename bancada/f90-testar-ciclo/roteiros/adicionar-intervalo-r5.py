from pathlib import Path

pasta = Path(__file__).parent / "r5/bancada/rodada-v2.9"
fonte = (pasta / "pagina.mjs").read_text()
ponto = '    $("teste-voltar").click();\n    $("ed-testar").click();'
assert fonte.count(ponto) == 1
(pasta / "pagina-f90.mjs").write_text(
    fonte.replace(ponto, '    $("teste-voltar").click();\n    await window.f42Passo();\n    $("ed-testar").click();')
)
