import type { ThemeRegistrationRaw } from "shiki";

/**
 * Shiki theme whose colours are CSS variables, so highlighted code follows the
 * active theme like every other colour. The variables are declared in
 * src/styles/global.css.
 */
export const codeTheme: ThemeRegistrationRaw = {
  name: "tokens",
  type: "dark",
  fg: "var(--code-fg)",
  bg: "var(--code-bg)",
  settings: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "var(--code-comment)" },
    },
    {
      scope: ["keyword", "storage", "storage.type", "keyword.control"],
      settings: { foreground: "var(--code-keyword)" },
    },
    {
      scope: ["string", "string.quoted", "meta.preprocessor.string"],
      settings: { foreground: "var(--code-string)" },
    },
    {
      scope: ["constant.numeric", "constant.language", "constant.character"],
      settings: { foreground: "var(--code-number)" },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: "var(--code-function)" },
    },
    {
      scope: [
        "entity.name.type",
        "support.type",
        "support.class",
        "entity.name.tag",
      ],
      settings: { foreground: "var(--code-type)" },
    },
    {
      scope: ["variable", "variable.other", "meta.definition.variable"],
      settings: { foreground: "var(--code-variable)" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "var(--code-punctuation)" },
    },
  ],
};
