// Motion: reveal sections and cards softly as they scroll in (each element once).
const REVEAL = [
    [".site-body .main-section .profile", "rv-side"],
    [".hero .header .hello, .hero .header .description, .hero .header .mini-description, .hero .header .mini-information .card", ""],
    [".mini-title, .large-title, .clients-intro, .clients-marquee, .projects-intro, .pricing-intro, .tool-stack-intro, .soft-skills-intro, .home-blog-intro, .form-note", ""],
    [".tech-group, .tool-stack-group, .soft-skill-card, .language-card, .service-card, .pricing-card, .project-feature, .home-blog-card, .projects-all, .home-blog-all", ""],
    [".experience-slider, .courses .container .card, .testimonials .slider, .testimonials .more, .contact .containr .card, .contact-map-panel, .contact-form-panel", ""],
    [".page-hero > *", ""],
    [".site-body .side-nav > *", "rv-side"],
];
const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let revealObserver = null;
const oneColumn = window.matchMedia && window.matchMedia("(max-width: 760px)").matches; // no stagger on phones
function portfolioReveal(root) {
    if (!revealObserver) return;
    REVEAL.forEach(([sel, extra]) => {
        (root || document).querySelectorAll(sel).forEach((el) => {
            if (el.classList.contains("rv") || el.dataset.rvDone) return;
            // Stagger siblings of the same kind: 0, 70, 140 ms… (capped)
            const sibs = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.matches(sel)) : [el];
            if (!oneColumn) el.style.setProperty("--rv-d", Math.min(sibs.indexOf(el), 5) * 0.07 + "s");
            el.classList.add("rv");
            if (extra) el.classList.add(extra);
            revealObserver.observe(el);
        });
    });
}
window.portfolioReveal = portfolioReveal;

// Count 34 / 5+ / 230+ up from zero the first time the hero is seen.
function countUp(el) {
    const m = (el.dataset.final || el.textContent.trim()).match(/^(\d+)(.*)$/);
    if (!m || reduceMotion) return;
    const end = Number(m[1]), suffix = m[2], start = performance.now(), dur = 1300;
    el.textContent = m[0];
    el.style.minWidth = el.offsetWidth + "px"; // keep the final width while counting
    el.textContent = "0" + suffix;
    const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3))) + suffix;
        if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

if ("IntersectionObserver" in window && !reduceMotion) {
    document.documentElement.classList.add("anim");
    revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target;
            revealObserver.unobserve(el);
            el.classList.add("rv-in");
            if (el.matches(".mini-information .card")) el.querySelectorAll(".num").forEach(countUp);
            // Hand the element back to its own hover/transition styles once it has arrived.
            setTimeout(() => { el.classList.remove("rv", "rv-in", "rv-side"); el.style.removeProperty("--rv-d"); el.dataset.rvDone = "1"; }, 1300);
        });
    }, { threshold: 0 }); // any visible pixel reveals it, so nothing can stay hidden
}

if (revealObserver) document.querySelectorAll(".mini-information .num").forEach((el) => {
    const m = el.textContent.trim().match(/^(\d+)(.*)$/);
    if (m) { el.dataset.final = m[0]; el.textContent = "0" + m[2]; } // shown as 0 until the count-up runs
});

function quickOut(ld) {
    ld.classList.add("out");
    setTimeout(() => { ld.style.display = "none"; document.documentElement.classList.remove("intro-on"); portfolioReveal(); }, 600);
}

