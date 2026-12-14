const NORMALIZED_BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "")
  .trim()
  .replace(/\/+$/, "");

export const BASE_PATH: string =
  NORMALIZED_BASE_PATH && !NORMALIZED_BASE_PATH.startsWith("/")
    ? `/${NORMALIZED_BASE_PATH}`
    : NORMALIZED_BASE_PATH;

export const IS_STATIC_EXPORT: boolean =
  process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export function withBasePath(path: string): string {
  if (
    !path ||
    !BASE_PATH ||
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("blob:") ||
    path.startsWith("data:")
  ) {
    return path;
  }

  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) {
    return path;
  }

  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
