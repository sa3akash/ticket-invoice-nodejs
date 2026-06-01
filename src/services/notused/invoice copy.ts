import { Buffer } from "node:buffer";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const demoInvoiceData = {
  invoiceId: "INV-2026-004",
  ticketId: "TKT-DELTA-1042",
  bookingRef: "BK-DLTA-99381",
  invoiceDate: "2026-05-30",
  dueDate: "2026-06-14",
  customerName: "John Miller",
  customerEmail: "miller.john@example.com",
  company: {
    companyName: "Cineplex",
    companyAddress: "123 Main St, Anytown, USA",
    companyEmail: "[EMAIL_ADDRESS]",
  },
  items: [
    {
      description:
        "Delta Airlines DL-104 Boarding Pass Ticket (JFK Terminal 4 Gate B22)",
      quantity: 2,
      unitPrice: 349,
    },
    {
      description: "Booking Admin Levy",
      quantity: 1,
      unitPrice: 2.5
    },
  ],
  tax: 56.04,
  discount: 70.05,
  paymentMethod: "Credit Card",
  status: "Cancelled",
};

const formatPrice = (amount: number, currencyCode: string = "BDT") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch (e) {
    return `${currencyCode}${amount.toFixed(2)}`;
  }
};

export async function createInvoicePDF() {
  const {
    company,
    customerName,
    customerEmail,
    items,
    tax,
    discount,
    paymentMethod,
    status,
    invoiceId,
    dueDate,
    ticketId,
    bookingRef,
    invoiceDate,
  } = demoInvoiceData;

  const subtotal = items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );
  const total = subtotal - discount + tax;

  const primaryColor = "#111827"; // Dark charcoal slate
  const textMuted = "#4B5563"; // Grayish text helper
  const borderLight = "#E5E7EB"; // Gray dividers
  const accentColor = "#2563EB"; // Premium Theme Blue

  const term1 =
    "1. Boarding passes are non-transferable and subject to international Carriage Conditions.";
  const term2 =
    "2. Passengers must present to airline gate checkpoints 30 minutes prior to departures.";
  const term3 =
    "3. Luggage weight rules must satisfy regional regulatory airline security conditions.";
  const compGreeting =
    "Thank you for riding AIStudio Pacific Railways! Have a pleasant journey.";

  let currentTotalHeight = 0;

  const doc = new PDFDocument({ size: "A4", margin: 40 });

  // Page header
  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .fontSize(26)
    .text("INVOICE", 40, 45);

  // System / Cinema corporate info right aligned
  doc.fillColor(textMuted).font("Helvetica").fontSize(9);
  doc.text(company.companyName, 300, 45, { align: "right", width: 255 });
  doc.text(company.companyAddress, 300, 58, { align: "right", width: 255 });
  doc.text(company.companyEmail, 300, 71, { align: "right", width: 255 });

  // Draw top highlight banner partition in Accent
  doc
    .strokeColor(accentColor)
    .lineWidth(3.5)
    .moveTo(40, 95)
    .lineTo(555, 95)
    .stroke();

  // Recipient info
  const bInfoY = 120;
  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("BILLED TO:", 40, bInfoY);
  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(customerName, 40, bInfoY + 14);
  doc
    .fillColor(textMuted)
    .font("Helvetica")
    .fontSize(9)
    .text(customerEmail, 40, bInfoY + 28);
  doc.text("Payment Method: " + paymentMethod, 40, bInfoY + 41);

  // Financial metadata block right aligned
  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("INVOICE METADATA:", 360, bInfoY, {
      align: "right",
      width: 195,
    });

  doc.fillColor(textMuted).font("Helvetica").fontSize(9);
  doc.text(`Invoice Serial: ${invoiceId}`, 360, bInfoY + 14, {
    align: "right",
    width: 195,
  });
  doc.text(`Issue Date: ${invoiceDate}`, 360, bInfoY + 26, {
    align: "right",
    width: 195,
  });
  doc.text(`Due Date (Paid): ${dueDate}`, 360, bInfoY + 38, {
    align: "right",
    width: 195,
  });
  doc.text(`Booking Number: ${bookingRef}`, 360, bInfoY + 50, {
    align: "right",
    width: 195,
  });
  doc.text(`Ticket Connected: ${ticketId}`, 360, bInfoY + 62, {
    align: "right",
    width: 195,
  });

  // Horizontal segment divider
  doc
    .strokeColor(borderLight)
    .lineWidth(1)
    .moveTo(40, 205)
    .lineTo(555, 205)
    .stroke();

  // Build out Table Columns Header
  const tableHeadY = 222;
  doc.fillColor(primaryColor).font("Helvetica-Bold").fontSize(9.5);
  doc.text("DESCRIPTION / LINE ITEM", 40, tableHeadY, { width: 280 });
  doc.text("QTY", 320, tableHeadY, { width: 50, align: "center" });
  doc.text("UNIT COST", 390, tableHeadY, { width: 75, align: "right" });
  doc.text("TOTAL AMOUNT", 480, tableHeadY, { width: 75, align: "right" });

  // Underline header line
  doc
    .strokeColor(primaryColor)
    .lineWidth(1.2)
    .moveTo(40, tableHeadY + 14)
    .lineTo(555, tableHeadY + 14)
    .stroke();

  // Loop over items safely
  let itemY = tableHeadY + 25;
  items.forEach((item) => {
    doc.fillColor("#1F2937").font("Helvetica").fontSize(9.5);

    doc.text(item.description, 40, itemY, { width: 280 });
    doc.text(item.quantity.toString(), 320, itemY, {
      width: 50,
      align: "center",
    });
    doc.text(`${formatPrice(item.unitPrice)}`, 390, itemY, {
      width: 75,
      align: "right",
    });
    doc.text(`${formatPrice(item.unitPrice * item.quantity)}`, 480, itemY, {
      width: 75,
      align: "right",
    });

    // Divide row
    doc
      .strokeColor(borderLight)
      .lineWidth(0.5)
      .moveTo(40, itemY + 15)
      .lineTo(555, itemY + 15)
      .stroke();
    itemY += 25;
  });

  // Sums summary section right layout
  const sumsY = itemY + 12;
  doc.fillColor(textMuted).font("Helvetica").fontSize(10);

  doc.text("Subtotal:", 380, sumsY, { width: 90, align: "right" });
  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .text(`${formatPrice(subtotal)}`, 480, sumsY, { width: 75, align: "right" });

  doc
    .fillColor(textMuted)
    .font("Helvetica")
    .text("Tax (8.0%):", 380, sumsY + 18, { width: 90, align: "right" });
  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .text(`$${tax.toFixed(2)}`, 480, sumsY + 18, { width: 75, align: "right" });

  // discount
  doc.fillColor(textMuted).font("Helvetica").fontSize(10);
  doc.text("Discount:", 380, sumsY + 32, { width: 90, align: "right" });
  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .text(`-${formatPrice(discount)}`, 480, sumsY + 32, {
      width: 75,
      align: "right",
    });

  // Bold divide line
  doc
    .strokeColor(primaryColor)
    .lineWidth(1)
    .moveTo(380, sumsY + 44)
    .lineTo(555, sumsY + 44)
    .stroke();

  // Final Grand Total
  doc.fillColor(primaryColor).font("Helvetica-Bold").fontSize(11.5);
  doc.text("TOTAL CHARGED:", 330, sumsY + 51, { width: 140, align: "right" });
  doc.fillColor(accentColor).text(`${formatPrice(total)}`, 480, sumsY + 51, {
    width: 75,
    align: "right",
  });

  // Draw standard PAID Stamp on standard Paid transaction
  if (status === "Paid") {
    doc.save();
    doc.strokeColor("#10B981").lineWidth(2);
    // Stamp Box
    doc.rect(40, sumsY + 15, 110, 32).stroke();
    // Stamp Text
    doc.fillColor("#10B981").font("Helvetica-Bold").fontSize(10);
    doc.text("TRANSACTION PAID", 45, sumsY + 23, {
      align: "center",
      width: 100,
    });
    doc.fillColor(textMuted).font("Helvetica").fontSize(7.5);
    doc.text("PROCESSED SECURELY", 45, sumsY + 34, {
      align: "center",
      width: 100,
    });
    doc.restore();
  }

  if (status === "Pending") {
    doc.save();
    doc.strokeColor("#F59E0B").lineWidth(2);
    // Stamp Box
    doc.rect(40, sumsY + 15, 150, 32).stroke();
    // Stamp Text
    doc.fillColor("#F59E0B").font("Helvetica-Bold").fontSize(10);
    doc.text("TRANSACTION PENDING", 45, sumsY + 23, {
      align: "center",
      width: 130,
    });
    doc.fillColor(textMuted).font("Helvetica").fontSize(7.5);
    doc.text("WAITING FOR PAYMENT", 45, sumsY + 34, {
      align: "center",
      width: 130,
    });
    doc.restore();
  }

  if (status === "Failed") {
    doc.save();
    doc.strokeColor("#EF4444").lineWidth(2);
    // Stamp Box
    doc.rect(40, sumsY + 15, 150, 32).stroke();
    // Stamp Text
    doc.fillColor("#EF4444").font("Helvetica-Bold").fontSize(10);
    doc.text("TRANSACTION FAILED", 45, sumsY + 23, {
      align: "center",
      width: 130,
    });
    doc.fillColor(textMuted).font("Helvetica").fontSize(7.5);
    doc.text("PAYMENT FAILED", 45, sumsY + 34, {
      align: "center",
      width: 130,
    });
    doc.restore();
  }

  if (status === "Refunded") {
    doc.save();
    doc.strokeColor("#EF4444").lineWidth(2);
    // Stamp Box
    doc.rect(40, sumsY + 15, 160, 32).stroke();
    // Stamp Text
    doc.fillColor("#EF4444").font("Helvetica-Bold").fontSize(10);
    doc.text("TRANSACTION REFUNDED", 45, sumsY + 23, {
      align: "center",
      width: 150,
    });
    doc.fillColor(textMuted).font("Helvetica").fontSize(7.5);
    doc.text("REFUNDED SUCCESSFULLY", 45, sumsY + 34, {
      align: "center",
      width: 150,
    });
    doc.restore();
  }

  if (status === "Cancelled") {
    doc.save();
    doc.strokeColor("#EF4444").lineWidth(2);
    // Stamp Box
    doc.rect(40, sumsY + 15, 170, 32).stroke();
    // Stamp Text
    doc.fillColor("#EF4444").font("Helvetica-Bold").fontSize(10);
    doc.text("TRANSACTION CANCELLED", 45, sumsY + 23, {
      align: "center",
      width: 150,
    });
    doc.fillColor(textMuted).font("Helvetica").fontSize(7.5);
    doc.text("CANCELLED SUCCESSFULLY", 45, sumsY + 34, {
      align: "center",
      width: 150,
    });
    doc.restore();
  }

  // water mark for Refunded and Cancelled
  if (status === "Refunded" || status === "Cancelled") {
    doc.save();

    // // Add semi-transparent text “PAID” in the middle
    const textOpacity = 0.14;

    // Big diagonal text
    doc
      .save()
      .fillColor("#ef4444")
      .font("Helvetica-Bold")
      .opacity(textOpacity)
      .fontSize(80)
      .translate(40, 380)
      .rotate(-28)
      .text(status, 0, 0, { align: "center" })
      .restore();

    // // Small centered text below
    doc
      .save()
      .fillColor("#ef444420")
      .font("Helvetica-Bold")
      .fontSize(20)
      .translate(30, 430)
      .text("Amount Refunded", 0, 0, { align: "center" })
      .restore();
  }

  // Legal terms & Footer block
  const legalY = 480;
  doc
    .strokeColor(borderLight)
    .lineWidth(1)
    .moveTo(40, legalY)
    .lineTo(555, legalY)
    .stroke();

  doc
    .fillColor(primaryColor)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("TERMS & AUDIT POLICIES", 40, legalY + 15);
  doc.fillColor(textMuted).font("Helvetica").fontSize(8.2).lineGap(2.5);
  doc.text(term1, 40, legalY + 28);
  doc.text(term2, 40, legalY + 39);
  doc.text(term3, 40, legalY + 50); // Generate QR code using ticketId

  // Thank you card at absolute bottom
  doc
    .fillColor(textMuted)
    .font("Helvetica-Oblique")
    .fontSize(8.5)
    .text(compGreeting, 40, 570, { align: "center", width: 475 });

  doc.end();

  return doc;
}
