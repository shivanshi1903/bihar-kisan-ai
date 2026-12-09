import { jsPDF } from 'jspdf';
import type { SavedReport } from '../types/agri';

export function downloadReportAsCsv(report: SavedReport): void {
  const rows: string[][] = [
    ['Field', 'Value'],
    ['Report Title', report.title],
    ['Module', report.module],
    ['District', report.district],
    ['Crop', report.crop],
    ['Analysis Date', report.createdAt],
    ['Dataset Source', report.datasetSource],
    ['Agricultural Year', report.agriculturalYear],
    ...Object.entries(report.inputs).map(([k, v]) => [`Input: ${k}`, String(v)]),
    ...report.findings.map((f, idx) => [`Finding ${idx + 1}`, f]),
    ...report.recommendations.map((r, idx) => [`Recommendation ${idx + 1}`, r]),
    ...report.limitations.map((l, idx) => [`Limitation ${idx + 1}`, l]),
  ];

  if (report.aiSummary) {
    rows.push(['AI Summary', report.aiSummary]);
  }

  const csvContent = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadReportAsPdf(report: SavedReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed = 12) => {
    if (y + needed > 278) {
      doc.addPage();
      y = 18;
    }
  };

  // Header band
  doc.setFillColor(23, 77, 50); // #174D32
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('Bihar KisanSathi AI — Analytical Report', margin, 12);
  doc.setFontSize(9.5);
  doc.setTextColor(245, 197, 66); // #F5C542
  doc.text(`${report.module} | ${report.district} District | ${report.crop}`, margin, 19);

  y = 35;
  doc.setTextColor(28, 48, 37);
  doc.setFontSize(13);
  doc.text(report.title, margin, y);
  y += 7;

  doc.setFontSize(9.5);
  doc.setTextColor(80, 95, 85);
  const metaLines = doc.splitTextToSize(
    `Generated: ${new Date(report.createdAt).toLocaleString()} | Source: ${report.datasetSource} | Agricultural Year: ${report.agriculturalYear}`,
    maxWidth
  );
  doc.text(metaLines, margin, y);
  y += metaLines.length * 4.5 + 4;

  const writeSection = (heading: string, items: string[]) => {
    if (items.length === 0) return;
    ensureSpace(16);
    doc.setFontSize(11);
    doc.setTextColor(23, 77, 50);
    doc.text(heading, margin, y);
    y += 5.5;
    doc.setFontSize(9.5);
    doc.setTextColor(28, 48, 37);
    items.forEach((item) => {
      const wrapped = doc.splitTextToSize(`• ${item}`, maxWidth);
      ensureSpace(wrapped.length * 4.5 + 2);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.5 + 1.5;
    });
    y += 3;
  };

  const inputLines = Object.entries(report.inputs).map(([k, v]) => `${k}: ${v}`);
  writeSection('Input Parameters', inputLines);
  writeSection('Statistical & Analytical Findings', report.findings);
  if (report.aiSummary) {
    writeSection('AI Interpretation', [report.aiSummary]);
  }
  writeSection('Actionable Recommendations', report.recommendations);
  writeSection('Uncertainty & Data Limitations', report.limitations);

  doc.save(`${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

export function exportDatasetToCsv(
  rows: Array<Record<string, string | number>>,
  fileName: string
): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
