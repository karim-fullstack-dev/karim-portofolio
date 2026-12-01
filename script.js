document.addEventListener("DOMContentLoaded", function () {

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hasHover = window.matchMedia("(hover: hover)").matches;

    // ===== MOBILE MENU =====
    var toggle = document.querySelector(".nav-toggle");
    var menu = document.getElementById("nav-menu");

    function setMenu(open) {
        menu.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    toggle.addEventListener("click", function () {
        setMenu(!menu.classList.contains("open"));
    });

    menu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            setMenu(false);
        });
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            setMenu(false);
        }
    });

    // ===== SCROLL: ACTIVE LINK + PROGRESS BAR =====
    var header = document.querySelector(".site-header");
    var navLinks = document.querySelectorAll(".nav-links a");
    var pageSections = document.querySelectorAll("section[id]");
    var scrollTicking = false;

    function updateOnScroll() {
        // progress bar
        var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        var progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
        header.style.setProperty("--p", Math.min(1, Math.max(0, progress)).toFixed(4));

        // active link
        var currentId = "home";
        var scrollPosition = window.scrollY + 160;

        pageSections.forEach(function (section) {
            if (scrollPosition >= section.offsetTop) {
                currentId = section.id;
            }
        });

        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 5) {
            currentId = pageSections[pageSections.length - 1].id;
        }

        navLinks.forEach(function (link) {
            link.classList.toggle("active", link.getAttribute("href") === "#" + currentId);
        });

        scrollTicking = false;
    }

    window.addEventListener("scroll", function () {
        if (!scrollTicking) {
            scrollTicking = true;
            window.requestAnimationFrame(updateOnScroll);
        }
    }, { passive: true });

    updateOnScroll();

    // ===== SCROLL REVEAL (with a small delay between list items) =====
    document.querySelectorAll("[data-stagger]").forEach(function (parent) {
        Array.prototype.forEach.call(parent.children, function (child, index) {
            child.classList.add("reveal");
            child.style.setProperty("--d", index);
        });
    });

    var revealItems = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in");
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });

        revealItems.forEach(function (item) {
            revealObserver.observe(item);
        });
    } else {
        revealItems.forEach(function (item) {
            item.classList.add("in");
        });
    }

    // ===== HERO: CODE EDITOR TYPING =====
    var codeElement = document.getElementById("code");

    // the typing starts when the intro screen is done (see INTRO SCREEN below)
    var startTyping = function () {};

    // colors the code (keywords, keys, strings, booleans, comments)
    function highlight(text) {
        var safe = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        return safe.replace(
            /(\/\/.*)|("[^"\n]*"?)|\b(const)\b|\b(true|false)\b|\b([A-Za-z]+)(?=:)/g,
            function (match, comment, string, keyword, bool, key) {
                if (comment) return '<span class="tok-comment">' + match + "</span>";
                if (string)  return '<span class="tok-string">' + match + "</span>";
                if (keyword) return '<span class="tok-keyword">' + match + "</span>";
                if (bool)    return '<span class="tok-bool">' + match + "</span>";
                if (key)     return '<span class="tok-key">' + match + "</span>";
                return match;
            }
        );
    }

    if (codeElement) {
        var source = codeElement.textContent.trimEnd();
        var caret = '<span class="caret"></span>';

        // screen readers read the full text, not every typed letter
        codeElement.setAttribute("role", "img");
        codeElement.setAttribute("aria-label", source);

        var render = function (count) {
            codeElement.innerHTML = highlight(source.slice(0, count)) + caret;
        };

        if (reduceMotion) {
            render(source.length);
        } else {
            var typed = 0;
            render(0);

            var typeNext = function () {
                typed++;
                render(typed);

                if (typed < source.length) {
                    var lastChar = source.charAt(typed - 1);
                    setTimeout(typeNext, lastChar === "\n" ? 110 : 18);
                }
            };

            startTyping = function () {
                setTimeout(typeNext, 700);
            };
        }
    }

    // ===== HERO: FLOATING GOLD SPARKS =====
    (function initSparks() {
        var canvas = document.getElementById("sparks");
        if (!canvas || reduceMotion || !canvas.getContext) return;

        var ctx = canvas.getContext("2d");
        var hero = canvas.parentElement;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var width = 0;
        var height = 0;
        var sparks = [];
        var visible = true;
        var rafId = 0;

        // one soft gold dot, drawn once and reused for every spark
        var sprite = document.createElement("canvas");
        sprite.width = 64;
        sprite.height = 64;
        var spriteCtx = sprite.getContext("2d");
        var gradient = spriteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, "rgba(255, 236, 170, 1)");
        gradient.addColorStop(0.25, "rgba(245, 215, 122, 0.6)");
        gradient.addColorStop(1, "rgba(212, 175, 55, 0)");
        spriteCtx.fillStyle = gradient;
        spriteCtx.fillRect(0, 0, 64, 64);

        function makeSpark(anywhere) {
            return {
                x: Math.random() * width,
                y: anywhere ? Math.random() * height : height + 10,
                size: 6 + Math.random() * 16,
                speedY: 0.15 + Math.random() * 0.4,
                speedX: (Math.random() - 0.5) * 0.15,
                phase: Math.random() * Math.PI * 2,
                twinkle: 0.01 + Math.random() * 0.02
            };
        }

        function resize() {
            width = hero.clientWidth;
            height = hero.clientHeight;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var wanted = Math.round(Math.min(60, Math.max(18, width / 24)));
            while (sparks.length < wanted) sparks.push(makeSpark(true));
            sparks.length = wanted;
        }

        function frame() {
            rafId = 0;
            if (!visible) return;

            ctx.clearRect(0, 0, width, height);

            for (var i = 0; i < sparks.length; i++) {
                var s = sparks[i];
                s.y -= s.speedY;
                s.x += s.speedX + Math.sin(s.phase) * 0.1;
                s.phase += s.twinkle;

                if (s.y < -20) {
                    sparks[i] = makeSpark(false);
                    continue;
                }

                var twinkle = 0.35 + 0.65 * Math.abs(Math.sin(s.phase * 2));
                var fade = Math.min(1, Math.max(0, s.y / (height * 0.2)));
                ctx.globalAlpha = twinkle * fade * 0.8;
                ctx.drawImage(sprite, s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
            }

            ctx.globalAlpha = 1;
            start();
        }

        function start() {
            if (!rafId) rafId = window.requestAnimationFrame(frame);
        }

        resize();
        window.addEventListener("resize", resize);

        // stop drawing while the hero is off-screen
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
                if (visible) start();
            }).observe(hero);
        }

        start();
    })();

    // ===== MOUSE EFFECTS (only on devices with a mouse) =====
    if (hasHover && !reduceMotion) {

        // gold light that follows the cursor
        var glow = document.querySelector(".cursor-glow");

        if (glow) {
            var targetX = window.innerWidth / 2;
            var targetY = window.innerHeight / 3;
            var currentX = targetX;
            var currentY = targetY;

            window.addEventListener("mousemove", function (event) {
                targetX = event.clientX;
                targetY = event.clientY;
                glow.classList.add("on");
            }, { passive: true });

            (function followCursor() {
                currentX += (targetX - currentX) * 0.12;
                currentY += (targetY - currentY) * 0.12;
                glow.style.transform = "translate3d(" + (currentX - 300) + "px," + (currentY - 300) + "px,0)";
                window.requestAnimationFrame(followCursor);
            })();
        }

        // spotlight inside cards and rows
        document.querySelectorAll("[data-spot]").forEach(function (element) {
            element.addEventListener("mousemove", function (event) {
                var rect = element.getBoundingClientRect();
                element.style.setProperty("--mx", (event.clientX - rect.left) + "px");
                element.style.setProperty("--my", (event.clientY - rect.top) + "px");
            });
        });

        // 3D tilt on the project previews
        document.querySelectorAll(".browser").forEach(function (browser) {
            browser.addEventListener("mousemove", function (event) {
                var rect = browser.getBoundingClientRect();
                var x = (event.clientX - rect.left) / rect.width;
                var y = (event.clientY - rect.top) / rect.height;
                browser.style.transform =
                    "rotateY(" + ((x - 0.5) * 8).toFixed(2) + "deg) " +
                    "rotateX(" + ((0.5 - y) * 8).toFixed(2) + "deg)";
            });

            browser.addEventListener("mouseleave", function () {
                browser.style.transform = "";
            });
        });
    }

    // ===== INTRO SCREEN =====
    var root = document.documentElement;
    var intro = document.getElementById("intro");

    if (intro && root.classList.contains("intro-active")) {
        var countText = intro.querySelector(".intro-count");
        var introDuration = 2400;
        var introStart = null;
        var introFrame = 0;
        var introLeaving = false;

        // the screen splits open, then the hero starts
        var leaveIntro = function () {
            if (introLeaving) return;
            introLeaving = true;
            window.cancelAnimationFrame(introFrame);
            intro.classList.add("leaving");

            setTimeout(function () {
                root.classList.remove("intro-hold");
                startTyping();
            }, 450);

            setTimeout(function () {
                root.classList.remove("intro-active");
                try {
                    sessionStorage.setItem("introSeen", "1");
                } catch (error) {}
            }, 950);
        };

        // counts 0% to 100% while the gold bar fills
        var introStep = function (timestamp) {
            if (introStart === null) introStart = timestamp;

            var t = Math.min(1, (timestamp - introStart) / introDuration);
            var eased = 1 - Math.pow(1 - t, 3);

            countText.textContent = Math.round(eased * 100) + "%";
            intro.style.setProperty("--prog", eased.toFixed(3));

            if (t < 1) {
                introFrame = window.requestAnimationFrame(introStep);
            } else {
                setTimeout(leaveIntro, 300);
            }
        };

        introFrame = window.requestAnimationFrame(introStep);

        // click or any key skips the intro
        intro.addEventListener("click", leaveIntro);
        document.addEventListener("keydown", function () {
            if (root.classList.contains("intro-active")) leaveIntro();
        });
    } else {
        startTyping();
    }

    // ===== COPY EMAIL BUTTON =====
    var copyButton = document.getElementById("copy-email");
    var emailLink = document.querySelector(".email");

    if (copyButton && emailLink) {
        var originalLabel = copyButton.textContent;
        var emailText = emailLink.textContent.trim();

        copyButton.addEventListener("click", function () {
            var done = function (message) {
                copyButton.textContent = message;
                setTimeout(function () {
                    copyButton.textContent = originalLabel;
                }, 2000);
            };

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(emailText).then(
                    function () { done("Copied"); },
                    function () { done("Copy failed"); }
                );
            } else {
                // very old browsers: select the text so it can be copied by hand
                var range = document.createRange();
                range.selectNodeContents(emailLink);
                var selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                done("Press Ctrl+C");
            }
        });
    }

    // ===== LINKS THAT STILL HAVE NO REAL ADDRESS =====
    // a "#" link looks disabled instead of jumping to the top of the page
    document.querySelectorAll('a[href="#"]').forEach(function (link) {
        link.classList.add("is-pending");
        link.setAttribute("aria-disabled", "true");
        link.addEventListener("click", function (event) {
            event.preventDefault();
        });
    });

});