// Hand the intro over to the page: the name lifts away, the M flies into its place in the side nav,
// and the page cascades in behind it, so the two read as one movement.
function introHandoff(ld) {
    const mark = ld.querySelector(".loading-mark");
    const target = document.querySelector(".side-nav .brand-mark svg");
    ld.classList.add("handoff");
    mark.style.animation = "none"; mark.style.transform = "none"; // hold where the intro left it
    setTimeout(() => {
        if (target && target.getClientRects().length) {
            const a = mark.getBoundingClientRect(), r = target.getBoundingClientRect(), svg = mark.querySelector("svg");
            const dx = r.left + r.width / 2 - (a.left + a.width / 2), dy = r.top + r.height / 2 - (a.top + a.height / 2), k = r.width / a.width;
            // x and y on different easings so the M travels on a curve; a small lift first, a green trail on the way
            mark.animate([{ transform: "none" }, { transform: "translateX(" + dx + "px)" }], { duration: 950, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
            svg.style.transformOrigin = "50% 50%";
            svg.animate([
                { transform: "none", filter: "drop-shadow(0 0 0 #78cc6d00)" },
                { transform: "translateY(-12px) scale(1.05)", filter: "drop-shadow(0 0 14px #78cc6d99)", offset: .2 },
                { transform: "translateY(" + dy + "px) scale(" + k + ")", filter: "drop-shadow(0 0 0 #78cc6d00)" }
            ], { duration: 950, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" });
        } else {
            mark.style.transition = "transform .7s cubic-bezier(.7,0,.2,1), opacity .5s .2s";
            mark.style.transform = "scale(.6)"; mark.style.opacity = "0";
        }
    }, 220);
    setTimeout(() => { ld.classList.add("bg-out"); portfolioReveal(); }, 330);
    setTimeout(() => {
        document.documentElement.classList.remove("intro-on");
        if (target) target.parentElement.classList.add("m7-landed");
        ld.style.display = "none";
    }, 1190);
}

document.onreadystatechange = function () {
    if (document.readyState !== "complete") {
        document.querySelector("body").style.overflow = "hidden";
        document.querySelector(".loading").style.visibility = "visible";
    } else {
        const ld = document.querySelector(".loading");
        const wait = ld.classList.contains("quick") ? 0 : Math.max(0, 3650 - (performance.now() - (window.__m7t || 0))); // let the intro play
        const done = () => { clearTimeout(tm); ld.onclick = null; ld.classList.contains("quick") ? quickOut(ld) : introHandoff(ld); };
        const tm = setTimeout(done, wait); ld.onclick = done; // a click skips ahead
        document.querySelector("body").style.overflow = "visible";
    }
};

$(document).ready(function () {
    if (!document.querySelector(".loading") || getComputedStyle(document.querySelector(".loading")).display === "none") portfolioReveal();
    // let screenWidth = $(window).width();
    // console.log(screenWidth);

    // if (screenWidth > 1200) {
    //     // Append images
    //     for (let i = 2; i <= 300; i++) {
    //         $(".site-body .main-section .profile .img-box").append("<img src='imgs/avatar/mohamedHossam (" + i + ").webp' >");
    //     }

    //     // Scroll image logic
    //     let scrollFollow = 0;
    //     let fullScroll = $("html").height() - $(window).height();

    //     $(window).scroll(function () {
    //         let scrollNow = $(this).scrollTop();
    //         let slide;

    //         if (scrollNow > scrollFollow && scrollNow < fullScroll) {
    //             let go_down = setInterval(function () {
    //                 if (scrollFollow < scrollNow) {
    //                     scrollFollow++;
    //                     slide = Math.ceil(scrollFollow / fullScroll * 299);
    //                     $(".site-body .main-section .profile .img-box img").removeClass("active");
    //                     $(".site-body .main-section .profile .img-box img:nth-child(" + slide + ")").addClass("active");
    //                 } else {
    //                     clearInterval(go_down);
    //                 }
    //             }, 10);
    //         } else if (scrollNow < scrollFollow && scrollNow < fullScroll) {
    //             let go_up = setInterval(function () {
    //                 if (scrollFollow > scrollNow) {
    //                     scrollFollow--;
    //                     slide = Math.round(scrollFollow / fullScroll * 299) + 1;
    //                     $(".site-body .main-section .profile .img-box img").removeClass("active");
    //                     $(".site-body .main-section .profile .img-box img:nth-child(" + slide + ")").addClass("active");
    //                 } else {
    //                     clearInterval(go_up);
    //                 }
    //             }, 10);
    //         }
    //     });
    // } else {
    //     $(".site-body .main-section .profile .img-box").append("<div class='float-me'><img src='imgs/me.jpg'></div>");
    // }

    setInterval(function () {
        $(".hello div").toggleClass("flip");
    }, 3500);

    // Accessible experience carousel: two cards on desktop, one on small screens.
    const experienceSlider = document.querySelector(".experience-slider");
    if (experienceSlider) {
        const track = experienceSlider.querySelector(".slides");
        const cards = Array.from(experienceSlider.querySelectorAll(".experience-card"));
        const range = experienceSlider.querySelector(".experience-range");
        const progress = experienceSlider.querySelector(".experience-progress");
        const progressFill = progress.querySelector("span");
        const previous = experienceSlider.querySelector('[data-experience-direction="-1"]');
        const next = experienceSlider.querySelector('[data-experience-direction="1"]');
        let firstVisible = 0;

        const visibleCount = () => window.matchMedia("(max-width: 760px)").matches ? 1 : 2;
        const updateExperienceSlider = () => {
            const count = visibleCount();
            const maxFirst = Math.max(0, cards.length - count);
            firstVisible = Math.min(firstVisible, maxFirst);
            const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
            const step = cards[0].getBoundingClientRect().width + gap;
            track.style.transform = `translateX(${-firstVisible * step}px)`;

            const lastVisible = Math.min(firstVisible + count, cards.length);
            range.textContent = `${String(firstVisible + 1).padStart(2, "0")}–${String(lastVisible).padStart(2, "0")}`;
            previous.disabled = firstVisible === 0;
            next.disabled = firstVisible === maxFirst;
            progress.setAttribute("aria-valuemax", String(maxFirst + 1));
            progress.setAttribute("aria-valuenow", String(firstVisible + 1));
            progressFill.style.width = `${((firstVisible + 1) / (maxFirst + 1)) * 100}%`;

            cards.forEach((card, index) => {
                card.setAttribute("aria-hidden", String(index < firstVisible || index >= lastVisible));
            });
        };

        experienceSlider.querySelectorAll("[data-experience-direction]").forEach((button) => {
            button.addEventListener("click", () => {
                firstVisible += Number(button.dataset.experienceDirection);
                updateExperienceSlider();
            });
        });

        experienceSlider.addEventListener("keydown", (event) => {
            if (event.key === "ArrowRight" && !next.disabled) next.click();
            if (event.key === "ArrowLeft" && !previous.disabled) previous.click();
        });

        window.addEventListener("resize", updateExperienceSlider);
        autoSlide(experienceSlider, () => {
            if (next.disabled) { firstVisible = 0; updateExperienceSlider(); } else firstVisible++, updateExperienceSlider();
        });
        updateExperienceSlider();
    }

    // Testimonials slider: works for any number of cards (two visible on desktop, one on phones)
    const testimonialButtons = $(".testimonials .slider .large-screen button");
    const testimonialSlides = document.querySelector(".testimonials .slider .slides");
    const testimonialCount = testimonialSlides ? testimonialSlides.children.length : 5;
    if (testimonialSlides) testimonialSlides.style.setProperty("--n", testimonialCount);
    const showTestimonial = () => {
        const i = Math.max(0, testimonialButtons.index(testimonialButtons.filter(".active")));
        const boxes = testimonialSlides ? testimonialSlides.children : [];
        const step = boxes.length > 1 ? boxes[1].offsetLeft - boxes[0].offsetLeft : 0; // card width + gap, exact
        $(".testimonials .slider .slides").css({ transform: `translateX(${-i * step}px)` });
    };
    testimonialButtons.click(function () {
        testimonialButtons.removeClass("active");
        $(this).addClass("active");
        showTestimonial();
    });
    window.addEventListener("resize", showTestimonial);
    const testimonialSlider = document.querySelector(".testimonials .slider");
    if (testimonialSlider) autoSlide(testimonialSlider, () => {
        const visible = testimonialButtons.filter(":visible");
        const i = visible.index(visible.filter(".active"));
        visible.eq((i + 1) % visible.length).trigger("click", [true]);
    });

    // Menu button
    $(".menu-btn").click(function () {
        $(".mode-btn").slideToggle(200);
        $(".side-nav .links-father").slideToggle(200);
    });

    // Contact form button click event
    $(".contact form button").click(function () {
        $(this).attr("disabled", "disabled");
        sendMail(); // Send email on button click
        setTimeout(function () {
            $(".contact form button").removeAttr("disabled");
            $(".contact form button").html("Send message <i class='fa-solid fa-arrow-right'></i>");
        }, 3000);
    });

    // Mode switch button
    let mode = 0;
    $(".side-nav .mode-btn").click(function () {
        if (mode === 0) {
            mode = 1;
            $("body").removeClass("dark").addClass("light");
            $(".bg-video video").attr("src", "imgs/r-video-02.mp4");
            $(".side-nav .mode-btn i").show();
            $(".side-nav .mode-btn svg").hide();
        } else {
            mode = 0;
            $("body").addClass("dark").removeClass("light");
            $(".bg-video video").attr("src", "imgs/r-video-01-1.mp4");
            $(".side-nav .mode-btn i").hide();
            $(".side-nav .mode-btn svg").show();
        }
    });

    // Logo rows loop seamlessly: append a hidden copy so translateX(-50%) lands on the start again.
    document.querySelectorAll(".clients-track").forEach((track) => {
        Array.from(track.children).forEach((li) => {
            const copy = li.cloneNode(true);
            copy.setAttribute("aria-hidden", "true");
            copy.removeAttribute("title");
            const img = copy.querySelector("img");
            if (img) img.alt = "";
            track.appendChild(copy);
        });
    });

    // Home: latest blog posts, read from the same posts.json the blog is built from.
    const blogGrid = document.querySelector("[data-blog-latest]");
    if (blogGrid && window.fetch) {
        fetch("blog/posts.json").then((r) => r.json()).then((posts) => {
            const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
            const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
            posts.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3).forEach((p) => {
                const card = el("a", "home-blog-card");
                card.href = "blog/" + p.slug + ".html";
                const m = p.media || {};
                const src = m.type === "video" ? m.poster : m.src;
                if (src) {
                    const thumb = el("span", "home-blog-thumb");
                    const img = el("img");
                    img.src = "blog/" + src; img.alt = ""; img.loading = "lazy";
                    thumb.appendChild(img);
                    if (m.type === "video") thumb.appendChild(el("span", "home-blog-play")).innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i> Video';
                    card.appendChild(thumb);
                }
                const body = card.appendChild(el("span", "home-blog-body"));
                const tags = body.appendChild(el("span", "home-blog-tags"));
                (p.tags || []).slice(0, 2).forEach((t) => tags.appendChild(el("span", "", t)));
                body.appendChild(el("h3", "", p.title_en));
                body.appendChild(el("p", "", p.summary_en));
                const [y, mo, d] = p.date.split("-");
                const foot = body.appendChild(el("span", "home-blog-foot"));
                foot.appendChild(el("span", "meta", months[mo - 1] + " " + Number(d) + ", " + y));
                foot.appendChild(el("span", "read")).innerHTML = 'Read <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
                blogGrid.appendChild(card);
            });
            portfolioReveal(blogGrid.parentElement);
        }).catch(() => { });
    }

    // Visit report is sent when the visitor leaves, so it holds what they did.
    startVisitTracking();

    // Side nav: mark the section currently in the middle of the screen.
    if ("IntersectionObserver" in window) {
        const navItems = {};
        document.querySelectorAll(".side-nav .links a[href^='#']").forEach((a) => { navItems[a.getAttribute("href").slice(1)] = a.parentElement; });
        const navObserver = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (!e.isIntersecting || !navItems[e.target.id]) return;
                Object.values(navItems).forEach((li) => li.classList.remove("active"));
                navItems[e.target.id].classList.add("active");
            });
        }, { rootMargin: "-45% 0px -45% 0px" });
        Object.keys(navItems).forEach((id) => { const el = document.getElementById(id); if (el) navObserver.observe(el); });
    }
});

