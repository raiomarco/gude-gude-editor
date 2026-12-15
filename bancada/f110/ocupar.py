import time
while True:
    inicio=time.monotonic()
    while time.monotonic()-inicio<.025:
        pass
    time.sleep(.075)
