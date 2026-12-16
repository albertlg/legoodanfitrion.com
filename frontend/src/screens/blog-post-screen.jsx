import React, { useState, useEffect, useMemo } from "react";
import { PortableText } from "@portabletext/react";
import { urlFor } from "../sanityClient";
import { fetchBlogPost } from "../lib/blog-data";
import { getInitialData, initialDataKeys } from "../lib/ssr-state";
import { Icon } from "../components/icons";
import { PublicPageHeader } from "../components/public-page-header";
import { Helmet } from "react-helmet-async";
import { SEO } from "../components/seo";
import { PublicLink } from "../components/public-link";
import { GlobalFooter } from "../components/global-footer";
import InteractiveDemo from "../components/landing/InteractiveDemo";
import { generateBlogSchema } from "../lib/blog-schema";
import { toInternalPath } from "../lib/internal-link";

const SUPPORTED_LANGUAGES = new Set(["es", "ca", "en", "fr", "it"]);

function getBlogRouteFromPath(pathname, fallbackLanguage, fallbackSlug) {
    const segments = String(pathname || "").split("/").filter(Boolean);
    const firstSegment = segments[0]?.toLowerCase();
    if (SUPPORTED_LANGUAGES.has(firstSegment) && segments[1] === "blog") {
        return { language: firstSegment, slug: segments[2] || fallbackSlug || "" };
    }
    if (firstSegment === "blog") {
        return { language: "es", slug: segments[1] || fallbackSlug || "" };
    }
    return { language: fallbackLanguage || "es", slug: fallbackSlug || "" };
}

function getPostSlug(post, fallbackSlug = "") {
    if (typeof post?.slug === "string") return post.slug;
    return post?.slug?.current || fallbackSlug || "";
}

function buildSeoTranslations(post, language, slug) {
    const translations = new Map();
    for (const translation of post?.translations || []) {
        if (translation?.lang && translation?.slug) {
            translations.set(translation.lang, {
                lang: translation.lang,
                slug: translation.slug
            });
        }
    }
    if (language && slug) {
        translations.set(language, { lang: language, slug });
    }
    return Array.from(translations.values());
}

const LINK_CLASS = "text-blue-600 dark:text-blue-400 hover:underline decoration-2 underline-offset-2";

// Enlace del cuerpo del post: los de la propia web navegan en la misma pestaña
// sin recargar (salvo Cmd/Ctrl/Shift/clic central); los externos, en otra.
function PostLink({ href, onNavigate, children }) {
    const internalPath = toInternalPath(href);
    if (!internalPath) {
        return <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>{children}</a>;
    }
    const handleClick = (event) => {
        if (!onNavigate || event.defaultPrevented) return;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onNavigate(internalPath);
    };
    return <a href={internalPath} onClick={handleClick} className={LINK_CLASS}>{children}</a>;
}

function createPortableTextComponents({ t, language, onNavigate }) {
    return {
        block: {
            h2: ({ children, value }) => <h2 id={value._key} className="text-2xl sm:text-3xl font-black mt-12 mb-6 text-gray-900 dark:text-white scroll-mt-32">{children}</h2>,
            h3: ({ children, value }) => <h3 id={value._key} className="text-xl font-bold mt-8 mb-4 text-gray-800 dark:text-gray-200 scroll-mt-32">{children}</h3>,
            normal: ({ children }) => <p className="text-base sm:text-lg text-gray-700 dark:text-gray-300 leading-relaxed mb-6 font-medium">{children}</p>,
            blockquote: ({ children }) => <blockquote className="border-l-4 border-blue-500 pl-4 sm:pl-6 py-2 my-8 text-lg sm:text-xl italic text-gray-600 dark:text-gray-400 bg-blue-50/50 dark:bg-blue-900/10 rounded-r-2xl">{children}</blockquote>,
        },
        types: {
            image: ({ value }) => {
                if (!value?.asset) return null;
                return (
                    <figure className="my-10 overflow-hidden rounded-3xl border border-black/5 dark:border-white/10 shadow-xl">
                        <img
                            src={urlFor(value).width(1200).height(675).url()}
                            alt={value.alt || ""}
                            className="w-full aspect-video object-cover"
                            loading="lazy"
                            decoding="async"
                        />
                    </figure>
                );
            },
            interactiveDemo: ({ value }) => (
                <section className="my-14 -mx-4 sm:mx-0">
                    <InteractiveDemo t={t} language={language} scenario={value?.scenario} />
                </section>
            )
        },
        list: {
            bullet: ({ children }) => <ul className="list-disc pl-6 mb-6 space-y-2 text-gray-700 dark:text-gray-300 text-base sm:text-lg font-medium">{children}</ul>,
            number: ({ children }) => <ol className="list-decimal pl-6 mb-6 space-y-2 text-gray-700 dark:text-gray-300 text-base sm:text-lg font-medium">{children}</ol>,
        },
        marks: {
            strong: ({ children }) => <strong className="font-bold text-gray-900 dark:text-white">{children}</strong>,
            link: ({ children, value }) => <PostLink href={value?.href} onNavigate={onNavigate}>{children}</PostLink>,
        },
    };
}

