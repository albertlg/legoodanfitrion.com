// Enlaces que apuntan a la propia web (p. ej. los enlaces internos que se
// escriben en Sanity como https://legoodanfitrion.com/...). Devuelve la ruta
// (con query y ancla) para navegar dentro de la SPA, o null si es externo.
const SITE_HOSTS = new Set(["legoodanfitrion.com", "www.legoodanfitrion.com"]);

export function toInternalPath(href) {
    const value = String(href || "").trim();
    if (!value) return null;
    if (value.startsWith("/") && !value.startsWith("//")) return value;
    let url;
    try {
        url = new URL(value);
    } catch {
        return null;
    }
    if (!/^https?:$/.test(url.protocol) || !SITE_HOSTS.has(url.hostname)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
}
