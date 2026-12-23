import pathlib, sys
p, n = pathlib.Path(sys.argv[1]), int(sys.argv[2])
s, de = p.read_text(), "+ sx + 18 - x0) * s) + 4;"
assert s.count(de) == 1
p.write_text(s.replace(de, f"+ sx + 18 - x0) * s) + 4 - {n};"))
