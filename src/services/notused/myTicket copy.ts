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
  movieTitle: "The Matrix ",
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

export async function createMyTicket() {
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

  const brandingText = "STAR CINEPLEX";

  const directorStr = Array.isArray(director)
    ? director.join(", ")
    : director || "";

  const productionStr = Array.isArray(production)
    ? production.join(", ")
    : production || "";

  const castStr = Array.isArray(cast) ? cast.join(", ") : cast || "";

  const genreStr = Array.isArray(genre) ? genre.join(", ") : genre || "";

  const seatList = Array.isArray(seat) ? seat : [seat];

  const posterBuffer = await fetchImage(movieImage);

  // helpers
  // --- Helpers ---
  function renderInfoGrid(y: number, currentSeat: string) {
    const gridRow1Y = y;
    const gridRow2Y = y + 20;
    const colWidth = 70;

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
        .fontSize(7)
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

  // layout constants

  const docWidth = 396;
  const docHeight = 144;

  const MARGIN_LEFT = 15;
  const MARGIN_RIGHT = 15;
  const MARGIN_TOP = 15;
  const MARGIN_BOTTOM = 15;
  const STUB_X = 277; // 396 * 0.7
  const RIGHT_EDGE = STUB_X - MARGIN_RIGHT; // 267
  const ROW_HEIGHT = 14;

  // create pdf doc
  const doc = new PDFDocument({
    //   size: [600, 220],
    size: [docWidth, docHeight],
    margin: 0,
  });

  for (let i = 0; i < seatList.length; i++) {
    const currentSeat = seatList[i] as string;

    const qrCodeBuffer = await QRCode.toBuffer(
      `BOOKING:${bookingId} | MOVIE:${movieTitle} | SEAT:${currentSeat} | date:${date} | time:${time} | Hall:${hallName}`,
    );

    if (i > 0) {
      doc.addPage({
        size: [docWidth, docHeight],
        margin: 0,
      });
    }

    // background poster
    if (posterBuffer) {
      doc.image(posterBuffer, 0, 0, {
        width: docWidth,
        height: docHeight,
        cover: [docWidth, docHeight],
        align: "center",
        valign: "center",
      });

      doc
        .rect(0, 0, docWidth, docHeight)
        .fillColor("#000000")
        .fillOpacity(0.4)
        .fill();

      doc.fillOpacity(1);
    } else {
      doc.rect(0, 0, docWidth, docHeight).fill("#0a0a0a");
    }

    doc.save();

    // dark overlay / gradient
    const gradient = doc.linearGradient(0, 0, STUB_X, 0);
    gradient.stop(0, "#0a0a0a", 1);
    gradient.stop(0.7, "#0a0a0a", 0.9);
    gradient.stop(1, "#0a0a0a", 0.6);
    doc.rect(0, 0, STUB_X, docHeight).fill(gradient);
    doc.restore();

    doc.rect(0, 0, docWidth, docHeight).fillOpacity(0.2).fill();
    doc.fillOpacity(1); // Reset opacity;

    // --- Perforation Line ---
    doc
      .moveTo(STUB_X, 0)
      .lineTo(STUB_X, docHeight)
      .dash(3, { space: 4 })
      .lineWidth(1)
      .stroke("#444444");
    doc.undash();

    // Punch holes
    doc.circle(STUB_X, 0, 5).fill("#0a0a0a");
    doc.circle(STUB_X, docHeight, 5).fill("#0a0a0a");

    // --- Vertical Brand Watermark (Main Section Right-Edge) ---
    doc.save();
    doc.translate(STUB_X, docHeight / 2);
    doc.rotate(-90);
    doc
      .fillColor("#ffffff")
      .fillOpacity(0.06)
      .fontSize(15)
      .font("Helvetica-Bold")
      .text(brandingText, -110, -15, {
        align: "center",
        width: 220,
        characterSpacing: 1,
      });
    doc.restore();
    doc.save();

    // header section
    doc.rect(MARGIN_LEFT, MARGIN_TOP, 50, 12).fill("#facc15");
    doc
      .fillColor("#000000")
      .fontSize(7)
      .font("Helvetica-Bold")
      .text("PREMIUM", MARGIN_LEFT, MARGIN_TOP + 3, {
        width: 50,
        align: "center",
      });

    doc
      .fillColor("#999999")
      .fontSize(9)
      .font("Helvetica-Bold")
      .text(sensorRating?.toUpperCase(), MARGIN_LEFT + 55, MARGIN_TOP + 2, {
        width: 20,
        align: "center",
        lineBreak: false,
      });
    doc.save();
    // Booking Id & Customar (Right aligned)
    doc
      .fillColor("#444444")
      .fontSize(6)
      .font("Helvetica")
      .text(`Booking ID: ${bookingId}`, 200, MARGIN_TOP, {
        align: "right",
        lineBreak: false,
      });
    doc.text(`Customer: ${customerName}`, 200, MARGIN_TOP + 8, {
      align: "right",
      lineBreak: false,
    });

    doc.save();

    // movie title
    const titleY = MARGIN_TOP + 18;
    const titleFontSize = 20;

    doc
      .font("Helvetica-Bold")
      .fillColor("#FFFFFF")
      .fontSize(titleFontSize)
      .text(movieTitle.toUpperCase(), MARGIN_LEFT, titleY, {
        width: RIGHT_EDGE - MARGIN_LEFT,
        height: 35,
        ellipsis: true,
        lineBreak: true,
      });
    doc.restore();
    doc.save();

    const normalFontSize = 5;
    // show time

    if (directorStr) {
      doc
        .font("Helvetica-Bold")
        .fillColor("#facc15")
        .fontSize(normalFontSize)
        .text(`DIRECTED BY ${directorStr}`, {
          lineBreak: false,
          ellipsis: true,
        });
    }

    if (genreStr) {
      doc
        .font("Helvetica-Bold")
        .fillColor("#555555")
        .fontSize(normalFontSize)
        .text(
          `GENRE: ${genreStr} | ${language?.toUpperCase()}`,
          MARGIN_LEFT,
          MARGIN_TOP + 50,
          {
            lineBreak: false,
            ellipsis: true,
          },
        );
    }

    if (productionStr) {
      doc
        .font("Helvetica-Bold")
        .fillColor("#555555")
        .fontSize(normalFontSize)
        .text(`PRODUCTION: ${productionStr}`, MARGIN_LEFT, MARGIN_TOP + 58, {
          lineBreak: false,
          ellipsis: true,
        });
    }

    if (castStr) {
      doc
        .font("Helvetica-Bold")
        .fillColor("#555555")
        .fontSize(normalFontSize)
        .text(`STARRING: ${castStr}`, MARGIN_LEFT, MARGIN_TOP + 66, {
          lineBreak: false,
          ellipsis: true,
        });
    }

    doc.save();

    // separator
    doc
      .moveTo(MARGIN_LEFT, MARGIN_TOP + 75)
      .lineTo(RIGHT_EDGE, MARGIN_TOP + 75)
      .strokeColor("#444444")
      .lineWidth(0.5)
      .stroke("#222222");

    // Darker background for stub to improve contrast
    // doc.rect(STUB_X, 0, docWidth-STUB_X, 220).fillColor("#000000").fillOpacity(0.4).fill();
    // doc.rect(STUB_X, 0, docWidth-STUB_X, 220).fillColor("#ffffff").fillOpacity(0.05).fill();
    // doc.fillOpacity(1);

    // grid start

    renderInfoGrid(MARGIN_TOP + 80, currentSeat);

    // grid end



    // righ side start
    // QR Code
    doc.rect(STUB_X + 35, MARGIN_TOP + 20, 50, 50).fill("#ffffff");
    doc.image(qrCodeBuffer, STUB_X + 40, MARGIN_TOP + 25, {
      width: 40,
      height: 40,
    });

    // seat number
    doc
      .fillColor("#facc15")
      .fontSize(20)
      .font("Helvetica-Bold")
      .text(currentSeat.toUpperCase(), STUB_X, MARGIN_TOP + 80, {
        align: "center",
      });

    doc
      .fillColor("#ffffff")
      .fillOpacity(0.5)
      .fontSize(7)
      .font("Helvetica-Bold")
      .text("SEAT NUMBER", STUB_X, MARGIN_TOP + 105, { align: "center" });
    doc.fillOpacity(1);
    doc.save()
    // right side end

    // right admit one

      // --- Vertical Brand Watermark (Main Section Right-Edge) ---
 // Vertical "CINETICKET"
    doc.save();
    doc.translate(STUB_X + 102,45);
    doc.rotate(-90);
    doc
      .fillColor("#ffffff")
      .fillOpacity(0.06)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("ADMIT ONE", -80, 0);
    doc.fillOpacity(1);
    doc.restore();
    doc.restore();
    doc.save();
  }

  doc.end();
  return doc;
}
