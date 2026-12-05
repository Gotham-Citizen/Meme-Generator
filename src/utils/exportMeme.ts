import type { CustomTextBox, MemeState } from "../types"

/** The export canvas is rendered at twice the on-screen size for a crisp PNG. */
export const EXPORT_SCALE = 2

/** The slice of a DOMRect that caption placement needs. */
export type BoxSize = { width: number; height: number }

function drawTextWithShadow(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    fontSize: number,
    color = "white",
) {
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `${fontSize * 16}px impact, sans-serif`

    // matches .draggable's letter-spacing: 1px (if supported by the browser)
    if ("letterSpacing" in ctx) {
        ctx.letterSpacing = "1px"
    }

    // Matches CSS text-shadow exactly, in the same order:
    // 2px 2px 0, -2px -2px 0, 2px -2px 0, -2px 2px 0,
    // 0 2px 0, 2px 0 0, 0 -2px 0, -2px 0 0, 2px 2px 5px
    const shadows: Array<[number, number, number]> = [
        [2, 2, 0], [-2, -2, 0], [2, -2, 0], [-2, 2, 0],
        [0, 2, 0], [2, 0, 0], [0, -2, 0], [-2, 0, 0],
        [2, 2, 5], // final blurred layer, drawn on top like in CSS
    ]

    ctx.shadowColor = "black"
    for (const [offsetX, offsetY, blur] of shadows) {
        ctx.shadowOffsetX = offsetX
        ctx.shadowOffsetY = offsetY
        ctx.shadowBlur = blur
        ctx.fillStyle = "black"
        ctx.fillText(text, x, y)
    }

    // reset shadow state before drawing the actual fill text
    ctx.shadowColor = "transparent"
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
    ctx.shadowBlur = 0

    ctx.fillStyle = color
    ctx.fillText(text, x, y)
}

/** Paints both built-in captions and every custom box, uppercase, at their percentages. */
export function drawTexts(
    ctx: CanvasRenderingContext2D,
    box: BoxSize,
    meme: MemeState,
    customTexts: CustomTextBox[],
): void {
    drawTextWithShadow(
        ctx,
        meme.topText.toUpperCase(),
        (meme.topTextX / 100) * box.width,
        (meme.topTextY / 100) * box.height,
        meme.fontSize,
    )

    drawTextWithShadow(
        ctx,
        meme.bottomText.toUpperCase(),
        (meme.bottomTextX / 100) * box.width,
        (meme.bottomTextY / 100) * box.height,
        meme.fontSize,
    )

    for (const customText of customTexts) {
        drawTextWithShadow(
            ctx,
            customText.text.toUpperCase(),
            (customText.x / 100) * box.width,
            (customText.y / 100) * box.height,
            customText.fontSize || meme.fontSize,
        )
    }
}

/** Fetches the template and paints it, plus every caption, onto a 2x canvas. */
export async function renderMeme(
    imageUrl: string,
    container: HTMLElement,
    meme: MemeState,
    customTexts: CustomTextBox[],
): Promise<HTMLCanvasElement> {
    const response = await fetch(imageUrl)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const objectUrl = URL.createObjectURL(await response.blob())
    const image = new Image()

    try {
        await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve()
            image.onerror = () => reject(new Error("Failed to load image"))
            image.src = objectUrl
        })

        const rect = container.getBoundingClientRect()
        const canvas = document.createElement("canvas")
        canvas.width = rect.width * EXPORT_SCALE
        canvas.height = rect.height * EXPORT_SCALE

        const ctx = canvas.getContext("2d")
        if (!ctx) throw new Error("Canvas 2D context is unavailable")

        ctx.scale(EXPORT_SCALE, EXPORT_SCALE)
        ctx.drawImage(image, 0, 0, rect.width, rect.height)
        drawTexts(ctx, rect, meme, customTexts)

        return canvas
    } finally {
        URL.revokeObjectURL(objectUrl)
    }
}

/** Saves the finished meme as a PNG file. */
export function downloadCanvas(canvas: HTMLCanvasElement, filename = "image.png"): void {
    const link = document.createElement("a")
    link.download = filename
    link.href = canvas.toDataURL("image/png")

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

/** Shows the finished meme as an image in a new tab. */
export function openPreview(canvas: HTMLCanvasElement, title: string): void {
    const preview = window.open("", "_blank")
    if (!preview) throw new Error("The preview window was blocked")

    preview.document.title = title

    const image = preview.document.createElement("img")
    image.src = canvas.toDataURL("image/png")
    image.alt = title
    image.style.maxWidth = "100%"
    preview.document.body.appendChild(image)
}