// Sliders move on their own every 5s while on screen; hovering pauses, using the controls stops it.
function autoSlide(slider, step) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let hover = false, visible = true, stopped = false;
    slider.addEventListener("mouseenter", () => { hover = true; });
    slider.addEventListener("mouseleave", () => { hover = false; });
    slider.addEventListener("click", (e) => { if (e.isTrusted) stopped = true; });
    slider.addEventListener("keydown", () => { stopped = true; });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(slider);
    setInterval(() => { if (!hover && visible && !stopped && !document.hidden) step(); }, 5000);
}

// Send email function using EmailJS
function sendMail() {
    const nameV = document.getElementById("name").value;
    const emailV = document.getElementById("mail").value;
    const messageV = document.getElementById("message").value;

    if (nameV && emailV && messageV) {
        const contact = emailV.trim();
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
        const phone = contact.replace(/[^\d]/g, "");
        const isPhone = !isEmail && phone.length >= 8 && phone.length <= 15;

        // Location is a nice-to-have: never hold the message for more than 1.5s.
        Promise.race([getVisitorInfo(), new Promise((r) => setTimeout(() => r({ ip: "" }), 1500))]).then((where) => {
            const params = Object.assign(visitorParams(where), {
                name: nameV,
                email: contact,
                message: messageV,
                reply_to: isEmail ? contact : "",
                ReplyLink: isEmail ? "mailto:" + contact : isPhone ? "https://api.whatsapp.com/send?phone=" + phone : "https://mohamed-hossam.vercel.app/",
                ReplyLabel: isEmail ? "Reply by email" : isPhone ? "Reply on WhatsApp" : "No valid email or phone — check the message",
            });
            return emailjs.send(EMAILJS_SERVICE, EMAILJS_MESSAGE_TEMPLATE, params);
        })
            .then((res) => {
                if (visitActions.indexOf("Sent a message") === -1) visitActions.push("Sent a message");
                document.getElementById("name").value = "";
                document.getElementById("mail").value = "";
                document.getElementById("message").value = "";

                console.log("Email sent successfully:", res.status, res.text);
                document.querySelector(".contact form button").innerHTML = "Thank you for contacting me <span style='color:#78cc6d'><i class='fa-regular fa-circle-check'></i></span>";
            })
            .catch((err) => {
                console.error("Failed to send email:", err);
            });
    } else {
        const pleaseSpan = document.querySelector(".please span");
        pleaseSpan.style.opacity = "1";
        setTimeout(function () {
            pleaseSpan.style.opacity = "0";
        }, 3000);
    }
}

