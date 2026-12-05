import trollFace from "../media/troll-face.png"
import { useTranslation } from "react-i18next"

export default function Header() {
    const { t } = useTranslation()

    return (
        <header className="header">
            <img
                src={trollFace}
                alt=""
            />
            <h1>{t("header.title")}</h1>
        </header>
    )
}
