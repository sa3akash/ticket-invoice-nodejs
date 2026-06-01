import { Buffer } from "node:buffer";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

// Helper to fetch image as buffer
async function fetchImage(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(url);
    const buffer = Buffer.from(await response.arrayBuffer());
    return buffer;
  } catch (error) {
    console.error("Failed to fetch image:", url, error);
    return null;
  }
}

const demoTicketData = {
  movieTitle: "The Matrix One Apon a Time In Dhaka",
  cast: ["Keanu Reeves", "Laurence Fishburne", "Carrie-Anne Moss"],
  date: "2023-01-01",
  time: "12:00 PM",
  seat: ["A1", "A2", "A3"],
  theater: "Theater 1",
  screen: "Screen 1",
  seatType: "VIP",
  price: 100,
  bookingId: "123456789",
  genre: ["Action", "Sci-Fi", "Adventure", "Romance"],
  sensorRating: "U",
  duration: "2h 16m",
  movieImage:
    "https://m.media-amazon.com/images/M/MV5BNjBhMTE2MGItMjQ2ZC00NWFiLWFhY2ItZWQ1MjZkNGI5ODg1XkEyXkFqcGc@._V1_FMjpg_UX1280_.jpg",
  director: ["The Wachowskis", "The Wachowskis", "The Wachowskis"],
  production: ["Warner Bros.", "Village Roadshow Pictures", "DC Entertainment"],
  language: "English",
  customerName: "John Doe",
  bookingDate: "2023-01-01",
  voteAverage: 8.7,
  hallName: "Rupkotha Cinema, Sherpur",
};

