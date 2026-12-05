import "i18next"

import type en from "./utils/locales/en.json"

// Makes `t()` keys exhaustive: a typo such as t("main.toptext") fails the build.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation"
    resources: {
      translation: typeof en
    }
    returnNull: false
  }
}
