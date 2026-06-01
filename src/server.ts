import { bearer } from "@elysiajs/bearer";
import { cors } from "@elysiajs/cors";
import { jwt } from "@elysiajs/jwt";
import { staticPlugin } from "@elysiajs/static";
import { swagger } from "@elysiajs/swagger";
import { Elysia } from "elysia";
import { config } from "./config.ts";
import { createTicket } from "./services/ticket.ts";
import { createMyTicket } from "./services/myTicket.ts";
import { generateBusTicketPDF } from "./services/busTicket.ts";
import { createTrainTicket } from "./services/trainTicket.ts";
import { createEventTicket } from "./services/eventTicket.ts";
import { createInvoicePDF } from "./services/invoice.ts";

export const app = new Elysia()
  .use(swagger())
  .use(bearer())
  .use(cors())
  .use(jwt({ secret: config.JWT_SECRET }))
  .use(staticPlugin())
  .get("/", () => {
    return {
      message: "Welcome to the ticket service",
    };
  })
  .get("/ticket", async () => {
    const stream = await createTicket();

    // Buffer the PDF stream
    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", (err) => reject(err));
    });

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  })
  .get("/my-ticket", async () => {
    const stream = await createMyTicket();

    // Buffer the PDF stream
    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", (err) => reject(err));
    });

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  })
  .get("/bus-ticket", async ({ query }) => {
    const status = typeof query.status === "string" ? query.status : undefined;
    const stream = await generateBusTicketPDF(status ? { status } : {});

    // Buffer the PDF stream
    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", (err) => reject(err));
    });

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  })
  .get("/train-ticket", async ({ query }) => {
    const status = typeof query.status === "string" ? query.status : undefined;
    const stream = await createTrainTicket(status ? { status } : {});

    // Buffer the PDF stream
    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", (err) => reject(err));
    });

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  })
  .get("/invoice", async ({ query }) => {
    const data = {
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
          description:
            "Delta Airlines DL-104 Boarding Pass Ticket (JFK Terminal 4 Gate B22)",
          quantity: 2,
          unitPrice: 349,
        },
        {
          description:
            "Delta Airlines DL-104 Boarding Pass Ticket (JFK Terminal 4 Gate B22)",
          quantity: 2,
          unitPrice: 349,
        },
        {
          description: "Booking Admin Levy",
          quantity: 1,
          unitPrice: 2.5,
        },
        {
          description: "Booking Admin Levy",
          quantity: 1,
          unitPrice: 2.5,
        },
        {
          description: "Booking Admin Levy",
          quantity: 1,
          unitPrice: 2.5,
        },
        {
          description: "Booking Admin Levy",
          quantity: 1,
          unitPrice: 2.5,
        },
      ],
      tax: 56.04,
      discount: 70.05,
      paymentMethod: "Credit Card",
      status: "Paid",
    };

    const stream = await createInvoicePDF(data);


    return new Response(stream, {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  })
  .get("/event-ticket", async ({ query }) => {
    const category =
      typeof query.category === "string" ? query.category : undefined;
    const status = typeof query.status === "string" ? query.status : undefined;
    const eventName =
      typeof query.eventName === "string" ? query.eventName : undefined;
    const eventSubtitle =
      typeof query.eventSubtitle === "string" ? query.eventSubtitle : undefined;
    const passengerName =
      typeof query.passengerName === "string" ? query.passengerName : undefined;
    const ticketType =
      typeof query.ticketType === "string" ? query.ticketType : undefined;
    const venueName =
      typeof query.venueName === "string" ? query.venueName : undefined;
    const venueAddress =
      typeof query.venueAddress === "string" ? query.venueAddress : undefined;
    const gate = typeof query.gate === "string" ? query.gate : undefined;
    const price =
      typeof query.price === "string" ? parseFloat(query.price) : undefined;
    const seat =
      typeof query.seat === "string" ? query.seat.split(",") : undefined;
    const organizer =
      typeof query.organizer === "string" ? query.organizer : undefined;

    const stream = await createEventTicket({
      ...(category ? { category } : {}),
      ...(status ? { status } : {}),
      ...(eventName ? { eventName } : {}),
      ...(eventSubtitle ? { eventSubtitle } : {}),
      ...(passengerName ? { passengerName } : {}),
      ...(ticketType ? { ticketType } : {}),
      ...(venueName ? { venueName } : {}),
      ...(venueAddress ? { venueAddress } : {}),
      ...(gate ? { gate } : {}),
      ...(price ? { price } : {}),
      ...(seat ? { seat } : {}),
      ...(organizer ? { organizer } : {}),
    });

    // Buffer the PDF stream
    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", (err) => reject(err));
    });

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  });
