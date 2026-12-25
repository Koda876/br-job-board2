const PDF_LIMIT = 5 * 1024 * 1024

const UNREADABLE =
  "This PDF could not be read. Try again, or paste your resume text below instead."

/** Tidies the text without changing any words. */
const tidy = (text: string) =>
  text
    // Word saves its round, square and arrow bullets as these private symbols.
    .replace(/[\uF0B7\uF0A7\uF0D8]/g, "•")
    // Other private symbols are icons that mean nothing as text.
    .replace(/[\uE000-\uF8FF]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()

/**
 * Reads the text of a PDF in the browser. The file is never uploaded. Errors
 * come back as text for the visitor.
 */
export async function readPdf(
  file: File
): Promise<{ text: string } | { error: string }> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
    return {
      error:
        "That file is not a PDF. Save it as a PDF first, or paste your resume text below.",
    }
  }
  if (file.size > PDF_LIMIT) {
    return {
      error:
        "This PDF is over 5MB. Choose a smaller one, or paste your resume text below.",
    }
  }

  try {
    // Loaded only when someone picks a PDF. The legacy build also works in
    // older phone browsers. Both files must come from the same build.
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs")
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString()

    const loading = pdfjs.getDocument({ data: await file.arrayBuffer() })
    try {
      const pdf = await loading.promise
      const pages: string[] = []
      for (let number = 1; number <= pdf.numPages; number++) {
        const page = await pdf.getPage(number)
        const { items } = await page.getTextContent()
        pages.push(
          items
            .map((item) =>
              "str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""
            )
            .join("")
        )
      }

      const text = tidy(pages.join("\n\n"))
      if (!/[\p{L}\p{N}]/u.test(text)) {
        return {
          error:
            "This PDF looks like a scanned image—please copy and paste your resume text below instead.",
        }
      }
      return { text }
    } finally {
      await loading.destroy()
    }
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") {
      return {
        error:
          "This PDF is locked with a password. Save a copy without one, or paste your resume text below.",
      }
    }
    console.error("PDF could not be read:", error)
    return { error: UNREADABLE }
  }
}
