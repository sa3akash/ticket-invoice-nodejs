import { Buffer } from "node:buffer";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

// Explicit Types for Safety
interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

interface InvoiceData {
  invoiceId: string;
  ticketId: string;
  bookingRef: string;
  invoiceDate: string;
  dueDate: string;
  customerName: string;
  customerEmail: string;
  company: {
    companyName: string;
    companyAddress: string;
    companyEmail: string;
  };
  items: InvoiceItem[];
  tax: number;
  discount: number;
  paymentMethod: string;
  status: "Paid" | "Pending" | "Failed" | "Refunded" | "Cancelled";
}

const formatPrice = (amount: number, currencyCode: string = "BDT"): string => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch (e) {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
};

/**
 * Generates a dynamic-height, multi-page protected Invoice PDF Buffer
 */
export async function createInvoicePDF(data: InvoiceData): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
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
      bookingRef,
      ticketId,
      invoiceDate,
    } = data;

    // Financial calculations
    const subtotal = items.reduce(
      (acc, item) => acc + item.unitPrice * item.quantity,
      0,
    );
    const total = subtotal - discount + tax;

    // Strict Layout Configuration Specs
    const primaryColor = "#111827";
    const textMuted = "#4B5563";
    const borderLight = "#E5E7EB";
    const accentColor = "#2563EB";

    const PAGE_MARGIN = 40;
    const PAGE_BOTTOM_LIMIT = 780; // Triggers fresh page before hitting absolute bottom

    // Initialise standard A4 doc layout
    const doc = new PDFDocument({ size: "A4", margin: PAGE_MARGIN });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", (err) => reject(err));

    // --- HELPER FUNCTION FOR DYNAMIC PAGINATION ---
    const checkPageOverflow = (neededHeight: number) => {
      if (doc.y + neededHeight > PAGE_BOTTOM_LIMIT) {
        doc.addPage({ size: "A4", margin: PAGE_MARGIN });
        return true;
      }
      return false;
    };

    // ==========================================
    // 1. HEADER SECTION
    // ==========================================
    doc
      .fillColor(primaryColor)
      .font("Helvetica-Bold")
      .fontSize(26)
      .text("INVOICE", 40, 45);

    doc.fillColor(textMuted).font("Helvetica").fontSize(9);
    doc.text(company.companyName, 300, 45, { align: "right", width: 255 });
    doc.text(company.companyAddress, 300, 58, { align: "right", width: 255 });
    doc.text(company.companyEmail, 300, 71, { align: "right", width: 255 });

    doc
      .strokeColor(accentColor)
      .lineWidth(3.5)
      .moveTo(40, 95)
      .lineTo(555, 95)
      .stroke();

    // ==========================================
    // 2. METADATA & RECIPIENT BLOCK
    // ==========================================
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
    doc.text(`Payment Method: ${paymentMethod}`, 40, bInfoY + 41);

    doc
      .fillColor(primaryColor)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("INVOICE METADATA:", 360, bInfoY, { align: "right", width: 195 });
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

    doc
      .strokeColor(borderLight)
      .lineWidth(1)
      .moveTo(40, 205)
      .lineTo(555, 205)
      .stroke();

    // ==========================================
    // 3. TABLE HEADER
    // ==========================================
    const tableHeadY = 222;
    doc.fillColor(primaryColor).font("Helvetica-Bold").fontSize(9.5);
    doc.text("DESCRIPTION / LINE ITEM", 40, tableHeadY, { width: 280 });
    doc.text("QTY", 320, tableHeadY, { width: 50, align: "center" });
    doc.text("UNIT COST", 390, tableHeadY, { width: 75, align: "right" });
    doc.text("TOTAL AMOUNT", 480, tableHeadY, { width: 75, align: "right" });

    doc
      .strokeColor(primaryColor)
      .lineWidth(1.2)
      .moveTo(40, tableHeadY + 14)
      .lineTo(555, tableHeadY + 14)
      .stroke();

    // ==========================================
    // 4. DYNAMIC LINE ITEMS ITERATION
    // ==========================================
    doc.y = tableHeadY + 22; // Start line position tracking contextually

    items.forEach((item) => {
      doc.font("Helvetica").fontSize(9.5);

      // Calculate real textual line block height dynamically based on description word wraps
      const computedDescHeight = doc.heightOfString(item.description, {
        width: 280,
      });
      const rowHeight = Math.max(computedDescHeight, 15) + 10; // Dynamic safety padding

      // Handle page break check before adding item row
      checkPageOverflow(rowHeight);

      const currentRowY = doc.y;

      doc
        .fillColor("#1F2937")
        .text(item.description, 40, currentRowY, { width: 280 });
      doc.text(item.quantity.toString(), 320, currentRowY, {
        width: 50,
        align: "center",
      });
      doc.text(formatPrice(item.unitPrice), 390, currentRowY, {
        width: 75,
        align: "right",
      });
      doc.text(formatPrice(item.unitPrice * item.quantity), 480, currentRowY, {
        width: 75,
        align: "right",
      });

      // Clean inline bottom separator border line
      doc
        .strokeColor(borderLight)
        .lineWidth(0.5)
        .moveTo(40, currentRowY + rowHeight - 8)
        .lineTo(555, currentRowY + rowHeight - 8)
        .stroke();

      // Push execution cursor safely past the generated row bounds
      doc.y = currentRowY + rowHeight;
    });

    // ==========================================
    // 5. SUMMARY CALCULATIONS SECTION
    // ==========================================
    const summaryBlockHeight = 110;
    checkPageOverflow(summaryBlockHeight);

    const sumsY = doc.y + 15;
    doc.fillColor(textMuted).font("Helvetica").fontSize(10);

    doc.text("Subtotal:", 380, sumsY, { width: 90, align: "right" });
    doc
      .fillColor(primaryColor)
      .font("Helvetica-Bold")
      .text(formatPrice(subtotal), 480, sumsY, { width: 75, align: "right" });

    doc
      .fillColor(textMuted)
      .font("Helvetica")
      .text("Tax (8.0%):", 380, sumsY + 18, { width: 90, align: "right" });
    doc
      .fillColor(primaryColor)
      .font("Helvetica-Bold")
      .text(`$${tax.toFixed(2)}`, 480, sumsY + 18, {
        width: 75,
        align: "right",
      });

    doc
      .fillColor(textMuted)
      .font("Helvetica")
      .text("Discount:", 380, sumsY + 32, { width: 90, align: "right" });
    doc
      .fillColor(primaryColor)
      .font("Helvetica-Bold")
      .text(`-${formatPrice(discount)}`, 480, sumsY + 32, {
        width: 75,
        align: "right",
      });

    doc
      .strokeColor(primaryColor)
      .lineWidth(1)
      .moveTo(380, sumsY + 46)
      .lineTo(555, sumsY + 46)
      .stroke();

    // // Grand total display
    // doc.fillColor(primaryColor).font("Helvetica-Bold").fontSize(11.5);
    // doc.text("TOTAL CHARGED:", 330, sumsY + 53, { width: 140, align: "right" });
    // doc.fillColor(accentColor).text(formatPrice(total), 480, sumsY + 53, { width: 75, align: "right" });

    // ==========================================
    // 5b. DYNAMIC TOTAL CHARGED DISPLAY
    // ==========================================
    // Define contextual variations for the grand total line based on status
    const totalDisplayConfig: Record<string, { label: string; color: string }> =
      {
        Paid: { label: "TOTAL PAID:", color: accentColor }, // Premium Theme Blue
        Pending: { label: "TOTAL DUE:", color: "#F59E0B" }, // Amber
        Failed: { label: "TOTAL ATTEMPTED:", color: "#EF4444" }, // Red
        Refunded: { label: "TOTAL REFUNDED:", color: "#EF4444" }, // Red
        Cancelled: { label: "AMOUNT VOIDED:", color: "#6B7280" }, // Neutral Muted Gray
      };

    // Fallback safely to a standard label configuration if status variant isn't explicitly hit
    const currentTotalStyle = totalDisplayConfig[status] || {
      label: "TOTAL CHARGED:",
      color: accentColor,
    };

    const totalLineY = sumsY + 53;

    // Render the dynamic label
    doc.fillColor(primaryColor).font("Helvetica-Bold").fontSize(11.5);

    doc.text(currentTotalStyle.label, 320, totalLineY, {
      width: 150,
      align: "right",
    });

    // Render the dynamic value using its corresponding semantic state color
    doc
      .fillColor(currentTotalStyle.color)
      .text(formatPrice(total), 480, totalLineY, { width: 75, align: "right" });

    // ==========================================
    // 6. STAMPS AND WATERMARKS
    // ==========================================
    const stampConfig: Record<
      string,
      { color: string; title: string; subtitle: string; width: number }
    > = {
      Paid: {
        color: "#10B981",
        title: "TRANSACTION PAID",
        subtitle: "PROCESSED SECURELY",
        width: 130,
      },
      Pending: {
        color: "#F59E0B",
        title: "TRANSACTION PENDING",
        subtitle: "WAITING FOR PAYMENT",
        width: 150,
      },
      Failed: {
        color: "#EF4444",
        title: "TRANSACTION FAILED",
        subtitle: "PAYMENT FAILED",
        width: 150,
      },
      Refunded: {
        color: "#EF4444",
        title: "TRANSACTION REFUNDED",
        subtitle: "REFUNDED SUCCESSFULLY",
        width: 160,
      },
      Cancelled: {
        color: "#EF4444",
        title: "TRANSACTION CANCELLED",
        subtitle: "CANCELLED SUCCESSFULLY",
        width: 170,
      },
    };

    const config = stampConfig[status];
    if (config) {
      doc.save();
      doc.strokeColor(config.color).lineWidth(2);
      doc.rect(40, sumsY + 15, config.width, 34).stroke();
      doc.fillColor(config.color).font("Helvetica-Bold").fontSize(9.5);
      doc.text(config.title, 45, sumsY + 22, {
        align: "center",
        width: config.width - 10,
      });
      doc.fillColor(textMuted).font("Helvetica").fontSize(7.5);
      doc.text(config.subtitle, 45, sumsY + 34, {
        align: "center",
        width: config.width - 10,
      });
      doc.restore();
    }

    // ==========================================
    // 6b. UNIVERSAL DYNAMIC STATUS WATERMARKS
    // ==========================================
    const watermarkConfig: Record<string, { color: string; label: string }> = {
      Paid: { color: "#10B981", label: "PAID" },
      Pending: { color: "#F59E0B", label: "PENDING" },
      Failed: { color: "#EF4444", label: "FAILED" },
      Refunded: { color: "#EF4444", label: "REFUNDED" },
      Cancelled: { color: "#EF4444", label: "CANCELLED" },
    };

    const currentWatermark = watermarkConfig[status];

    if (currentWatermark) {
      doc.save();

      // Setup muted opacity so it sits softly behind any overlapping content
      doc
        .fillColor(currentWatermark.color)
        .font("Helvetica-Bold")
        .opacity(0.08) // Kept light (8%) so text over it remains highly legible
        .fontSize(70);

      // Translate origin point to the absolute center of the A4 page
      const centerX = doc.page.width / 2;
      const centerY = doc.page.height / 2;

      doc.translate(centerX, centerY).rotate(-28); // Standard professional watermark angle

      // Draw text centered exactly over the translated origin vector
      doc.text(currentWatermark.label, -250, -35, {
        align: "center",
        width: 500,
      });

      doc.restore();
    }


  
    // ==========================================
    // SIGNATURE SECTION
    // ==========================================    
    const sigY = Math.max(doc.y + 50, 580); // Ensures space or starts at 580 minimum

    // Draw signature line
    doc.strokeColor(borderLight).lineWidth(1).moveTo(430, sigY + 12)
       .lineTo(555, sigY + 12)
       .stroke();
       
    const signatureX = 380;
    const signatureNameY = sigY + 18;

    doc.fillColor(primaryColor)
       .font("Helvetica-Bold")
       .fontSize(10)
       .text("Alena Rodriguez", signatureX, signatureNameY,{
        align:"right"
       });

    doc.fillColor(textMuted)
       .font("Helvetica")
       .fontSize(8.2)
       .text("Chief Operations Officer", signatureX, signatureNameY + 12,{
        align:"right"
       });

    // ==========================================
    // 7. LEGAL / FOOTER SECTION
    // ==========================================
    const footerNeededHeight = 120;
    checkPageOverflow(footerNeededHeight);

    const legalY = Math.max(doc.y + 35, 660); // Keeps standard spacing or shifts to match dynamic lengths cleanly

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
      .text("TERMS & AUDIT POLICIES", 40, legalY + 12);
    doc.fillColor(textMuted).font("Helvetica").fontSize(8.2).lineGap(2.5);
    doc.text(
      "1. Boarding passes are non-transferable and subject to international Carriage Conditions.",
      40,
      legalY + 25,
    );
    doc.text(
      "2. Passengers must present to airline gate checkpoints 30 minutes prior to departures.",
      40,
      legalY + 36,
    );
    doc.text(
      "3. Luggage weight rules must satisfy regional regulatory airline security conditions.",
      40,
      legalY + 47,
    );

    doc.fillColor(textMuted).font("Helvetica-Oblique").fontSize(8.5);
    doc.text(
      "Thank you for riding AIStudio Pacific Railways! Have a pleasant journey.",
      40,
      legalY + 68,
      { align: "center", width: 475 },
    );

    ////////////////////////////////
    const qrSize = 75;
        const qrBuffer = await QRCode.toBuffer(ticketId || bookingRef, {
        type: "png",
        margin: 1, // Tight margin to keep it looking crisp and aligned
        color: {
          dark: primaryColor, // Matches your "#111827" Slate/Charcoal theme
          light: "#FFFFFF",   // Pure white background for high scanner contrast
        },
      });

      // Draw the QR Code Image onto the PDF canvas
      doc.image(qrBuffer, 485 , legalY+8, { width: qrSize, height: qrSize, });
        doc.text("SCAN FOR DIGITAL PASS", 480, legalY + 12 + qrSize, {
        align: "center",
      });
    

    doc.end();
  });
}



