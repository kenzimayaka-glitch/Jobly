export function storeCapture(db: unknown, next: Record<string,unknown>): Promise<"new"|"change"|"same"|"review"|"busy">;