// ---- Visit + message reports (EmailJS) ----
const EMAILJS_SERVICE = "service_yf2vi5x";
const EMAILJS_VISIT_TEMPLATE = "template_n0aalwa";
const EMAILJS_MESSAGE_TEMPLATE = "template_pk5b7uz";
const EMAILJS_PUBLIC_KEY = "oaYS_9Mjh3yy1ijEc";
const SECTION_NAMES = { about: "About", skills: "Skills", services: "Services", pricing: "Pricing", projects: "Projects", blog: "Blog", resume: "Experience", clients: "Worked with", contact: "Contact" };

const visitStart = Date.now();
const visitSections = [];
const visitActions = [];
let visitorInfo = null;
let visitorInfoValue = null;

function store(kind, key, value) {
    try {
        const s = window[kind];
        if (value === undefined) return s.getItem(key);
        s.setItem(key, value);
    } catch (e) { return null; }
}

function flagEmoji(code) {
    if (!/^[A-Za-z]{2}$/.test(code || "")) return "";
    return String.fromCodePoint(...code.toUpperCase().split("").map((c) => 127397 + c.charCodeAt(0)));
}

// Location by IP. geojs is free, keyless and CORS-open; ipwho.is is the fallback (rate-limited).
function getVisitorInfo() {
    if (!visitorInfo) {
        const fromGeojs = () => fetch("https://get.geojs.io/v1/ip/geo.json").then((r) => r.json()).then((d) => {
            if (!d || !d.ip) throw new Error("geojs");
            return { ip: d.ip, city: d.city, region: d.region !== d.city ? d.region : "", country: d.country, flag: { emoji: flagEmoji(d.country_code) }, latitude: d.latitude, longitude: d.longitude, connection: { org: d.organization_name } };
        });
        const fromIpwho = () => fetch("https://ipwho.is/").then((r) => r.json()).then((d) => {
            if (!d || !d.success) throw new Error("ipwho");
            return d;
        });
        visitorInfo = fromGeojs().catch(fromIpwho).catch(() => ({ ip: "" }))
            .then((d) => (visitorInfoValue = d));
    }
    return visitorInfo;
}