/*


      // ==========================================
    // 6c. DYNAMIC QR CODE GENERATION
    // ==========================================
    // Check if we have enough vertical space for the QR code container (~90pt)
    const qrBlockHeight = 90;
    checkPageOverflow(qrBlockHeight);

    // Position the QR code on the left side, mirroring the right-hand totals block
    const qrX = 40;
    const qrY = sumsY + 15; 
    const qrSize = 75; // 75x75 points provides excellent scanner readability


    const summaryY = Math.max(doc.y + 50, 100);


    try {
      // Generate the QR code as a lossless PNG Buffer directly in memory
      // We pass the unique ticketId or bookingRef as the data payload
      const qrBuffer = await QRCode.toBuffer(ticketId || bookingRef, {
        type: "png",
        margin: 1, // Tight margin to keep it looking crisp and aligned
        color: {
          dark: primaryColor, // Matches your "#111827" Slate/Charcoal theme
          light: "#FFFFFF",   // Pure white background for high scanner contrast
        },
      });

      // Draw the QR Code Image onto the PDF canvas
      doc.image(qrBuffer, qrX , 550, { width: qrSize, height: qrSize });

      // Add a subtle helper caption underneath the QR code for context
      doc.fillColor(textMuted)
         .font("Helvetica")
         .fontSize(7.5);
      
      doc.text("SCAN FOR DIGITAL PASS", qrX, 580, {
        width: qrSize + 20,
      });

    } catch (qrError) {
      // Graceful fallback: If QR generation fails, write a text identifier instead
      // This ensures your entire invoice generation won't crash if a third-party chunk fails
      console.error("Failed to generate QR code:", qrError);
      
      doc.fillColor(textMuted)
         .font("Helvetica-Oblique")
         .fontSize(8.5)
         .text(`Digital Pass Ref: ${ticketId || bookingRef}`, qrX, qrY, { width: 200 });
    }
*/