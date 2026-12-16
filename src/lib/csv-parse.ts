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

export function parseCsvText(text: string) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { headers: [] as string[], rows: [] as string[][] };
  }
  const headers = splitCsvLine(lines[0]).map((header) =>
    header.trim().replace(/^"|"$/g, ""),
  );
  const rows = lines.slice(1).map((line) => splitCsvLine(line));
  return { headers, rows };
}

export async function parseCsvFile(file: File) {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    throw new Error(
      "Save your Excel sheet as CSV, then upload the CSV file.",
    );
  }
  if (!lower.endsWith(".csv")) {
    throw new Error("Upload a CSV file.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("File is too large. Keep it under 5 MB.");
  }
  const text = await file.text();
  const parsed = parseCsvText(text);
  if (parsed.headers.length === 0) {
    throw new Error("The file is empty.");
  }
  if (parsed.rows.length === 0) {
    throw new Error("No data rows found under the header.");
  }
  return parsed;
}
