"""Baixa os módulos ES exatos da F5, com WASM embutido e sem instalar dependências."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tarfile import open as abrir_tar
from urllib.request import urlopen


PASTA = Path(__file__).resolve().parent
MODULO_DA_BANCADA = "rapier2d-compat-0.14.0.es.js"
PACOTES = {
    "intermediaria": (
        "rapier2d-compat", "0.19.3", "package/rapier.mjs",
        "e4069b4caf6c19404c7de2b9464159b1c8ed272f6a4902191b8a2945ed89a8a4",
    ),
    "estavel": (
        "rapier2d-compat", "0.21.0", "package/dist/rapier.mjs",
        "ee54305ce57d5e5131b9dd4672c42ce50fea2baf245ad6efe731703c5cc05c14",
    ),
    "simd": (
        "rapier2d-simd-compat", "0.21.0", "package/dist/rapier.mjs",
        "a0baac14187103a99b06b2c22d48fa077289742d72ecf057da1c5aba32f84650",
    ),
    "deterministic": (
        "rapier2d-deterministic-compat", "0.21.0", "package/dist/rapier.mjs",
        "3cdab94005c1c90f18579715e14747982271ca50c3caa2ee6c996b4e2874d0c8",
    ),
}


for variante, (pacote, versao, membro, digest) in PACOTES.items():
    destino = PASTA / variante / MODULO_DA_BANCADA
    destino.parent.mkdir(exist_ok=True)
    if destino.is_file() and sha256(destino.read_bytes()).hexdigest() == digest:
        continue
    url = f"https://registry.npmjs.org/@dimforge/{pacote}/-/{pacote}-{versao}.tgz"
    with urlopen(url, timeout=60) as resposta:
        arquivo = BytesIO(resposta.read())
    with abrir_tar(fileobj=arquivo, mode="r:gz") as publicacao:
        dados = publicacao.extractfile(membro).read()
    if sha256(dados).hexdigest() != digest:
        raise ValueError(f"SHA-256 inesperado para {pacote}@{versao}")
    destino.write_bytes(dados)
    print(f"{pacote}@{versao}: {len(dados)} bytes")
