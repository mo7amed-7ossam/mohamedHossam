"""Build the blog from blog/posts.json.

Writes blog/<slug>.html for every post and refreshes the cards between the
POSTS markers in commingsoon.html (the blog home). Run from anywhere:
    python blog/build.py
Self-check: python blog/build.py --check  (builds, then asserts every post page and card exists)

The site is English: each post keeps its original Arabic text in "body" and is shown from
"body_en" (a faithful English translation). The build stops before writing anything if one is missing.
"""
import html
import json
import pathlib
import re
import sys

BLOG = pathlib.Path(__file__).resolve().parent
ROOT = BLOG.parent
HOME = ROOT / "commingsoon.html"
VERSION = "20261130-brand-01"


def esc(s):
    return html.escape(s, quote=True)


def body_html(text):
    """Blank line = new paragraph; lines starting with '- ' become a list."""
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = [l for l in block.split("\n") if l.strip()]
        items, para = [], []
        for line in lines:
            if line.lstrip().startswith("- "):
                if para:
                    out.append("<p>" + "<br>".join(esc(p) for p in para) + "</p>")
                    para = []
                items.append(line.lstrip()[2:])
            else:
                if items:
                    out.append("<ul>" + "".join(f"<li>{esc(i)}</li>" for i in items) + "</ul>")
                    items = []
                para.append(line)
        if para:
            out.append("<p>" + "<br>".join(esc(p) for p in para) + "</p>")
        if items:
            out.append("<ul>" + "".join(f"<li>{esc(i)}</li>" for i in items) + "</ul>")
    return "\n".join(out)


def media_html(m):
    if not m:
        return ""
    if m["type"] == "video":
        return (f'<video class="media" controls preload="metadata" playsinline poster="{esc(m.get("poster", ""))}">'
                f'<source src="{esc(m["src"])}" type="video/mp4">{esc(m.get("alt", ""))}</video>')
    return f'<img class="media" src="{esc(m["src"])}" alt="{esc(m.get("alt", ""))}">'


def linkedin_url(p):
    return f"https://www.linkedin.com/feed/update/urn:li:activity:{p['activity']}/"


def nice_date(d):
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    y, m, day = d.split("-")
    return f"{months[int(m) - 1]} {int(day)}, {y}"


ARTICLE = """<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title} | Mohamed Hossam</title>
    <meta name="description" content="{summary}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Mohamed Hossam">
    <meta property="og:title" content="{title}">
    <meta property="og:description" content="{summary}">
    <meta property="og:url" content="{page_url}">
    <meta property="og:image" content="{og_image}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="{og_image}">
    <link rel="canonical" href="{page_url}">
    <link rel="icon" type="image/png" sizes="32x32" href="../imgs/favicon-32.png?v=m7">
    <link rel="icon" type="image/png" sizes="192x192" href="../imgs/favicon-192.png?v=m7">
    <link rel="apple-touch-icon" href="../imgs/apple-touch-icon.png?v=m7">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="blog.css?v={version}">
</head>

<body>
    <div class="loading"></div>
    <div class="wrap">
        <header class="top">
            <a class="back" href="../commingsoon.html"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> All posts</a>
            <a class="brand" href="https://mohamed-hossam.vercel.app/"><svg class="brand-m7" viewBox="8 18 84 68" aria-hidden="true"><path d="M14 80 V24 H34 L50 58" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 58 L66 24 H86 V80" fill="none" stroke="#78cc6d" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>MO<span>7</span>AMED <span>7</span>OSSAM</a>
        </header>

        <article class="article">
            <div class="article-head">
                <div class="tags">{tags}</div>
                <h1>{title}</h1>
                <p class="meta">{date} · first published on LinkedIn · {impressions} impressions</p>
                <p class="translated"><i class="fa-solid fa-language" aria-hidden="true"></i> Translated from the original Arabic post on <a href="{linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>.</p>
            </div>
            {media}
            <div class="article-body">
{body}
            </div>
            <div class="hashtags">{hashtags}</div>
            <div class="article-foot">
                <a class="btn btn-primary" href="{linkedin}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-linkedin" aria-hidden="true"></i> Comment on LinkedIn</a>
                <a class="btn btn-ghost" href="../commingsoon.html">More posts</a>
            </div>
        </article>

        <footer>
            <span>© Mohamed Hossam · Muscat, Oman</span>
            <a href="https://mohamed-hossam.vercel.app/#contact">Get in touch</a>
        </footer>
    </div>

    <script src="../js/jquery-3.7.1.js"></script>
    <script src="../js/main.js?v=20261129-nav-01"></script>
</body>

</html>
"""

CARD = """                    <a class="post" href="blog/{slug}.html">
                        {thumb}
                        <div class="tags">{tags}</div>
                        <h3>{title}</h3>
                        <p>{summary}</p>
                        <div class="post-foot"><span class="meta">{date} · {impressions} impressions</span><span class="read">Read <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div>
                    </a>"""


SITE = "https://mohamed-hossam.vercel.app"