function describeDevice() {
    const ua = navigator.userAgent;
    const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown OS";
    const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
    const type = /Mobi|Android|iPhone/.test(ua) ? "Mobile" : /iPad|Tablet/.test(ua) ? "Tablet" : "Desktop";
    return type + " · " + os + " · " + browser;
}

function describeSource() {
    const ref = document.referrer;
    if (!ref) return "Direct (typed the link or opened it from an app)";
    try {
        const host = new URL(ref).hostname.replace(/^www\./, "");
        if (host === location.hostname) return "Direct";
        return host;
    } catch (e) { return ref; }
}

function formatDuration(ms) {
    const s = Math.round(ms / 1000);
    return s < 60 ? s + "s" : Math.floor(s / 60) + "m " + (s % 60) + "s";
}

function visitorParams(d) {
    const place = [d.city, d.region, d.country].filter(Boolean).join(", ") || "Unknown location";
    const conn = d.connection || {};
    return {
        Flag: (d.flag && d.flag.emoji) || "🌍",
        Location: place,
        Country: d.country || "Unknown",
        Network: conn.org || conn.isp || "Unknown network",
        MapLink: d.latitude ? "https://www.google.com/maps?q=" + d.latitude + "," + d.longitude : "https://ipwho.is/" + (d.ip || ""),
        IPAddress: d.ip || "Unknown",
        Device: describeDevice(),
        Screen: screen.width + " × " + screen.height,
        Language: navigator.language || "",
        VisitorTime: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) + " (" + Intl.DateTimeFormat().resolvedOptions().timeZone + ")",
        MuscatTime: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Muscat" }),
        Source: describeSource(),
    };
}

