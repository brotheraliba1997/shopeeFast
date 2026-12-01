// Generates and downloads the invoice PDF. Loaded on demand (only when "Download PDF" is clicked).

import type { jsPDF } from "jspdf";
import { rs, splitDateTime } from "./billFormat";
import { billTotals, type Bill, type BillSettings } from "./store";

type RGB = [number, number, number];
const BLUE: RGB = [30, 64, 175];
const DARK: RGB = [15, 23, 42];
const GREY: RGB = [100, 116, 139];
const LIGHT: RGB = [241, 245, 249];
const ORANGE: RGB = [249, 115, 22];

const STATUS_COLORS: Record<string, RGB> = {
  Pending: [217, 119, 6],
  Processing: [37, 99, 235],
  Ready: [79, 70, 229],
  Delivered: [22, 163, 74],
  Cancelled: [220, 38, 38],
  Paid: [22, 163, 74],
  "Partially Paid": [217, 119, 6],
  Unpaid: [220, 38, 38],
};

export async function downloadBillPdf(bill: Bill, s: BillSettings) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14; // margin
  const { date, time } = splitDateTime(bill.dateTime);
  const t = billTotals(bill);

  // ---- Header band ----
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 34, W, 1.5, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(s.companyName || "Company", M, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (s.tagline) doc.text(s.tagline, M, 22);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("INVOICE", W - M, 16, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(bill.id, W - M, 23, { align: "right" });

  // ---- Company contact (left) + invoice meta (right) ----
  let y = 44;
  doc.setTextColor(...GREY);
  doc.setFontSize(9);
  [s.address, s.phone && `Phone: ${s.phone}`, s.email && `Email: ${s.email}`]
    .filter(Boolean)
    .forEach((line, i) => doc.text(String(line), M, y + i * 5));

  const meta: [string, string, RGB?][] = [
    ["Invoice No:", bill.id],
    ...(bill.orderId ? ([["Order No:", bill.orderId]] as [string, string][]) : []),
    ["Date:", date],
    ["Time:", time],
    ["Order Status:", bill.status, STATUS_COLORS[bill.status]],
    ["Payment:", bill.payment, STATUS_COLORS[bill.payment]],
  ];
  meta.forEach(([k, v, color], i) => {
    const yy = y + i * 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...GREY);
    doc.text(k, W - M - 45, yy);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...(color ?? DARK));
    doc.text(v, W - M, yy, { align: "right" });
  });

  // ---- Bill to ----
  y = 74;
  doc.setFillColor(...LIGHT);
  doc.roundedRect(M, y, W - 2 * M, 22, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...GREY);
  doc.text("BILL TO", M + 4, y + 6);
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text(bill.customer.name || "-", M + 4, y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...GREY);
  const custLine = [bill.customer.phone, bill.customer.address].filter(Boolean).join("   |   ");
  doc.text(doc.splitTextToSize(custLine || "-", W - 2 * M - 8)[0], M + 4, y + 18);

  // ---- Items table ----
  autoTable(doc, {
    startY: y + 28,
    margin: { left: M, right: M },
    head: [["#", "Item / Description", "Qty", "Unit Price", "Amount"]],
    body: bill.items.map((it, i) => [String(i + 1), it.description, String(it.qty), rs(it.price), rs(it.qty * it.price)]),
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 3, textColor: DARK, lineColor: [226, 232, 240] },
    headStyles: { fillColor: DARK, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      2: { cellWidth: 18, halign: "center" },
      3: { cellWidth: 32, halign: "right" },
      4: { cellWidth: 34, halign: "right" },
    },
    // align header cells with their column values
    didParseCell: (d) => {
      if (d.section !== "head") return;
      if (d.column.index === 0 || d.column.index === 2) d.cell.styles.halign = "center";
      if (d.column.index >= 3) d.cell.styles.halign = "right";
    },
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // ---- Totals ----
  const rows: [string, string, boolean?][] = [["Subtotal", rs(t.subtotal)]];
  if (bill.discount) rows.push(["Discount", "- " + rs(bill.discount)]);
  if (bill.taxPercent) rows.push([`Tax (${bill.taxPercent}%)`, rs(t.tax)]);
  if (bill.delivery) rows.push(["Delivery", rs(bill.delivery)]);
  rows.push(["TOTAL", rs(t.total), true]);
  if (bill.advance) {
    rows.push(["Advance Paid", "- " + rs(bill.advance)]);
    rows.push(["BALANCE DUE", rs(t.balance), true]);
  }

  const boxW = 80;
  const needed = rows.length * 8 + 20;
  if (y + needed > H - 22) {
    doc.addPage();
    y = 20;
  }
  const blockTop = y; // notes (left) and totals (right) start at the same height
  const bx = W - M - boxW;
  rows.forEach(([k, v, strong]) => {
    if (strong) {
      doc.setFillColor(...BLUE);
      doc.rect(bx, y - 5, boxW, 8, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
    } else {
      doc.setTextColor(...DARK);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
    }
    doc.text(k, bx + 3, y);
    doc.text(v, W - M - 3, y, { align: "right" });
    y += strong ? 9 : 7;
  });

  // ---- Notes & terms (left side, under the table) ----
  let ny = blockTop;
  const leftW = W - 2 * M - boxW - 8;
  const block = (title: string, text: string) => {
    if (!text) return;
    if (ny > H - 30) {
      doc.addPage();
      ny = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...DARK);
    doc.text(title, M, ny);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...GREY);
    const lines = doc.splitTextToSize(text, leftW);
    doc.text(lines, M, ny + 5);
    ny += 7 + lines.length * 4;
  };
  block("Notes", bill.notes);
  block("Terms & Conditions", s.terms);

  // ---- Footer ----
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(M, H - 18, W - M, H - 18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...BLUE);
    if (s.footer) doc.text(s.footer, W / 2, H - 12, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...GREY);
    doc.text(`${s.companyName}  |  ${bill.id}  |  Page ${p} of ${pages}`, W / 2, H - 7, { align: "center" });
  }

  const safeName = (bill.customer.name || "customer").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
  doc.save(`${bill.id}-${safeName}.pdf`);
}
