import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import type {
    CustomTextBox,
    DraggableKey,
    ImgflipResponse,
    MemeState,
    MemeTemplate,
} from "../src/types"
import { downloadCanvas, openPreview, renderMeme } from "../src/utils/exportMeme"

const MIN_FONT_SIZE = 0.5
const MAX_FONT_SIZE = 5
const FONT_STEP = 0.5
const DEFAULT_MEME_URL = "https://i.imgflip.com/1bij.jpg"
const MEME_API_URL = "https://api.imgflip.com/get_memes"

/** A caption field: either a built-in one, or the id of a custom text box. */
type TextField = "topText" | "bottomText" | number

function clampPercent(value: number): number {
    return Math.max(0, Math.min(100, value))
}

function clampFontSize(value: number): number {
    return Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, value))
}

export default function Main() {
    const { t } = useTranslation()

    const [meme, setMeme] = useState<MemeState>(() => ({
        topText: t("defaults.topText"),
        bottomText: t("defaults.bottomText"),
        imageUrl: DEFAULT_MEME_URL,
        topTextX: 50,
        topTextY: 20,
        bottomTextX: 50,
        bottomTextY: 80,
        fontSize: 2,
    }))
    const [allMemes, setAllMemes] = useState<MemeTemplate[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [dragging, setDragging] = useState<DraggableKey | null>(null)
    const [customTexts, setCustomTexts] = useState<CustomTextBox[]>([])
    const [nextId, setNextId] = useState(1)

    const memeRef = useRef<HTMLDivElement>(null)
    const textRefs = useRef<Record<string, HTMLSpanElement | null>>({})
    const dragOffsetRef = useRef({ x: 0, y: 0 })

    useEffect(() => {
        let cancelled = false

        fetch(MEME_API_URL)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                return res.json() as Promise<ImgflipResponse>
            })
            .then((data) => {
                if (!cancelled) setAllMemes(data.data.memes)
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : String(err))
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [])

    /** Writes a value into either a built-in caption or a custom text box. */
    function setTextField(field: TextField, value: string) {
        if (typeof field === "number") {
            setCustomTexts((prev) =>
                prev.map((text) => (text.id === field ? { ...text, text: value } : text)),
            )
        } else {
            setMeme((prev) => ({ ...prev, [field]: value }))
        }
    }

    function getMemeImage() {
        const pool = allMemes.filter((candidate) => candidate.url !== meme.imageUrl)
        const choices = pool.length > 0 ? pool : allMemes
        const picked = choices[Math.floor(Math.random() * choices.length)]
        if (!picked) return

        setMeme((prev) => ({ ...prev, imageUrl: picked.url }))
    }

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
        const { value, name, id } = event.currentTarget
        if (name === "topText" || name === "bottomText") {
            setTextField(name, value)
            return
        }
        if (id) setTextField(Number(id), value)
    }

    function increaseFontSize() {
        const fontSize = clampFontSize(meme.fontSize + FONT_STEP)
        setMeme((prev) => ({ ...prev, fontSize }))
        setCustomTexts((prev) => prev.map((text) => ({ ...text, fontSize })))
    }

    function decreaseFontSize() {
        const fontSize = clampFontSize(meme.fontSize - FONT_STEP)
        setMeme((prev) => ({ ...prev, fontSize }))
        setCustomTexts((prev) => prev.map((text) => ({ ...text, fontSize })))
    }

    function handleFontSizeInput(event: React.FocusEvent<HTMLSpanElement>) {
        const parsed = parseFloat(event.currentTarget.textContent ?? "")
        if (Number.isNaN(parsed)) return

        const fontSize = clampFontSize(parsed)
        setMeme((prev) => ({ ...prev, fontSize }))
        setCustomTexts((prev) => prev.map((text) => ({ ...text, fontSize })))
    }

    function handleFontSizeKeyDown(event: React.KeyboardEvent<HTMLSpanElement>) {
        if (event.key === "Enter") {
            event.preventDefault()
            event.currentTarget.blur()
        }
    }

    function addTextBox() {
        const newText: CustomTextBox = {
            id: nextId,
            text: t("main.newText"),
            x: 50,
            y: 50,
            fontSize: meme.fontSize,
        }
        setCustomTexts((prev) => [...prev, newText])
        setNextId((prev) => prev + 1)
    }

    function removeTextBox(id: number) {
        setCustomTexts((prev) => prev.filter((text) => text.id !== id))
        delete textRefs.current[`custom-${id}`]
    }

    function handlePointerDown(event: React.PointerEvent<HTMLSpanElement>, key: DraggableKey) {
        event.preventDefault()

        const textElement = textRefs.current[key]
        if (!textElement) return

        const textRect = textElement.getBoundingClientRect()
        dragOffsetRef.current = {
            x: event.clientX - (textRect.left + textRect.width / 2),
            y: event.clientY - (textRect.top + textRect.height / 2),
        }

        setDragging(key)
    }

    const handlePointerMove = useCallback(
        (event: PointerEvent) => {
            if (!dragging || !memeRef.current) return
            event.preventDefault()

            const rect = memeRef.current.getBoundingClientRect()
            const x = clampPercent(
                ((event.clientX - rect.left - dragOffsetRef.current.x) / rect.width) * 100,
            )
            const y = clampPercent(
                ((event.clientY - rect.top - dragOffsetRef.current.y) / rect.height) * 100,
            )

            if (dragging === "topText") {
                setMeme((prev) => ({ ...prev, topTextX: x, topTextY: y }))
            } else if (dragging === "bottomText") {
                setMeme((prev) => ({ ...prev, bottomTextX: x, bottomTextY: y }))
            } else {
                const id = Number(dragging.slice("custom-".length))
                setCustomTexts((prev) =>
                    prev.map((text) => (text.id === id ? { ...text, x, y } : text)),
                )
            }
        },
        [dragging],
    )

    const handlePointerUp = useCallback(() => {
        setDragging(null)
    }, [])

    useEffect(() => {
        if (!dragging) return

        window.addEventListener("pointermove", handlePointerMove)
        window.addEventListener("pointerup", handlePointerUp)

        return () => {
            window.removeEventListener("pointermove", handlePointerMove)
            window.removeEventListener("pointerup", handlePointerUp)
        }
    }, [dragging, handlePointerMove, handlePointerUp])

    function handleFocus(
        event: React.FocusEvent<HTMLInputElement>,
        field: TextField,
        defaultValue: string,
    ) {
        if (event.currentTarget.value === defaultValue) setTextField(field, "")
    }

    function handleBlur(
        event: React.FocusEvent<HTMLInputElement>,
        field: TextField,
        defaultValue: string,
    ) {
        if (event.currentTarget.value === "") setTextField(field, defaultValue)
    }

    /** Opens the finished meme as an image in a new tab. */
    async function exportAsDataURL() {
        const memeElement = memeRef.current
        if (!memeElement) return

        try {
            const canvas = await renderMeme(meme.imageUrl, memeElement, meme, customTexts)
            openPreview(canvas, t("header.title"))
        } catch (exportError) {
            console.error("Export error:", exportError)
            alert(t("export.failedPreview"))
        }
    }

    /** Downloads the finished meme as a PNG file. */
    async function exportAsPNG() {
        const memeElement = memeRef.current
        if (!memeElement) return

        try {
            const canvas = await renderMeme(meme.imageUrl, memeElement, meme, customTexts)
            downloadCanvas(canvas, "meme.png")
        } catch (exportError) {
            console.error("Export error:", exportError)
            alert(t("export.failedDownload"))
        }
    }

    if (error) return <main><p className="error">{t("main.loadError", { error })}</p></main>
    if (loading) return <main><p className="loading">{t("main.loading")}</p></main>

    return (
        <main>
            <div className="form">
                {/* Top Text - first cell of the form's two-column grid */}
                <label>{t("main.topText")}
                    <input
                        type="text"
                        placeholder={t("defaults.topText")}
                        name="topText"
                        onChange={handleChange}
                        value={meme.topText}
                        onFocus={(e) => handleFocus(e, "topText", t("defaults.topText"))}
                        onBlur={(e) => handleBlur(e, "topText", t("defaults.topText"))}
                    />
                </label>

                {/* Bottom Text - second cell, alongside Top Text */}
                <label>{t("main.bottomText")}
                    <input
                        type="text"
                        placeholder={t("defaults.bottomText")}
                        name="bottomText"
                        onChange={handleChange}
                        value={meme.bottomText}
                        onFocus={(e) => handleFocus(e, "bottomText", t("defaults.bottomText"))}
                        onBlur={(e) => handleBlur(e, "bottomText", t("defaults.bottomText"))}
                    />
                </label>

                {/* Custom Text Inputs - auto-placed in the two-column grid, two per row;
                    the grid collapses to one column at 500px and below */}
                {customTexts.map((customText, index) => {
                    return (
                        <div
                            key={customText.id}
                            className="custom-text-wrapper"
                        >
                            <label>{t("main.customText", { index: index + 1 })}
                                <div className="custom-text-input">
                                    <input
                                        id={String(customText.id)}
                                        type="text"
                                        placeholder={t("main.enterCustomText")}
                                        value={customText.text}
                                        onChange={handleChange}
                                        onFocus={(e) => handleFocus(e, customText.id, t("main.newText"))}
                                        onBlur={(e) => handleBlur(e, customText.id, t("main.newText"))}
                                    />
                                    <button
                                        onClick={() => removeTextBox(customText.id)}
                                        type="button"
                                        className="remove-text-btn"
                                    >
                                        ×
                                    </button>
                                </div>
                            </label>
                        </div>
                    )
                })}

                {/* Font Size Controls + Add Text Box - Same line */}
                <div className="controls-row">
                    <div className="font-size-controls">
                        <button onClick={decreaseFontSize} type="button">−</button>
                        <span
                            key={meme.fontSize}
                            className="font-size-display"
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={handleFontSizeInput}
                            onKeyDown={handleFontSizeKeyDown}
                        >
                            {meme.fontSize}rem
                        </span>
                        <button onClick={increaseFontSize} type="button">+</button>
                    </div>

                    <button onClick={addTextBox} type="button" className="add-text-btn">
                        {t("main.addTextBox")}
                    </button>
                </div>

                {/* Get Meme Button - Full width */}
                <button
                    className="get-meme-btn"
                    onClick={getMemeImage}
                >
                    {t("main.getMeme")}
                </button>
            </div>

            <div className="meme" ref={memeRef}>
                <img src={meme.imageUrl} alt="Generated meme" />
                <span
                    ref={(el) => { textRefs.current["topText"] = el }}
                    className="top draggable"
                    style={{
                        left: `${meme.topTextX}%`,
                        top: `${meme.topTextY}%`,
                        transform: "translate(-50%, -50%)",
                        cursor: "grab",
                        fontSize: `${meme.fontSize}rem`,
                    }}
                    onPointerDown={(e) => handlePointerDown(e, "topText")}
                >
                    {meme.topText}
                </span>
                <span
                    ref={(el) => { textRefs.current["bottomText"] = el }}
                    className="bottom draggable"
                    style={{
                        left: `${meme.bottomTextX}%`,
                        top: `${meme.bottomTextY}%`,
                        transform: "translate(-50%, -50%)",
                        cursor: "grab",
                        fontSize: `${meme.fontSize}rem`,
                    }}
                    onPointerDown={(e) => handlePointerDown(e, "bottomText")}
                >
                    {meme.bottomText}
                </span>

                {customTexts.map((customText) => (
                    <span
                        key={customText.id}
                        ref={(el) => { textRefs.current[`custom-${customText.id}`] = el }}
                        className="draggable custom-text"
                        style={{
                            left: `${customText.x}%`,
                            top: `${customText.y}%`,
                            transform: "translate(-50%, -50%)",
                            cursor: "grab",
                            fontSize: `${customText.fontSize || meme.fontSize}rem`,
                        }}
                        onPointerDown={(e) => handlePointerDown(e, `custom-${customText.id}`)}
                    >
                        {customText.text}
                    </span>
                ))}
            </div>
            {/* Export Buttons */}
            <div className="export-controls">
                <button onClick={exportAsPNG} className="export-btn">
                    {t("export.downloadPng")}
                </button>
                <button onClick={exportAsDataURL} className="export-btn">
                    {t("export.previewExport")}
                </button>
            </div>
        </main>
    )
}