def og_image(p):
    """Link-preview image: the post's own picture (or video poster), else the site card."""
    m = p.get("media") or {}
    src = m.get("poster") if m.get("type") == "video" else m.get("src")
    if src and src.lower().endswith(".png"):
        # WhatsApp skips large previews: use a light 1200px JPG copy (made once, next to the PNG)
        jpg = src[:-4] + "-og.jpg"
        if not (BLOG / jpg).exists():
            try:
                from PIL import Image
                im = Image.open(BLOG / src).convert("RGB")
                im.thumbnail((1200, 1200))
                im.save(BLOG / jpg, quality=84, optimize=True, progressive=True)
            except Exception:
                jpg = src  # no Pillow: fall back to the PNG
        src = jpg
    return f"{SITE}/blog/{src}" if src else f"{SITE}/imgs/og-image.jpg"


def thumb_html(p):
    m = p.get("media") or {}
    src = m.get("poster") if m.get("type") == "video" else m.get("src")
    if not src:
        return f'<span class="post-icon"><i class="fa-solid {esc(p.get("icon", "fa-pen-nib"))}" aria-hidden="true"></i></span>'
    play = '<span class="play"><i class="fa-solid fa-play" aria-hidden="true"></i></span>' if m.get("type") == "video" else ""
    return f'<span class="thumb"><img src="blog/{esc(src)}" alt="" loading="lazy">{play}</span>'


SHARE = """                    <a class="share" href="{link}" target="_blank" rel="noopener noreferrer">
                        <div class="share-head"><span class="avatar" aria-hidden="true">{initial}</span><span><b>{author}</b><small>{role}</small></span></div>
                        <h3>{title}</h3>
                        <p>{summary}</p>
                        <div class="share-foot"><span class="tag">{tag} · {year}</span><span class="read">View on LinkedIn <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span></div>
                    </a>"""


def build_shares(home):
    path = BLOG / "shares.json"
    shares = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    cards = "\n\n".join(SHARE.format(
        link=esc(s["link"]), initial=esc(s["author"][:1].upper()), author=esc(s["author"]), role=esc(s.get("role", "")),
        title=esc(s["title_en"]), summary=esc(s["summary_en"]), tag=esc(s.get("tag", "")), year=esc(s.get("year", ""))) for s in shares)
    new, n = re.subn(r"(<!-- SHARES:START -->).*?(\s*<!-- SHARES:END -->)", lambda m: m.group(1) + "\n" + cards + m.group(2), home, flags=re.S)
    if n != 1:
        sys.exit("SHARES markers not found in commingsoon.html")
    return new, shares


def build():
    posts = sorted(json.loads((BLOG / "posts.json").read_text(encoding="utf-8")), key=lambda p: p["date"], reverse=True)
    for p in posts:
        if not str(p.get("body_en", "")).strip():
            sys.exit(f"post {p['slug']}: missing body_en (English translation of the Arabic body)")
    for p in posts:
        page = ARTICLE.format(
            page_url=f"{SITE}/blog/{p['slug']}.html", og_image=og_image(p),
            title=esc(p["title_en"]), summary=esc(p["summary_en"]), version=VERSION,
            tags="".join(f"<span>{esc(t)}</span>" for t in p["tags"]),
            date=nice_date(p["date"]), impressions=esc(p.get("impressions", "")),
            media=media_html(p.get("media")), body=body_html(p["body_en"]),
            hashtags=" ".join(f"<span>#{esc(h)}</span>" for h in p.get("hashtags", [])),
            linkedin=linkedin_url(p))
        (BLOG / f"{p['slug']}.html").write_text(page, encoding="utf-8")

    cards = "\n\n".join(CARD.format(
        slug=p["slug"], thumb=thumb_html(p), title=esc(p["title_en"]), summary=esc(p["summary_en"]),
        tags="".join(f"<span>{esc(t)}</span>" for t in p["tags"]),
        date=nice_date(p["date"]), impressions=esc(p.get("impressions", ""))) for p in posts)
    home = HOME.read_text(encoding="utf-8")
    new, n = re.subn(r"(<!-- POSTS:START -->).*?(\s*<!-- POSTS:END -->)", lambda m: m.group(1) + "\n" + cards + m.group(2), home, flags=re.S)
    if n != 1:
        sys.exit("POSTS markers not found in commingsoon.html")
    new, _ = build_shares(new)
    HOME.write_text(new, encoding="utf-8")
    return posts


if __name__ == "__main__":
    posts = build()
    if "--check" in sys.argv:
        home = HOME.read_text(encoding="utf-8")
        for p in posts:
            assert (BLOG / f"{p['slug']}.html").exists(), p["slug"]
            assert f'href="blog/{p["slug"]}.html"' in home, p["slug"]
            m = p.get("media") or {}
            for key in ("src", "poster"):
                if m.get(key):
                    assert (BLOG / m[key]).exists(), m[key]
        for sh in json.loads((BLOG / "shares.json").read_text(encoding="utf-8")):
            assert sh["link"].startswith("https://"), sh
            assert f'href="{esc(sh["link"])}"' in home, sh["link"]
    print(f"built {len(posts)} posts")
