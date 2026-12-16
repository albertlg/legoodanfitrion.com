// node --test src/lib/internal-link.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { toInternalPath } from "./internal-link.js";

test("una URL absoluta del dominio propio se convierte en ruta interna", () => {
    assert.equal(
        toInternalPath("https://legoodanfitrion.com/ca/blog/menu-degustacio-5-temps-a-casa/"),
        "/ca/blog/menu-degustacio-5-temps-a-casa/"
    );
});

test("con www también es interna", () => {
    assert.equal(toInternalPath("https://www.legoodanfitrion.com/blog/x/"), "/blog/x/");
});

test("conserva la query y el ancla", () => {
    assert.equal(toInternalPath("https://legoodanfitrion.com/blog/x/?a=1#b12"), "/blog/x/?a=1#b12");
});

test("una ruta relativa que empieza por / es interna", () => {
    assert.equal(toInternalPath("/en/blog/x/"), "/en/blog/x/");
});

test("las URL externas no son internas", () => {
    assert.equal(toInternalPath("https://vinomadawine.com"), null);
    assert.equal(toInternalPath("https://legoodanfitrion.com.evil.example/blog/"), null);
});

test("//host, mailto, valores vacíos o inválidos no son internos", () => {
    assert.equal(toInternalPath("//evil.example/blog/"), null);
    assert.equal(toInternalPath("mailto:hola@legoodanfitrion.com"), null);
    assert.equal(toInternalPath(""), null);
    assert.equal(toInternalPath(undefined), null);
    assert.equal(toInternalPath("http://[nope"), null);
});
