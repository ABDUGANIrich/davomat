export interface EmployeeRow {
  id: string;
  full_name: string;
  department: string;
  username: string;
  phone: string | null;
  desk_code: string;
  is_active: boolean;
  created_at: string;
}

export interface OfficeLocationRow {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  created_at: string;
}

export interface DailyAttendanceItem {
  employee_id: string;
  full_name: string;
  department: string;
  username: string;
  is_active: boolean;
  status: "Kelgan" | "Kelmagan";
  check_in_at: string | null;
  check_out_at: string | null;
  distance_meters: number | null;
}

export interface ReportRow {
  employee_id: string;
  full_name: string;
  department: string;
  work_date: string;
  status: "Kelgan" | "Kelmagan";
  check_in_at: string | null;
  check_out_at: string | null;
}
