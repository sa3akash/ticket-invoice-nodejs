import { describe, expect, it } from "bun:test"
import { api } from "../api.ts"

describe("API - /", () => {
  it("/ - should return hello world", async () => {
    const response = await api.index.get()

    expect(response.status).toBe(200)
    expect(response.data).toEqual({ message: "Welcome to the ticket service" })
  })

  it("/ticket - should return a PDF", async () => {
    const response = await api.ticket.get()

    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("application/pdf")
    expect(response.headers.get("content-disposition")).toBeNull()
    
    // Check if we received data
    expect(response.data).toBeDefined()
    const data = response.data as Blob | null
    expect(data).not.toBeNull()
    expect(data?.size).toBeGreaterThan(0)
  })
})
