import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { CustomTextBox, MemeState } from "../types"
import { downloadCanvas, drawTexts, openPreview, renderMeme } from "./exportMeme"

const PNG_DATA_URL = "data:image/png;base64,mock"
const OBJECT_URL = "blob:meme"

const meme: MemeState = {
    topText: "one does not simply",
    bottomText: "walk into mordor",
    imageUrl: "https://example.com/meme.jpg",
    topTextX: 50,
    topTextY: 20,
    bottomTextX: 25,
    bottomTextY: 80,
    fontSize: 2,
}

type Fill = { text: string; x: number; y: number; fillStyle: string; font: string }

/** Records what the code paints, so positions and styles can be asserted. */
function createContext() {
    const fills: Fill[] = []
    const ctx = {
        textAlign: "",
        textBaseline: "",
        font: "",
        letterSpacing: "",
        fillStyle: "",
        shadowColor: "",
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        shadowBlur: 0,
        fillText(text: string, x: number, y: number) {
            fills.push({ text, x, y, fillStyle: ctx.fillStyle, font: ctx.font })
        },
        scale: vi.fn(),
        drawImage: vi.fn(),
    }

    return { ctx, fills }
}

let context: ReturnType<typeof createContext>
let createObjectURL: ReturnType<typeof vi.fn>
let revokeObjectURL: ReturnType<typeof vi.fn>

function stubFetch(ok: boolean, status = 200) {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok, status, blob: async () => new Blob(["meme"]) })),
    )
}

function createContainer(width = 600, height = 450) {
    const container = document.createElement("div")
    vi.spyOn(container, "getBoundingClientRect").mockReturnValue({
        width,
        height,
        top: 0,
        left: 0,
        right: width,
        bottom: height,
        x: 0,
        y: 0,
        toJSON: () => ({}),
    } as DOMRect)
    return container
}

beforeEach(() => {
    context = createContext()
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
        context.ctx as unknown as RenderingContext,
    )
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(PNG_DATA_URL)

    createObjectURL = vi.fn(() => OBJECT_URL)
    revokeObjectURL = vi.fn()
    Object.defineProperty(URL, "createObjectURL", {
        value: createObjectURL,
        configurable: true,
        writable: true,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
        value: revokeObjectURL,
        configurable: true,
        writable: true,
    })

    class FakeImage {
        onload: (() => void) | null = null
        onerror: ((event: Event) => void) | null = null
        set src(_value: string) {
            this.onload?.()
        }
    }
    vi.stubGlobal("Image", FakeImage)
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.body.innerHTML = ""
})

describe("drawTexts", () => {
    it("draws both captions uppercase at their percentage positions", () => {
        drawTexts(context.ctx as unknown as CanvasRenderingContext2D, { width: 600, height: 450 }, meme, [])

        const visible = context.fills.filter((fill) => fill.fillStyle === "white")
        expect(visible).toMatchObject([
            { text: "ONE DOES NOT SIMPLY", x: 300, y: 90, font: "32px impact, sans-serif" },
            { text: "WALK INTO MORDOR", x: 150, y: 360, font: "32px impact, sans-serif" },
        ])
    })

    it("paints nine black shadow layers behind each caption", () => {
        drawTexts(context.ctx as unknown as CanvasRenderingContext2D, { width: 600, height: 450 }, meme, [])

        expect(context.fills.filter((fill) => fill.fillStyle === "black")).toHaveLength(18)
        expect(context.ctx.letterSpacing).toBe("1px")
    })

    it("uses a custom box's own font size and falls back to the meme size at 0", () => {
        const customTexts: CustomTextBox[] = [
            { id: 1, text: "hi", x: 10, y: 90, fontSize: 3 },
            { id: 2, text: "fallback", x: 50, y: 50, fontSize: 0 },
        ]

        drawTexts(context.ctx as unknown as CanvasRenderingContext2D, { width: 600, height: 450 }, meme, customTexts)

        const custom = context.fills.filter((fill) => fill.fillStyle === "white").slice(2)
        expect(custom).toMatchObject([
            { text: "HI", x: 60, y: 405, font: "48px impact, sans-serif" },
            { text: "FALLBACK", x: 300, y: 225, font: "32px impact, sans-serif" },
        ])
    })
})

describe("renderMeme", () => {
    it("sizes the canvas at twice the meme element and draws the image over its box", async () => {
        stubFetch(true)

        const canvas = await renderMeme(meme.imageUrl, createContainer(), meme, [])

        expect(canvas.width).toBe(1200)
        expect(canvas.height).toBe(900)
        expect(context.ctx.scale).toHaveBeenCalledWith(2, 2)
        expect(context.ctx.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 600, 450)
        expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL)
    })

    it("rejects with the HTTP status when the template fetch fails", async () => {
        stubFetch(false, 404)

        await expect(renderMeme(meme.imageUrl, createContainer(), meme, [])).rejects.toThrow("HTTP 404")
        expect(revokeObjectURL).not.toHaveBeenCalled()
    })

    it("rejects when the template image cannot be decoded", async () => {
        stubFetch(true)
        vi.stubGlobal(
            "Image",
            class {
                onerror: ((event: Event) => void) | null = null
                set src(_value: string) {
                    this.onerror?.(new Event("error"))
                }
            },
        )

        await expect(renderMeme(meme.imageUrl, createContainer(), meme, [])).rejects.toThrow(
            "Failed to load image",
        )
    })

    it("rejects without a 2d context and still releases the object URL", async () => {
        stubFetch(true)
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)

        await expect(renderMeme(meme.imageUrl, createContainer(), meme, [])).rejects.toThrow(
            "Canvas 2D context is unavailable",
        )
        expect(revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL)
    })
})

describe("downloadCanvas", () => {
    it("clicks a temporary link that saves the PNG under the given filename", () => {
        const canvas = document.createElement("canvas")
        const appendChild = vi.spyOn(document.body, "appendChild")
        const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})

        downloadCanvas(canvas, "meme.png")

        const link = appendChild.mock.calls[0]?.[0] as HTMLAnchorElement
        expect(link).toBeInstanceOf(HTMLAnchorElement)
        expect(link.download).toBe("meme.png")
        expect(link.href).toBe(PNG_DATA_URL)
        expect(click).toHaveBeenCalledTimes(1)
        expect(document.body.querySelector("a")).toBeNull()
    })
})

describe("openPreview", () => {
    it("shows the rendered PNG in the new tab", () => {
        const preview = document.implementation.createHTMLDocument("preview")
        vi.spyOn(window, "open").mockReturnValue({ document: preview } as unknown as Window)

        openPreview(document.createElement("canvas"), "Meme Generator")

        expect(preview.title).toBe("Meme Generator")
        const image = preview.body.querySelector("img")
        expect(image?.getAttribute("src")).toBe(PNG_DATA_URL)
        expect(image?.getAttribute("alt")).toBe("Meme Generator")
        expect(image?.style.maxWidth).toBe("100%")
    })

    it("throws when the browser blocks the popup", () => {
        vi.spyOn(window, "open").mockReturnValue(null)

        expect(() => openPreview(document.createElement("canvas"), "Meme Generator")).toThrow(
            /preview window was blocked/,
        )
    })
})