function startVisitTracking() {
    // Owner opt-out: open the site once with ?me to stop reports from this browser.
    if (/[?&]me\b/.test(location.search)) store("localStorage", "portfolio-me", "1");
    if (store("localStorage", "portfolio-me") === "1") return;

    getVisitorInfo();

    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                const name = SECTION_NAMES[e.target.id];
                if (e.isIntersecting && name && visitSections.indexOf(name) === -1) visitSections.push(name);
            });
        }, { rootMargin: "-45% 0px -45% 0px" }); // counted once it crosses the middle of the screen (long sections never reach a % threshold)
        Object.keys(SECTION_NAMES).forEach((id) => {
            const el = document.getElementById(id);
            if (el) io.observe(el);
        });
    }

    document.addEventListener("click", (e) => {
        const a = e.target.closest("a");
        if (!a) return;
        const href = a.getAttribute("href") || "";
        let label = "";
        if (/\.pdf$/i.test(href)) label = "Downloaded the CV";
        else if (/whatsapp/i.test(href)) label = "Opened WhatsApp";
        else if (/^mailto:/i.test(href)) label = "Clicked the email address";
        else if (/^tel:/i.test(href)) label = "Clicked the phone number";
        else if (/linkedin|github|facebook|instagram/i.test(href)) label = "Opened " + new URL(href, location.href).hostname.replace(/^www\./, "");
        else if (a.closest(".home-blog-card")) label = "Opened blog post: " + a.querySelector("h3").textContent.trim();
        else if (a.closest(".projects")) {
            const card = a.closest("article.project-feature");
            const title = card && card.querySelector("h3");
            label = "Opened project: " + (title ? title.textContent.trim() : href);
        }
        if (label && visitActions.indexOf(label) === -1) visitActions.push(label);
    }, true);

    // Free plan is 200 emails/month shared with the contact form: each email kind once per visitor per day.
    const DAY = 24 * 60 * 60 * 1000;
    const dueToday = (key) => Date.now() - Number(store("localStorage", key) || 0) >= DAY;
    const visitNumber = () => {
        const count = Number(store("localStorage", "portfolio-visit-count") || 1);
        return count === 1 ? "First visit" : "Visit #" + count + " from this browser";
    };
    const sendVisitEmail = (extra) => {
        const d = visitorInfoValue || { ip: "" };
        const params = Object.assign(visitorParams(d), { VisitNumber: visitNumber(), Page: location.origin + location.pathname }, extra);
        params.Title = extra.Title + " · " + params.Location + (extra.TitleSuffix || "");
        // keepalive lets the request finish while the tab closes (body is ~1 KB, far under the 64 KB cap)
        fetch("https://api.emailjs.com/api/v1.0/email/send", {
            method: "POST",
            keepalive: true,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ service_id: EMAILJS_SERVICE, template_id: EMAILJS_VISIT_TEMPLATE, user_id: EMAILJS_PUBLIC_KEY, template_params: params }),
        }).catch(() => { });
    };

    // 1) As soon as the site opens (waits up to 3s for the location).
    if (dueToday("portfolio-open-sent")) {
        store("localStorage", "portfolio-open-sent", String(Date.now()));
        store("localStorage", "portfolio-visit-count", String(Number(store("localStorage", "portfolio-visit-count") || 0) + 1));
        Promise.race([getVisitorInfo(), new Promise((r) => setTimeout(r, 3000))]).then(() => sendVisitEmail({
            Stage: "SOMEONE JUST OPENED YOUR PORTFOLIO",
            Title: "Opened now",
            Duration: "Just now",
            Sections: "Just arrived — a summary follows when they leave",
            Actions: "—",
        }));
    }

    // 2) When they leave: what they did. Best effort; phones sometimes kill the page first.
    // Synchronous on purpose: timers and promises may never run while the page unloads.
    const report = () => {
        if (report.sent) return;
        const ms = Date.now() - visitStart;
        if (ms < 5000) return; // bounces and bots
        report.sent = true;
        if (!dueToday("portfolio-visit-sent")) return;
        store("localStorage", "portfolio-visit-sent", String(Date.now()));
        sendVisitEmail({
            Stage: "VISIT SUMMARY",
            Title: "Visit ended",
            TitleSuffix: " · " + formatDuration(ms),
            Duration: formatDuration(ms),
            Sections: visitSections.join(" → ") || "Only the first screen",
            Actions: visitActions.join(" · ") || "Just browsed",
        });
    };

    // A quick tab switch should not end the visit: send only after 30s hidden, or on close.
    let hiddenTimer = null;
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") hiddenTimer = setTimeout(report, 30000);
        else clearTimeout(hiddenTimer);
    });
    window.addEventListener("pagehide", report);
}
