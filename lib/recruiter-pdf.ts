// Native CanvasFactory initializes DOM primitives before PDFParse; no remote PDF loading.
export async function extractRecruiterPdfText(bytes: Uint8Array): Promise<string> {
  if (bytes.byteLength < 5 || bytes.byteLength > 12 * 1024 * 1024 || Buffer.from(bytes.subarray(0, 5)).toString("ascii") !== "%PDF-") throw new Error("PDF invalide.");
  const { CanvasFactory } = await import("pdf-parse/worker");
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: Uint8Array.from(bytes), CanvasFactory });
  try {
    const result = await parser.getText();
    return String(result.text || "").replace(/\u0000/g, " ").trim();
  } finally {
    await parser.destroy();
  }
}
