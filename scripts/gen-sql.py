#!/usr/bin/env python3
"""Generate a PostgreSQL DDL script from prisma/schema.prisma.

The sandbox this project was built in cannot download Prisma's schema engine,
so the initial migration is generated with this small, schema-specific
translator. It follows Prisma's own naming conventions so `prisma migrate`
keeps working later on a machine that has the engine.
"""
import re
import sys

src = open(sys.argv[1] if len(sys.argv) > 1 else "prisma/schema.prisma").read()
src = re.sub(r"//[^\n]*", "", src)

enums = {m.group(1): re.findall(r"^\s*(\w+)\s*$", m.group(2), re.M) for m in re.finditer(r"enum (\w+) \{([^}]*)\}", src)}
models = {m.group(1): m.group(2) for m in re.finditer(r"model (\w+) \{([^}]*)\}", src)}

SCALAR = {"String": "TEXT", "Int": "INTEGER", "Boolean": "BOOLEAN", "DateTime": "TIMESTAMP(3)", "Json": "JSONB", "Float": "DOUBLE PRECISION"}
ON = {"Cascade": "CASCADE", "SetNull": "SET NULL", "Restrict": "RESTRICT", "NoAction": "NO ACTION"}

out = []
for name, vals in enums.items():
    out.append(f'CREATE TYPE "{name}" AS ENUM (' + ", ".join(f"'{v}'" for v in vals) + ");")
out.append("")

fks, idx = [], []
for model, body in models.items():
    cols, pk = [], None
    for line in body.strip().splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith("@@"):
            m = re.match(r"@@(index|unique)\(\[([^\]]+)\]", line)
            if m:
                fields = [f.strip() for f in m.group(2).split(",")]
                kind = "UNIQUE INDEX" if m.group(1) == "unique" else "INDEX"
                suffix = "key" if m.group(1) == "unique" else "idx"
                idx.append(f'CREATE {kind} "{model}_{"_".join(fields)}_{suffix}" ON "{model}"(' + ", ".join(f'"{f}"' for f in fields) + ");")
            continue
        parts = line.split(None, 2)
        fname, ftype = parts[0], parts[1]
        attrs = parts[2] if len(parts) > 2 else ""
        base = ftype.rstrip("?").rstrip("[]")
        if ftype.endswith("[]"):
            continue
        rel = re.search(r"@relation\(([^)]*)\)", attrs)
        if base in models:
            if rel and "fields:" in rel.group(1):
                f = re.search(r"fields: \[([^\]]+)\]", rel.group(1)).group(1).strip()
                r = re.search(r"references: \[([^\]]+)\]", rel.group(1)).group(1).strip()
                od = re.search(r"onDelete: (\w+)", rel.group(1))
                ondel = ON[od.group(1)] if od else ("SET NULL" if ftype.endswith("?") else "RESTRICT")
                fks.append(f'ALTER TABLE "{model}" ADD CONSTRAINT "{model}_{f}_fkey" FOREIGN KEY ("{f}") REFERENCES "{base}"("{r}") ON DELETE {ondel} ON UPDATE CASCADE;')
            continue
        sqltype = f'"{base}"' if base in enums else SCALAR[base]
        col = f'    "{fname}" {sqltype}'
        if not ftype.endswith("?"):
            col += " NOT NULL"
        d = re.search(r"@default\(([^)]*\)?)\)", attrs)
        if d:
            val = d.group(1)
            if val == "now()":
                col += " DEFAULT CURRENT_TIMESTAMP"
            elif val in ("cuid()", "uuid()"):
                pass
            elif val in ("true", "false") or re.fullmatch(r"-?\d+(\.\d+)?", val):
                col += f" DEFAULT {val}"
            elif base in enums:
                col += f" DEFAULT '{val}'"
            else:
                col += f" DEFAULT {val}"
        cols.append(col)
        if "@id" in attrs:
            pk = fname
        if "@unique" in attrs:
            idx.append(f'CREATE UNIQUE INDEX "{model}_{fname}_key" ON "{model}"("{fname}");')
    cols.append(f'    CONSTRAINT "{model}_pkey" PRIMARY KEY ("{pk}")')
    out.append(f'CREATE TABLE "{model}" (\n' + ",\n".join(cols) + "\n);\n")

print("\n".join(out + idx + [""] + fks))