export function BlogPostScreen({ slug, language, themeMode, setThemeMode, t, onNavigate, session }) {
    const routeBlog = useMemo(
        () => getBlogRouteFromPath(typeof window !== "undefined" ? window.location.pathname : "", language, slug),
        [language, slug]
    );
    // Si la página viene prerenderizada, arrancamos con el mismo post que usó
    // el servidor (window.__LGA_DATA__) para que la hidratación coincida.
    const [post, setPost] = useState(
        () => getInitialData(initialDataKeys.post(routeBlog.language, routeBlog.slug || slug)) || null
    );
    const [isLoading, setIsLoading] = useState(() => !post);
    const [notFound, setNotFound] = useState(false);

    const requestLanguage = routeBlog.language;
    const requestSlug = routeBlog.slug || slug;
    const seoLanguage = requestLanguage;
    const postSlug = getPostSlug(post, requestSlug);
    const seoTranslations = useMemo(
        () => buildSeoTranslations(post, seoLanguage, postSlug),
        [post, seoLanguage, postSlug]
    );
    const seoPost = useMemo(
        () => post ? { ...post, language: seoLanguage, slug: postSlug } : null,
        [post, seoLanguage, postSlug]
    );
    const blogSchemas = useMemo(() => {
        const schemas = generateBlogSchema(seoPost);
        return Array.isArray(schemas) ? schemas : schemas ? [schemas] : [];
    }, [seoPost]);
    const portableTextComponents = useMemo(
        () => createPortableTextComponents({ t, language: seoLanguage, onNavigate }),
        [t, seoLanguage, onNavigate]
    );

    // 1️⃣ PRIMER EFECTO: Traer el post validando el idioma (A prueba de carreras de red)
    useEffect(() => {
        let isMounted = true; // 🚀 FIX: Creamos un "semáforo" para esta petición

        // Ya tenemos este post (prerender): no lo volvemos a pedir.
        if (post && getPostSlug(post) === requestSlug && post.language === requestLanguage) {
            setIsLoading(false);
            return () => {
                isMounted = false;
            };
        }

        setIsLoading(true);
        setNotFound(false);
        fetchBlogPost(requestLanguage, requestSlug)
            .then((data) => {
                if (!isMounted) return; // 🚀 FIX: Si se disparó otra petición mientras tanto, ignoramos esta

                if (data) {
                    setPost(data);
                } else {
                    setNotFound(true);
                }
                setIsLoading(false);
            })
            .catch((error) => {
                if (!isMounted) return; // 🚀 FIX: Lo mismo para los errores
                console.error("Error fetching post:", error);
                setNotFound(true);
                setIsLoading(false);
            });

        // 🚀 FIX: Función de limpieza. Cuando el componente se actualiza con un nuevo idioma,
        // pone el semáforo de la petición anterior en rojo.
        return () => {
            isMounted = false;
        };
    }, [requestSlug, requestLanguage, post]);

    // 🚀 FIX: Interceptamos el selector de idioma localmente ANTES de que App.jsx rompa la URL
    const handleLocalLanguageChange = (newLang) => {
        if (newLang === seoLanguage) return;

        // 🚀 FIX CLAVE: Guardamos el idioma antes de navegar
        window.localStorage.setItem("legood-language", newLang);

        if (post && post.translations) {
            const translation = post.translations.find(t => t?.lang === newLang);
            if (translation && translation.slug) {
                const newUrl = newLang === "es" ? `/blog/${translation.slug}` : `/${newLang}/blog/${translation.slug}`;
                onNavigate(newUrl);
                return;
            }
        }

        const fallbackUrl = newLang === "es" ? `/blog` : `/${newLang}/blog`;
        onNavigate(fallbackUrl);
    };

    const tocHeadings = useMemo(() => {
        if (!post?.body) return [];
        return post.body
            .filter((block) => block._type === "block" && ["h2", "h3"].includes(block.style))
            .map((block) => ({ id: block._key, text: block.children[0]?.text || "", level: block.style }));
    }, [post]);

    if (isLoading) {
        return (
            <main className="min-h-screen bg-gray-50 dark:bg-[#0A0D14] text-gray-900 dark:text-white pt-32 pb-24 px-6">
                <div className="max-w-3xl mx-auto animate-pulse" aria-busy="true" aria-live="polite">
                    <div className="h-3 w-28 rounded-full bg-gray-200 dark:bg-gray-700 mb-6" />
                    <div className="h-10 w-full rounded-lg bg-gray-200 dark:bg-gray-700 mb-4" />
                    <div className="h-10 w-3/4 rounded-lg bg-gray-200 dark:bg-gray-700 mb-10" />
                    <div className="flex items-center gap-3 mb-10">
                        <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700" />
                        <div className="flex flex-col gap-2">
                            <div className="h-3 w-32 rounded bg-gray-200 dark:bg-gray-700" />
                            <div className="h-2 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                        </div>
                    </div>
                    <div className="w-full aspect-video rounded-3xl bg-gray-200 dark:bg-gray-700 mb-12" />
                    <div className="space-y-3">
                        <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />
                        <div className="h-4 w-11/12 rounded bg-gray-200 dark:bg-gray-700" />
                        <div className="h-4 w-10/12 rounded bg-gray-200 dark:bg-gray-700" />
                        <div className="h-4 w-9/12 rounded bg-gray-200 dark:bg-gray-700" />
                    </div>
                </div>
            </main>
        );
    }

    if (notFound || !post) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-[#0A0D14] flex flex-col items-center justify-center p-4">
                <Icon name="sparkle" className="w-12 h-12 text-gray-400 dark:text-gray-600 mb-6" />
                <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white mb-2 text-center">{t("blog_not_found")}</h1>
                <p className="text-gray-500 dark:text-gray-400 mb-8 text-center max-w-md">{t("blog_not_found_subtitle")}</p>
                <button onClick={() => onNavigate("/blog")} className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 transition-transform hover:scale-[1.02]">{t("blog_back")}</button>
            </div>
        );
    }

    return (
        <main className="min-h-screen relative bg-gray-50 dark:bg-[#0A0D14] text-gray-900 dark:text-white font-sans overflow-x-clip flex flex-col">
            {/* 🚀 SEO DINÁMICO: El componente maestro se encarga de todo el hreflang */}
            <SEO
                title={`${post.title} | ${t("app_name")}`}
                description={post.excerpt || t("blog_subtitle")}
                image={post.mainImage ? urlFor(post.mainImage).width(1200).height(630).url() : null}
                language={seoLanguage}
                slug={postSlug}
                isBlogPost={true}
                translations={seoTranslations}
            />

            <Helmet>
                {blogSchemas.map((schema, index) => (
                    <script key={`${schema["@type"]}-${index}`} type="application/ld+json">
                        {JSON.stringify(schema)}
                    </script>
                ))}
            </Helmet>

            <div className="fixed top-[-10%] right-[-5%] w-[400px] h-[400px] bg-blue-500/10 dark:bg-blue-600/5 rounded-full mix-blend-multiply filter blur-[100px] pointer-events-none z-0"></div>

            <PublicPageHeader
                t={t}
                language={seoLanguage}
                setLanguage={handleLocalLanguageChange}
                themeMode={themeMode}
                setThemeMode={setThemeMode}
                onNavigate={onNavigate}
                activeKey="blog"
            />

            <div className="flex-1 relative z-10 max-w-7xl mx-auto px-6 py-32 flex flex-col lg:flex-row gap-12 items-start w-full">

                {tocHeadings.length > 0 && (
                    <aside className="hidden lg:block w-64 shrink-0 sticky top-24 self-start max-h-[80vh] overflow-y-auto">
                        <div className="bg-white/60 dark:bg-white/5 backdrop-blur-xl border border-black/5 dark:border-white/10 p-6 rounded-3xl shadow-sm">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-4">
                                {t("blog_toc_title")}
                            </h4>
                            <nav className="flex flex-col gap-3">
                                {tocHeadings.map((heading) => (
                                    <a
                                        key={heading.id}
                                        href={`#${heading.id}`}
                                        className={`text-sm transition-colors hover:text-blue-600 dark:hover:text-blue-400 ${heading.level === "h3" ? "pl-4 text-gray-500 dark:text-gray-400" : "font-bold text-gray-700 dark:text-gray-300"
                                            }`}
                                    >
                                        {heading.text}
                                    </a>
                                ))}
                            </nav>
                        </div>
                    </aside>
                )}

                <article className="w-full max-w-3xl lg:max-w-none mx-auto lg:mx-0">
                    <PublicLink
                        to="/blog"
                        language={seoLanguage}
                        onNavigate={onNavigate}
                        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                    >
                        <Icon name="arrow_left" className="w-4 h-4" />
                        {t("blog_back")}
                    </PublicLink>
                    {tocHeadings.length > 0 ? (
                        <div className="lg:hidden sticky top-20 z-20 mb-6 rounded-2xl border border-black/10 dark:border-white/10 bg-white/85 dark:bg-gray-900/85 backdrop-blur-xl p-3 shadow-sm">
                            <details>
                                <summary className="list-none flex items-center justify-between text-xs font-black uppercase tracking-wider text-gray-700 dark:text-gray-300">
                                    {t("blog_toc_title")}
                                    <Icon name="chevron_down" className="w-4 h-4" />
                                </summary>
                                <nav className="mt-3 flex flex-col gap-2">
                                    {tocHeadings.map((heading) => (
                                        <a
                                            key={`mobile-${heading.id}`}
                                            href={`#${heading.id}`}
                                            className={`text-sm transition-colors hover:text-blue-600 dark:hover:text-blue-400 ${heading.level === "h3" ? "pl-3 text-gray-500 dark:text-gray-400" : "font-bold text-gray-700 dark:text-gray-300"}`}
                                        >
                                            {heading.text}
                                        </a>
                                    ))}
                                </nav>
                            </details>
                        </div>
                    ) : null}

                    <header className="mb-10 sm:mb-12">
                        <div className="flex items-center gap-4 mb-6">
                            <p suppressHydrationWarning className="text-[10px] font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                                {new Date(post.publishedAt).toLocaleDateString(seoLanguage, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
                            </p>
                            {post.categories && post.categories.length > 0 && (
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-300 dark:text-gray-700 hidden sm:inline">•</span>
                                    {post.categories.map(cat => (
                                        <span key={cat} className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800/30 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-sm">
                                            {cat}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-gray-900 dark:text-white tracking-tight leading-tight text-balance">
                            {post.title}
                        </h1>

                        <div className="flex items-center gap-3 mt-8">
                            {post.authorImage ? (
                                <img
                                    src={urlFor(post.authorImage).width(100).height(100).url()}
                                    alt={post.authorName}
                                    className="w-10 h-10 rounded-full object-cover bg-gray-200 dark:bg-gray-800 border border-black/5 dark:border-white/10"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/30">
                                    <Icon name="user" className="w-5 h-5" />
                                </div>
                            )}
                            <div className="flex flex-col">
                                <span className="text-sm font-black text-gray-900 dark:text-white">
                                    {post.authorName || "Equipo LGA"}
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                    {t("blog_author_label")}
                                </span>
                            </div>
                        </div>
                    </header>

                    {post.mainImage && (
                        <div className="w-full aspect-video rounded-3xl overflow-hidden mb-12 shadow-xl border border-black/5 dark:border-white/10">
                            {/* Candidata a LCP: prioridad alta (fetchpriority en minúsculas para React 18). */}
                            <img
                                src={urlFor(post.mainImage).width(1200).height(675).url()}
                                alt={post.title}
                                width="1200"
                                height="675"
                                fetchpriority="high"
                                className="w-full h-full object-cover"
                            />
                        </div>
                    )}

                    <div className="prose-custom">
                        <PortableText value={post.body} components={portableTextComponents} />
                    </div>

                    <div className="mt-20 p-8 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-3xl flex flex-col sm:flex-row justify-between items-center gap-6 text-center sm:text-left">
                        <div className="flex flex-col gap-1">
                            <p className="font-black text-lg text-gray-900 dark:text-white">{t("blog_cta_footer")}</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                            <PublicLink
                                to="/"
                                language={seoLanguage}
                                onNavigate={onNavigate}
                                className="shrink-0 px-6 py-3 border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/5 text-gray-800 dark:text-gray-100 rounded-xl font-bold text-center"
                            >
                                {t("landing_back_home")}
                            </PublicLink>
                            <button
                                onClick={() => onNavigate(session?.user?.id ? "/app" : "/login")}
                                className="shrink-0 px-8 py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-black shadow-sm hover:shadow-md hover:scale-[1.02] transition-transform"
                            >
                                {session?.user?.id ? t("landing_cta_open_app") : t("blog_cta_button")}
                            </button>
                        </div>
                    </div>
                </article>
            </div>
            <GlobalFooter t={t} onNavigate={onNavigate} language={seoLanguage} />
        </main>
    );
}
