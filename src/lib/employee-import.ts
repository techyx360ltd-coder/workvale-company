import { readSheet } from "read-excel-file/browser";
import type {
  ApiEmployeeCategory,
  ApiEmployeeStatus,
  CreateEmployeePayload,
} from "@/lib/api";

export type ParsedEmployeeRow = CreateEmployeePayload & {
  rowNumber: number;
};

export type ParseEmployeeImportResult = {
  rows: ParsedEmployeeRow[];
  errors: string[];
};

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];
    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

function parseCsv(text: string) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [] as string[], rows: [] as string[][] };
  const headers = splitCsvLine(lines[0]).map((header) =>
    header.trim().replace(/^"|"$/g, ""),
  );
  const rows = lines.slice(1).map((line) => splitCsvLine(line));
  return { headers, rows };
}

function normalizeHeader(value: string) {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function cell(
  headers: string[],
  row: string[],
  ...aliases: string[]
): string {
  const normalized = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const index = normalized.indexOf(normalizeHeader(alias));
    if (index >= 0) return (row[index] ?? "").trim();
  }
  return "";
}

function toStatus(value: string): ApiEmployeeStatus | undefined {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return undefined;
  if (normalized === "active") return "active";
  if (normalized === "inactive") return "inactive";
  if (normalized === "terminated") return "terminated";
  return undefined;
}

function toHireDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10);
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
}

async function parseXlsx(file: File) {
  const sheetRows = await readSheet(file);
  const nonEmpty = sheetRows.filter((row) =>
    row.some((value) => cellToString(value).length > 0),
  );
  if (nonEmpty.length === 0) {
    return { headers: [] as string[], rows: [] as string[][] };
  }
  const headers = nonEmpty[0].map(cellToString);
  const rows = nonEmpty.slice(1).map((row) => row.map(cellToString));
  return { headers, rows };
}

export async function parseEmployeeImportFile(
  file: File,
  category: ApiEmployeeCategory,
): Promise<ParseEmployeeImportResult> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xls")) {
    return {
      rows: [],
      errors: [
        "Legacy .xls files are not supported. Save the workbook as .xlsx or .csv and upload again.",
      ],
    };
  }
  if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
    return {
      rows: [],
      errors: ["Upload an Excel (.xlsx) or CSV (.csv) file."],
    };
  }

  let headers: string[];
  let rows: string[][];
  try {
    if (lower.endsWith(".xlsx")) {
      ({ headers, rows } = await parseXlsx(file));
    } else {
      const text = await file.text();
      ({ headers, rows } = parseCsv(text));
    }
  } catch {
    return {
      rows: [],
      errors: [
        "Could not read the spreadsheet. Make sure it is a valid .xlsx or .csv file.",
      ],
    };
  }

  if (headers.length === 0) {
    return { rows: [], errors: ["The file is empty."] };
  }

  const parsed: ParsedEmployeeRow[] = [];
  const errors: string[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const firstName = cell(headers, row, "firstName", "first name");
    const lastName = cell(headers, row, "lastName", "last name");
    if (!firstName || !lastName) {
      errors.push(`Row ${rowNumber}: firstName and lastName are required.`);
      return;
    }

    const email = cell(headers, row, "email");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push(`Row ${rowNumber}: invalid email "${email}".`);
      return;
    }

    const statusRaw = cell(headers, row, "status");
    const status = toStatus(statusRaw);
    if (statusRaw && !status) {
      errors.push(
        `Row ${rowNumber}: status must be active, inactive, or terminated.`,
      );
      return;
    }

    const hireDateRaw = cell(headers, row, "hireDate", "hire date");
    const hireDate = toHireDate(hireDateRaw);
    if (hireDateRaw && !hireDate) {
      errors.push(`Row ${rowNumber}: hireDate must be YYYY-MM-DD.`);
      return;
    }

    const jobTitle =
      cell(headers, row, "jobTitle", "job title", "intendedRole", "intended role") ||
      undefined;
    const employeeNumber =
      cell(headers, row, "employeeNumber", "employee number", "employeeId") ||
      undefined;
    const phone = cell(headers, row, "phone") || undefined;
    const source = cell(headers, row, "source");
    const notesRaw = cell(headers, row, "notes");
    const organization = cell(
      headers,
      row,
      "organizationOutsourcedTo",
      "organisationOutsourcedTo",
      "clientCompany",
    );
    const department = cell(
      headers,
      row,
      "department",
      "clientDepartment",
      "workLocation",
      "clientLocation",
    );

    const noteParts = [
      notesRaw,
      source ? `Source: ${source}` : "",
      organization ? `Client: ${organization}` : "",
      department ? `Placement: ${department}` : "",
    ].filter(Boolean);

    parsed.push({
      rowNumber,
      employeeNumber,
      firstName,
      lastName,
      email: email || undefined,
      phone,
      category,
      status: status ?? "active",
      jobTitle,
      hireDate,
      notes: noteParts.length ? noteParts.join(" · ") : undefined,
    });
  });

  if (parsed.length === 0 && errors.length === 0) {
    errors.push("No data rows found under the header.");
  }

  return { rows: parsed, errors };
}