export async function createTicket(count?: number) {
  const {
    movieTitle,
    cast,
    date,
    time,
    seat,
    theater,
    screen,
    seatType,
    price,
    bookingId,
    genre,
    sensorRating,
    duration,
    movieImage,
    director,
    production,
    language,
    customerName,
    bookingDate,
    voteAverage,
    hallName,
  } = demoTicketData;

  const directorStr = Array.isArray(director)
    ? director.join(", ")
    : director || "";
  const genreStr = Array.isArray(genre) ? genre.join(", ") : genre || "";
  const productionStr = Array.isArray(production)
    ? production.join(", ")
    : production || "";

  const seatList = Array.isArray(seat) ? seat : [seat];
  const seatsToRender =
    count !== undefined ? seatList.slice(0, count) : seatList;

  const posterBuffer = await fetchImage(movieImage);

  const doc = new PDFDocument({
    size: [600, 220],
    margin: 0,
  });

  // --- Helpers ---
  function renderInfoGrid(y: number, currentSeat: string) {
    const gridRow1Y = y;
    const gridRow2Y = y + 24;
    const colWidth = 100;

    const drawItem = (
      label: string,
      value: string,
      x: number,
      gridY: number,
      color = "#ffffff",
    ) => {
      doc
        .fillColor("#666666")
        .fontSize(5)
        .font("Helvetica-Bold")
        .text(label.toUpperCase(), x, gridY);
      doc
        .fillColor(color)
        .fontSize(8)
        .font("Helvetica-Bold")
        .text(value, x, gridY + 8, {
          width: colWidth - 5,
          height: 12,
          ellipsis: true,
        });
    };

    // Row 1: Date, Time, Duration, Price
    drawItem(
      "Date",
      new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      MARGIN_LEFT,
      gridRow1Y,
    );
    drawItem("Time", time, MARGIN_LEFT + colWidth, gridRow1Y);
    drawItem(
      "Duration",
      duration?.toUpperCase(),
      MARGIN_LEFT + colWidth * 2,
      gridRow1Y,
    );
    drawItem(
      "Price",
      `$${price}`,
      MARGIN_LEFT + colWidth * 3,
      gridRow1Y,
      "#facc15",
    );

    // Row 2: Theater, Screen, Seat Type, Seat
    drawItem("Theater", theater.toUpperCase(), MARGIN_LEFT, gridRow2Y);
    drawItem("Screen", screen.toUpperCase(), MARGIN_LEFT + colWidth, gridRow2Y);
    drawItem(
      "Seat Type",
      seatType.toUpperCase(),
      MARGIN_LEFT + colWidth * 2,
      gridRow2Y,
    );
    drawItem(
      "Seat",
      currentSeat.toUpperCase(),
      MARGIN_LEFT + colWidth * 3,
      gridRow2Y,
      "#facc15",
    );
  }

  // --- Layout Constants ---
  const MARGIN_LEFT = 30;
  const MARGIN_RIGHT = 30;
  const MARGIN_TOP = 25;
  const STUB_X = 450;
  const RIGHT_EDGE = STUB_X - MARGIN_RIGHT; // 420

  for (let i = 0; i < seatsToRender.length; i++) {
    const currentSeat = seatsToRender[i] as string;

    if (i > 0) {
      doc.addPage({
        size: [600, 220],
        margin: 0,
      });
    }

    const qrCodeBuffer = await QRCode.toBuffer(
      `BOOKING:${bookingId}|MOVIE:${movieTitle}|SEAT:${currentSeat}`,
    );

    // --- Background Poster ---
    if (posterBuffer) {
      // Use a blurred background for a more premium look
      doc.image(posterBuffer, 0, 0, {
        cover: [600, 220],
        align: "center",
        valign: "center",
      });
      doc.rect(0, 0, 600, 220).fillColor("#000000").fillOpacity(0.4).fill();
      doc.fillOpacity(1);
    } else {
      doc.rect(0, 0, 600, 220).fill("#0a0a0a");
    }

    // --- Dark Overlay / Gradient ---
    doc.save();
    const gradient = doc.linearGradient(0, 0, 450, 0);
    gradient.stop(0, "#0a0a0a", 1);
    gradient.stop(0.7, "#0a0a0a", 0.9);
    gradient.stop(1, "#0a0a0a", 0.6);
    doc.rect(0, 0, 450, 220).fill(gradient);
    doc.restore();

    // Overall dark tint
    doc.rect(0, 0, 600, 220).fillColor("#000000").fillOpacity(0.2).fill();
    doc.fillOpacity(1); // Reset

    // --- Vertical Brand Watermark (Main Section Right-Edge) ---
    doc.save();
    doc.translate(450, 110); // Exactly on the perforation line (450)
    doc.rotate(-90);
    doc
      .fillColor("#ffffff")
      .fillOpacity(0.06)
      .fontSize(23)
      .font("Helvetica-Bold")
      .text("STAR CINEPLEX", -110, -25, {
        // Offset of -25 keeps it just inside the 450 mark
        align: "center",
        width: 220,
        characterSpacing: 1,
      });
    doc.restore();

    // Header Slot (Y=25 to Y=38)
    const headerY = MARGIN_TOP;

    // Premium Tag
    doc.rect(MARGIN_LEFT, headerY, 50, 12).fill("#facc15");
    doc
      .fillColor("#000000")
      .fontSize(7)
      .font("Helvetica-Bold")
      .text("PREMIUM", MARGIN_LEFT, headerY + 3, {
        width: 50,
        align: "center",
      });

    // Sensor Rating
    // doc
    //   .fillColor("#999999")
    //   .fontSize(9)
    //   .font("Helvetica-Bold")
    //   .text(sensorRating, MARGIN_LEFT + 60, headerY + 3);

    // hall name

    doc
      .fillColor("#999999")
      .fontSize(9)
      .text(hallName, MARGIN_LEFT + 60, headerY + 2, {
        ellipsis: true,
        width: 300,
        // align:"center"
      });

    // doc.roundedRect(MARGIN_LEFT + 322, headerY + 38, 20, 20, 100).fill("#facc15");
    // doc
    //   .fillColor("#000000")
    //   .fontSize(12)
    //   .font("Helvetica-Bold")
    //   .text(sensorRating?.toUpperCase(), MARGIN_LEFT + 322, headerY + 44, { width: 20, align: "center" });

    /*
    ==== sensor rating using dots
    
    // doc.rect(MARGIN_LEFT + 60, headerY, 12, 12).fill("#facc15");
    // doc
    //   .fillColor("#000000")
    //   .fontSize(9)
    //   .font("Helvetica-Bold")
    //   .text(sensorRating, MARGIN_LEFT + 60, headerY + 3, { width: 12, align: "center" });
    
    */

    // Booking ID & Customer (Right aligned to the content edge)
    doc
      .fillColor("#444444")
      .fontSize(6)
      .font("Helvetica")
      .text(`ID: ${bookingId}`, 300, headerY, { align: "right", width: 120 });
    doc
      .fillColor("#333333")
      .fontSize(5)
      .font("Helvetica")
      .text(`GUEST: ${customerName.toUpperCase()}`, 300, headerY + 7, {
        align: "right",
        width: 120,
      });

    const titleWidth = RIGHT_EDGE - MARGIN_LEFT; // 390 units
    let fontSize = 36;

    // --- Layout Architecture (3-Zone System) ---
    const headerBottomZone = 40; // End of Tag/ID/Guest
    const footerTopZone = 205; // Start of Footer/Safe-Edge
    const usableBodyHeight = footerTopZone - headerBottomZone; // 165 units

    // --- Phase 1: Smart Font Discovery ---
    let optimizedTitleFontSize = 36;
    doc.font("Helvetica-Bold").fontSize(optimizedTitleFontSize);
    // If title wraps to 2 lines at 36pt, immediately cap at 26pt for better layout hierarchy
    if (
      doc.heightOfString(movieTitle.toUpperCase(), {
        width: titleWidth,
        lineGap: -8,
      }) > 45
    ) {
      optimizedTitleFontSize = 26;
    }

    let optimizedMetaFontSize = 7;
    let gapScale = 1.0;
    let finalBlockHeight = 0;
    let finalContentBlocks: any[] = [];

    // --- Phase 2: Shrink-to-Fit Optimization ---
    for (let attempts = 0; attempts < 20; attempts++) {
      const currentBlocks: any[] = [];
      doc.font("Helvetica-Bold").fontSize(optimizedTitleFontSize);

      const titleHeight = doc.heightOfString(movieTitle.toUpperCase(), {
        width: titleWidth,
        lineGap: -8,
      });

      currentBlocks.push({
        type: "title",
        text: movieTitle.toUpperCase(),
        height: titleHeight,
        fontSize: optimizedTitleFontSize,
        gap: 4 * gapScale,
      });

      if (directorStr)
        currentBlocks.push({
          type: "meta",
          text: `DIRECTED BY ${directorStr.toUpperCase()}`,
          height: optimizedMetaFontSize + 2,
          fontSize: optimizedMetaFontSize,
          color: "#facc15",
          bold: true,
          gap: 2 * gapScale,
        });
      currentBlocks.push({
        type: "meta",
        text: `${genreStr.toUpperCase()}  |  ${duration.toUpperCase()}  | ${language.toUpperCase()}`,
        height: optimizedMetaFontSize + 2,
        fontSize: optimizedMetaFontSize,
        color: "#999999",
        bold: true,
        gap: 3 * gapScale,
      });
      if (productionStr) {
        currentBlocks.push({
          type: "meta",
          text: `${productionStr.toUpperCase()}  |  ${language.toUpperCase()}`,
          height: optimizedMetaFontSize + 1,
          fontSize: optimizedMetaFontSize - 1,
          color: "#555555",
          gap: 2 * gapScale,
        });
      }
      if (cast && cast.length > 0) {
        currentBlocks.push({
          type: "meta",
          text: cast.join(", ").toUpperCase(),
          height: optimizedMetaFontSize + 1,
          fontSize: optimizedMetaFontSize - 1,
          color: "#555555",
          gap: 8 * gapScale,
        });
      }

      currentBlocks.push({ type: "separator", height: 1, gap: 10 * gapScale });
      currentBlocks.push({ type: "grid", height: 44 });

      let currentTotalHeight = 0;
      currentBlocks.forEach((b, i) => {
        currentTotalHeight += b.height;
        if (i < currentBlocks.length - 1) currentTotalHeight += b.gap || 0;
      });

      if (currentTotalHeight <= usableBodyHeight || attempts === 19) {
        finalBlockHeight = currentTotalHeight;
        finalContentBlocks = currentBlocks;
        break;
      }

      // Squeeze Strategy: Prioritize Gap tightening, then Title scaling
      if (gapScale > 0.8) gapScale -= 0.1;
      else if (optimizedTitleFontSize > 22) optimizedTitleFontSize -= 2;
      else if (gapScale > 0.4) gapScale -= 0.15;
      else if (optimizedMetaFontSize > 5.5) optimizedMetaFontSize -= 0.5;
      else if (optimizedTitleFontSize > 14) optimizedTitleFontSize -= 2;
      else gapScale -= 0.05;
    }

    // --- Phase 3: Symmetric Centering ---
    let currentY =
      headerBottomZone + Math.max(0, (usableBodyHeight - finalBlockHeight) / 2);

    // --- Rendering Phase ---
    finalContentBlocks.forEach((block) => {
      if (block.type === "title") {
        doc
          .fillColor("#ffffff")
          .fontSize(block.fontSize)
          .font("Helvetica-Bold")
          .text(block.text, MARGIN_LEFT, currentY, {
            width: titleWidth,
            lineGap: -8,
          });
      } else if (block.type === "meta") {
        doc
          .fillColor(block.color)
          .fontSize(block.fontSize)
          .font(block.bold ? "Helvetica-Bold" : "Helvetica")
          .text(block.text, MARGIN_LEFT, currentY, {
            width: titleWidth,
            height: block.height,
            ellipsis: true,
          });
      } else if (block.type === "separator") {
        doc
          .moveTo(MARGIN_LEFT, currentY)
          .lineTo(RIGHT_EDGE, currentY)
          .lineWidth(0.5)
          .stroke("#222222");
      } else if (block.type === "grid") {
        renderInfoGrid(currentY, currentSeat);
      }
      currentY += block.height + (block.gap || 0);
    });

    // --- Perforation Line ---
    doc
      .moveTo(450, 0)
      .lineTo(450, 220)
      .dash(3, { space: 4 })
      .lineWidth(1)
      .stroke("#444444");
    doc.undash();

    // Punch holes
    doc.circle(450, 0, 10).fill("#0a0a0a");
    doc.circle(450, 220, 10).fill("#0a0a0a");

    // --- Right Section (Stub) ---
    // Darker background for stub to improve contrast
    doc.rect(450, 0, 150, 220).fillColor("#000000").fillOpacity(0.4).fill();
    doc.rect(450, 0, 150, 220).fillColor("#ffffff").fillOpacity(0.05).fill();
    doc.fillOpacity(1);

    // Vertical "CINETICKET"
    doc.save();
    doc.translate(585, 110);
    doc.rotate(-90);
    doc
      .fillColor("#ffffff")
      .fillOpacity(0.05)
      .fontSize(35)
      .font("Helvetica-Bold")
      .text("CINETICKET", -80, 0);
    doc.fillOpacity(1);
    doc.restore();

    // QR Code
    doc.rect(475, 40, 100, 100).fill("#ffffff");
    doc.image(qrCodeBuffer, 480, 45, { width: 90 });

    // Seat Number with better visibility
    doc
      .fillColor("#facc15")
      .fontSize(32)
      .font("Helvetica-Bold")
      .text(currentSeat, 475, 155, { align: "center", width: 100 });
    doc
      .fillColor("#ffffff")
      .fillOpacity(0.5)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text("SEAT NUMBER", 475, 188, { align: "center", width: 100 });
    doc.fillOpacity(1);

    // Terms & Conditions micro-text
    doc
      .fillColor("#555555")
      .fontSize(4)
      .text(
        `BOOKED ON: ${bookingDate} | TERMS: NON-TRANSFERABLE. NO REFUNDS. ARRIVE 15 MINS EARLY.`,
        30,
        210,
      );
  }

  doc.end();

  return doc;
}

/**
 * 
     set.headers["Content-Type"] = "application/pdf";
    // set.headers["Content-Disposition"] = "attachment; filename=ticket.pdf"
    set.headers["Content-Disposition"] = "inline; filename=ticket.pdf";
 */
