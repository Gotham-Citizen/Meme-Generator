# Meme Generator

A fully interactive React-based meme generator that lets you create custom memes with unlimited text boxes, drag-and-drop positioning, and real-time editing.

[![Demo](./media/demo.gif)](./media/demo-video.mp4)

## ▶️ Live Demo

<a href="https://gotham-citizen.github.io/Meme-Generator/">
  <img src="./media/live-demo.png" alt="Meme Generator Screenshot" width="600">
</a>

Click the image above or [here](https://gotham-citizen.github.io/Meme-Generator/) to try it!

## ✨ Features

- 🖼️ **Random Meme Templates** - Fetches the full meme list from the Imgflip API and cycles through random templates (never repeating the current image twice in a row)
- 📝 **Flexible Text Editing** - Edit the default top and bottom text, plus add as many custom text boxes as you like
- ➕ **Add/Remove Text Boxes** - Click "+ Add Text Box" to insert a new editable text box, or click the "×" button to remove one
- 🖱️ **Drag & Drop** - Reposition the top text, bottom text, or any custom text box by dragging it anywhere over the meme image (works on both desktop and touch screens)
- 📏 **Editable Font Size** - Increase/decrease font size with +/− buttons, or click directly on the font size display to type a custom value (clamped between 0.5rem and 5rem)
- 🎯 **Smart Placeholder Behavior** - Text fields clear on focus if they still hold the default placeholder text, and restore the default if left empty on blur
- 🔄 **Image Cycling** - Get a new meme image while preserving all your text, positions, and font sizes
- 📥 **Export as PNG** - Download your created meme as a PNG image file
- 👁️ **Preview Export** - View your exported meme in a new browser window before downloading
- 💅 **Authentic Meme Style** - Impact font, uppercase text, white fill with black outline/shadow for that classic meme look
- 🌐 **Three Languages** - English, Chinese and Spanish UI, picked automatically from the browser language
- ⚠️ **Loading & Error States** - Friendly loading message while fetching templates and an error message if the API request fails

## 🛠️ Tech Stack

- **React** — UI library (hooks: `useState`, `useEffect`, `useRef`, `useCallback`)
- **TypeScript** — strict typing across components, the Imgflip API response and i18n keys
- **Imgflip API** (`api.imgflip.com/get_memes`) — Source of meme templates
- **CSS Grid & Flexbox** — Responsive form and control layout
- **Karla** (Google Font) — Body/UI typeface
- **Impact** — Meme text typeface

## 📦 Getting Started

### Installation

```bash
git clone <repo-url>
cd meme-generator
npm install
```

### Development

Start the dev server with hot module replacement:

```bash
npm run dev
```

### Build

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

### Lint

```bash
npm run lint
```

### Type check

```bash
npm run typecheck
```

`npm run build` runs the type check first, so a production build fails on any TypeScript error.

## 📁 Project Structure

```
meme-generator/
├── components/
│   ├── Header.tsx        # App header with troll face logo
│   └── Main.tsx          # Meme form, text inputs, pointer-based drag-and-drop, export functionality
├── src/
│   ├── App.tsx           # Root component
│   ├── main.tsx          # React entry point
│   ├── types.ts          # Shared types (meme state, custom text boxes, API response)
│   ├── i18next.d.ts      # Makes translation keys type-checked
│   └── utils/
│       ├── i18n.ts       # i18next setup and language detection
│       └── locales/      # en / zh / es translations
├── styles/
│   └── index.css         # Global styles (form, controls, draggable text, meme container)
├── media/
│   ├── troll-face.png    # Header logo image
│   ├── live-demo.png     # Screenshot for live demo link
│   ├── demo.gif          # Animated GIF showing app functionality
│   └── demo-video.mp4    # Demo video showing app usage
├── index.html            # HTML entry point
├── vite.config.ts        # Vite configuration
├── tsconfig.json         # App TypeScript configuration
├── tsconfig.node.json    # TypeScript configuration for the Vite config
├── eslint.config.js      # ESLint configuration (typescript-eslint)
├── package.json          # Dependencies and scripts
└── package-lock.json     # Locked dependencies
```

## 🎯 How It Works

1. On mount, the app fetches the list of popular meme templates from the Imgflip API.
2. A default meme image and placeholder top/bottom text are shown.
3. Edit the **Top Text** and **Bottom Text** fields, or click **"+ Add Text Box"** to add additional custom text fields (they fill the form's two-column grid, two per row, and stack into a single full-width column on screens 500px wide or narrower).
4. **Drag any text** on the meme preview to reposition it — positions are stored as percentages so they stay correct if the image resizes.
5. Use the **+ / −** buttons to scale all text at once, or click the font size value itself to type an exact number.
6. Click **"Get a new meme image 🖼"** to swap in a different random template while keeping all your text, positions, and font sizes intact.
7. Click the **"×"** on any custom text box to remove it.
8. Click **⬇️ Download PNG** to save your meme as an image file, or **👁️ Preview Export** to open it in a new browser window first.

## 📝 Notes

- The font size display and custom text inputs use placeholder/default-value logic: leaving a field empty on blur restores its previous default rather than staying blank.
- Dragging is implemented with pointer events (`pointerdown`/`pointermove`/`pointerup`) rather than the native HTML5 drag-and-drop API, so it works consistently across browsers and on both desktop and touch screens.
- The UI language follows `navigator.language` on load (English fallback); there is no in-app language switcher.