import PDFDocument from "pdfkit";
import QRCode from "qrcode";

// ----------------------
// TYPES
// ----------------------
type InvoiceItem = {
  description: string;
  quantity: number;
  unitPrice: number;
};

export type InvoiceData = {
  invoiceId: string;
  ticketId: string;
  bookingRef: string;
  invoiceDate: string;
  dueDate: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: string;
  status: "Paid" | "Pending" | "Failed" | "Refunded" | "Cancelled";
  company: {
    companyName: string;
    companyAddress: string;
    companyEmail: string;
  };
  items: InvoiceItem[];
  tax: number;
  discount: number;
};

// ----------------------
// UTILS
// ----------------------
const formatPrice = (amount: number, currency = "BDT") => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
};

// ----------------------
// LAYOUT ENGINE
// ----------------------
class Layout {
  doc: PDFKit.PDFDocument;
  y: number;
  marginX: number;
  pageBottom: number;

  constructor(doc: PDFKit.PDFDocument) {
    this.doc = doc;
    this.y = 40;
    this.marginX = 40;
    this.pageBottom = doc.page.height - 40;
  }

  moveY(val: number) {
    this.y += val;
  }

  ensureSpace(height: number) {
    if (this.y + height > this.pageBottom) {
      this.doc.addPage();
      this.y = 40;
    }
  }
}

// ----------------------
// THEME
// ----------------------
const theme = {
  primary: "#111827",
  accent: "#2563EB",
  muted: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
};

// ----------------------
// COMPONENTS
// ----------------------

function drawHeader(layout: Layout, data: InvoiceData) {
  const { doc } = layout;

  doc.fillColor(theme.primary).fontSize(24).font("Helvetica-Bold");
  doc.text("INVOICE", 40, layout.y);

  doc.fontSize(9).fillColor(theme.muted).font("Helvetica");
  doc.text(data.company.companyName, 300, layout.y, { align: "right" });
  doc.text(data.company.companyAddress, 300, layout.y + 12, { align: "right" });
  doc.text(data.company.companyEmail, 300, layout.y + 24, { align: "right" });

  layout.moveY(50);

  doc
    .strokeColor(theme.accent)
    .lineWidth(2)
    .moveTo(40, layout.y)
    .lineTo(555, layout.y)
    .stroke();

  layout.moveY(20);
}

function drawCustomer(layout: Layout, data: InvoiceData) {
  const { doc } = layout;

  layout.ensureSpace(60);

  doc.font("Helvetica-Bold").fontSize(10).fillColor(theme.primary);
  doc.text("BILLED TO:", 40, layout.y);

  doc.font("Helvetica").fontSize(10);
  doc.text(data.customerName, 40, layout.y + 14);
  doc.text(data.customerEmail, 40, layout.y + 28);
  doc.text("Payment: " + data.paymentMethod, 40, layout.y + 42);

  doc.text(`Invoice: ${data.invoiceId}`, 350, layout.y, { align: "right" });
  doc.text(`Date: ${data.invoiceDate}`, 350, layout.y + 14, { align: "right" });
  doc.text(`Booking: ${data.bookingRef}`, 350, layout.y + 28, { align: "right" });

  layout.moveY(70);
}

function drawTableHeader(layout: Layout) {
  const { doc } = layout;

  layout.ensureSpace(30);

  doc.font("Helvetica-Bold").fontSize(10).fillColor(theme.primary);

  doc.text("DESCRIPTION", 40, layout.y);
  doc.text("QTY", 320, layout.y, { align: "center" });
  doc.text("PRICE", 390, layout.y, { align: "right" });
  doc.text("TOTAL", 480, layout.y, { align: "right" });

  layout.moveY(15);

  doc
    .strokeColor(theme.border)
    .moveTo(40, layout.y)
    .lineTo(555, layout.y)
    .stroke();

  layout.moveY(10);
}

function drawItems(layout: Layout, items: InvoiceItem[]) {
  const { doc } = layout;

  items.forEach((item) => {
    const height = doc.heightOfString(item.description, { width: 280 });

    layout.ensureSpace(height + 15);

    doc.font("Helvetica").fontSize(9).fillColor("#111");

    doc.text(item.description, 40, layout.y, { width: 280 });
    doc.text(String(item.quantity), 320, layout.y, { align: "center" });
    doc.text(formatPrice(item.unitPrice), 390, layout.y, {
      align: "right",
    });
    doc.text(formatPrice(item.unitPrice * item.quantity), 480, layout.y, {
      align: "right",
    });

    layout.moveY(height + 10);

    doc
      .strokeColor(theme.border)
      .moveTo(40, layout.y)
      .lineTo(555, layout.y)
      .stroke();

    layout.moveY(5);
  });
}

function drawTotals(layout: Layout, data: InvoiceData, subtotal: number) {
  const { doc } = layout;

  layout.ensureSpace(100);

  doc.font("Helvetica").fontSize(10);

  doc.text("Subtotal:", 380, layout.y, { align: "right" });
  doc.text(formatPrice(subtotal), 480, layout.y, { align: "right" });

  layout.moveY(15);

  doc.text("Tax:", 380, layout.y, { align: "right" });
  doc.text(formatPrice(data.tax), 480, layout.y, { align: "right" });

  layout.moveY(15);

  doc.text("Discount:", 380, layout.y, { align: "right" });
  doc.text("-" + formatPrice(data.discount), 480, layout.y, {
    align: "right",
  });

  layout.moveY(15);

  const total = subtotal - data.discount + data.tax;

  doc.font("Helvetica-Bold").fillColor(theme.accent);
  doc.text("TOTAL:", 380, layout.y, { align: "right" });
  doc.text(formatPrice(total), 480, layout.y, { align: "right" });

  layout.moveY(30);
}

function drawStatus(layout: Layout, status: InvoiceData["status"]) {
  const { doc } = layout;

  let color = theme.primary;
  if (status === "Paid") color = theme.success;
  if (status === "Pending") color = theme.warning;
  if (status === "Failed" || status === "Cancelled" || status === "Refunded")
    color = theme.danger;

  doc.save();
  doc.strokeColor(color).rect(40, layout.y, 180, 30).stroke();

  doc.fillColor(color).font("Helvetica-Bold").fontSize(10);
  doc.text(`STATUS: ${status.toUpperCase()}`, 45, layout.y + 10);

  doc.restore();

  layout.moveY(40);
}

async function drawQR(layout: Layout, ticketId: string) {
  const { doc } = layout;

  const qr = await QRCode.toDataURL(ticketId);

  layout.ensureSpace(100);

  doc.image(qr, 40, layout.y, { width: 80 });

  layout.moveY(90);
}

function drawFooter(doc: PDFKit.PDFDocument) {
  doc.fontSize(8).fillColor("#999");
  doc.text(
    "Thank you for your business!",
    40,
    doc.page.height - 50,
    { align: "center", width: 500 }
  );
}

// ----------------------
// MAIN FUNCTION
// ----------------------
export async function createInvoicePDF(data: InvoiceData) {
  const doc = new PDFDocument({ size: "A4", margin: 40 });

  const layout = new Layout(doc);

  const subtotal = data.items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );

  drawHeader(layout, data);
  drawCustomer(layout, data);
  drawTableHeader(layout);
  drawItems(layout, data.items);
  drawTotals(layout, data, subtotal);
  drawStatus(layout, data.status);
  await drawQR(layout, data.ticketId);

  drawFooter(doc);

  doc.end();
  return doc;
}