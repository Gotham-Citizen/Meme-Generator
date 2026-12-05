import { createRoot } from "react-dom/client"
import "./utils/i18n"
import App from "./App"

const container = document.getElementById("root")

if (!container) {
    throw new Error('Root element "#root" was not found in index.html')
}

createRoot(container).render(<App />)
