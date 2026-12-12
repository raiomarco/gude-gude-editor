"""Mantém um único processo no CPU 6, ocupado por 25% de cada janela de 100 ms."""
from time import perf_counter, sleep

while True:
    inicio = perf_counter()
    while perf_counter() - inicio < 0.025:
        pass
    sleep(max(0, 0.100 - (perf_counter() - inicio)))
