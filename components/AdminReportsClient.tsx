"use client";

import DownloadIcon from "@mui/icons-material/Download";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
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
import { useCallback, useEffect, useState } from "react";

interface ReportItem {
  employee_id: string;
  full_name: string;
  department: string;
  work_date: string;
  work_date_uz: string;
  status: "Kelgan" | "Kelmagan";
  check_in_time: string;
  check_out_time: string;
}

export default function AdminReportsClient({
  defaultDate,
}: {
  defaultDate: string;
}) {
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const [rows, setRows] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async (start: string, end: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ start, end });
      const r = await fetch(`/api/admin/reports?${qs.toString()}`, {
        cache: "no-store",
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Hisobotni yuklashda xatolik.");
      setRows(d.rows || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hisobotni yuklashda xatolik.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport(defaultDate, defaultDate);
  }, [defaultDate, loadReport]);

  const handleApply = () => {
    if (!startDate || !endDate) {
      setError("Iltimos, boshlanish va tugash sanalarini tanlang.");
      return;
    }
    if (startDate > endDate) {
      setError("Boshlanish sanasi tugash sanasidan katta bo'lishi mumkin emas.");
      return;
    }
    void loadReport(startDate, endDate);
  };

  const handleExport = () => {
    const qs = new URLSearchParams({ start: startDate, end: endDate });
    window.location.href = `/api/admin/reports/export?${qs.toString()}`;
  };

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
            Hisobotlar
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Sanalar oralig&apos;ini tanlang va Excel faylini yuklab oling
          </Typography>
        </Box>

        <Button
          variant="contained"
          color="success"
          startIcon={<DownloadIcon />}
          onClick={handleExport}
          disabled={loading || !startDate || !endDate || startDate > endDate}
        >
          Excel yuklab olish
        </Button>
      </Box>

      <Paper sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ alignItems: { xs: "stretch", sm: "center" } }}
        >
          <TextField
            label="Boshlanish sanasi"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 200 }}
          />
          <TextField
            label="Tugash sanasi"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ minWidth: 200 }}
          />
          <Button
            variant="contained"
            startIcon={<FilterAltIcon />}
            onClick={handleApply}
            disabled={loading}
            sx={{ minHeight: 54 }}
          >
            Ko&apos;rsatish
          </Button>
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table sx={{ minWidth: 760 }}>
          <TableHead>
            <TableRow>
              <TableCell>F.I.Sh.</TableCell>
              <TableCell>Bo&apos;lim</TableCell>
              <TableCell align="center">Sana</TableCell>
              <TableCell align="center">Holat</TableCell>
              <TableCell align="center">Kirish vaqti</TableCell>
              <TableCell align="center">Chiqish vaqti</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    Tanlangan davr uchun ma&apos;lumot topilmadi.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow
                  key={`${row.employee_id}-${row.work_date}`}
                  hover
                >
                  <TableCell sx={{ fontWeight: 600 }}>
                    {row.full_name}
                  </TableCell>
                  <TableCell>{row.department}</TableCell>
                  <TableCell align="center">{row.work_date_uz}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={row.status}
                      color={row.status === "Kelgan" ? "success" : "error"}
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell align="center">{row.check_in_time}</TableCell>
                  <TableCell align="center">{row.check_out_time}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
