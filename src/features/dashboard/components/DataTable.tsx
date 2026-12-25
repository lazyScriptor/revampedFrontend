import { useState, type ReactNode } from "react";
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel } from "@mui/material";
import { nums } from "./look";

export interface Field<T> {
  label: string;
  /** Used to sort, and shown when there is no `show`. */
  value: (row: T) => string | number;
  show?: (row: T) => ReactNode;
  right?: boolean;
}

/** The complete figures behind a picture. Starts in the server's order; any column sorts. */
export function DataTable<T>({ rows, fields, rowKey }: { rows: T[]; fields: Field<T>[]; rowKey: (row: T) => string | number }) {
  const [sort, setSort] = useState<{ i: number; up: boolean } | null>(null);
  const sorted = sort
    ? [...rows].sort((a, b) => {
        const x = fields[sort.i].value(a);
        const y = fields[sort.i].value(b);
        const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
        return sort.up ? d : -d;
      })
    : rows;
  return (
    <TableContainer>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            {fields.map((f, i) => (
              <TableCell key={f.label} align={f.right ? "right" : "left"} sortDirection={sort?.i === i ? (sort.up ? "asc" : "desc") : false} sx={{ fontWeight: 800, bgcolor: "background.paper" }}>
                <TableSortLabel
                  active={sort?.i === i}
                  direction={sort?.i === i && sort.up ? "asc" : "desc"}
                  onClick={() => setSort({ i, up: sort?.i === i ? !sort.up : false })}
                  sx={{ minHeight: 44 }}
                >
                  {f.label}
                </TableSortLabel>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map((row) => (
            <TableRow key={rowKey(row)}>
              {fields.map((f) => (
                <TableCell key={f.label} align={f.right ? "right" : "left"} sx={nums}>
                  <Box component="span">{f.show ? f.show(row) : f.value(row)}</Box>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
