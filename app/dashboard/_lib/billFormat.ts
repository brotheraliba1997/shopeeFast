// Shared formatting for the bill preview and the PDF (kept ASCII-safe for PDF fonts).

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-28T14:30" -> { date: "28 Nov 2026", time: "02:30 PM" }  (no timezone shifting)
export function splitDateTime(dt: string) {
  const [d = "", t = "00:00"] = dt.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh = 0, mm = 0] = t.split(":").map(Number);
  const h12 = hh % 12 || 12;
  return {
    date: y ? `${String(day).padStart(2, "0")} ${MONTHS[(m || 1) - 1]} ${y}` : "-",
    time: `${String(h12).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`,
  };
}

export const nowLocal = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const rs = (n: number) => "Rs. " + Math.round(n).toLocaleString("en-US");
