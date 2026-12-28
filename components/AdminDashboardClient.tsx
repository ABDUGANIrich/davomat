"use client";

import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  InputAdornment,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";

interface RowData {
  employee_id: string;
  full_name: string;
  department: string;
  username: string;
  status: "Kelgan" | "Kelmagan";
  check_in_time: string;
  check_out_time: string;
}

interface DashboardPayload {
  workDateUz: string;
  summary: { total: number; present: number; absent: number };
  employees: RowData[];
}

export default function AdminDashboardClient() {
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [queryText, setQueryText] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    open: boolean;
    msg: string;
    severity: "success" | "error";
  }>({ open: false, msg: "", severity: "success" });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Yuklashda xatolik.");
      setPayload(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yuklashda xatolik.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markManual = async (employeeId: string) => {
    setBusyId(employeeId);
    try {
      const r = await fetch("/api/admin/attendance/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employee_id: employeeId }),
      });
      const d = await r.json();
      if (!r.ok) {
        setToast({ open: true, msg: d.error || "Xatolik.", severity: "error" });
        return;
      }
      setToast({
        open: true,
        msg: d.message || "Keldi deb belgilandi.",
        severity: "success",
      });
      await load();
    } catch {
      setToast({
        open: true,
        msg: "Tarmoq xatosi yuz berdi.",
        severity: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    const items = payload?.employees ?? [];
    const q = queryText.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (x) =>
        x.full_name.toLowerCase().includes(q) ||
        x.department.toLowerCase().includes(q) ||
        x.username.toLowerCase().includes(q),
    );
  }, [payload, queryText]);

  const summaryCards = [
    {
      label: "Jami xodimlar",
      value: payload?.summary.total ?? 0,
      color: "primary.main",
    },
    {
      label: "Kelgan",
      value: payload?.summary.present ?? 0,
      color: "success.main",
    },
    {
      label: "Kelmagan",
      value: payload?.summary.absent ?? 0,
      color: "error.main",
    },
  ];

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Bugungi davomat
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Ish sanasi: {payload?.workDateUz || "—"} (06:00 dan yangilanadi)
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => void load()}
          disabled={loading}
        >
          Yangilash
        </Button>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
          gap: 2,
        }}
      >
        {summaryCards.map((c) => (
          <Card key={c.label}>
            <CardContent sx={{ py: 2.5 }}>
              <Typography variant="body2" color="text.secondary">
                {c.label}
              </Typography>
              <Typography
                variant="h3"
                sx={{ color: c.color, mt: 0.5, fontWeight: 700 }}
              >
                {c.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Paper sx={{ p: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Xodim ismi, bo'limi yoki login bo'yicha qidirish..."
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
      </Paper>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell>F.I.Sh.</TableCell>
              <TableCell>Bo&apos;lim</TableCell>
              <TableCell align="center">Holat</TableCell>
              <TableCell align="center">Kirish vaqti</TableCell>
              <TableCell align="center">Chiqish vaqti</TableCell>
              <TableCell align="right">Amal</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && !payload ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    Xodimlar topilmadi.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((emp) => (
                <TableRow key={emp.employee_id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{emp.full_name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {emp.username}
                    </Typography>
                  </TableCell>
                  <TableCell>{emp.department}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={emp.status}
                      color={emp.status === "Kelgan" ? "success" : "error"}
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell align="center">{emp.check_in_time}</TableCell>
                  <TableCell align="center">{emp.check_out_time}</TableCell>
                  <TableCell align="right">
                    {emp.status === "Kelmagan" ? (
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<HowToRegIcon />}
                        disabled={busyId === emp.employee_id}
                        onClick={() => void markManual(emp.employee_id)}
                      >
                        Keldi deb belgilash
                      </Button>
                    ) : (
                      <Chip
                        icon={<CheckCircleIcon />}
                        label="Belgilangan"
                        variant="outlined"
                        color="success"
                        size="small"
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((p) => ({ ...p, open: false }))}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((p) => ({ ...p, open: false }))}
        >
          {toast.msg}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
