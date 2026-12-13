(function () {
                        /* ---------- 日付の新しい順（上が最新・下が最古）に並べ替え ---------- */
        /* 単なる反転ではなく日付そのもので並べ替える。末尾に付け足された
           新しい項目でも、月グループの中まで正しく日付の降順になる。 */
        function dateKey(text) {
          var m = /(\d{4})年(?:(\d{1,2})月)?(?:(\d{1,2}))?/.exec(text || "");
          if (!m) return 0;
          return (+m[1]) * 10000 + (+(m[2] || 0)) * 100 + (+(m[3] || 0));
        }
        function sortDescStable(items, keyFn) {
          var dec = [];
          for (var i = 0; i < items.length; i++) dec.push({ el: items[i], ix: i, k: keyFn(items[i]) });
          dec.sort(function (a, b) { return (b.k - a.k) || (a.ix - b.ix); });
          var out = [];
          for (var j = 0; j < dec.length; j++) out.push(dec[j].el);
          return out;
        }
        var timelines = document.querySelectorAll(".timeline");
        for (var t = 0; t < timelines.length; t++) {
          var lis = [];
          for (var li = 0; li < timelines[t].children.length; li++) lis.push(timelines[t].children[li]);
          var keyOfLi = function (el) {
            var d = el.querySelector(".t-date");
            return dateKey(d ? d.textContent : "");
          };
          var tMax = 0;
          for (var q = 0; q < lis.length; q++) { var qk = keyOfLi(lis[q]); if (qk > tMax) tMax = qk; }
          var sortedLis = sortDescStable(lis, keyOfLi);
          for (var r = 0; r < sortedLis.length; r++) {
            timelines[t].appendChild(sortedLis[r]);
            /* 「最新」は、そのタイムラインの実際の最新日付の項目にだけ付ける */
            if (tMax > 0 && keyOfLi(sortedLis[r]) === tMax) {
              var h3 = sortedLis[r].querySelector(".t-body h3");
              if (h3) {
                var has = false;
                var spans = h3.querySelectorAll(".latest-badge");
                for (var sp = 0; sp < spans.length; sp++) if (spans[sp].textContent === "最新") has = true;
                if (!has) {
                  var badge = document.createElement("span");
                  badge.className = "latest-badge";
                  badge.textContent = "最新";
                  h3.appendChild(badge);
                }
              }
            }
          }
        }

        /* ---------- 写真：Instagram風グリッド（新しい順） ---------- */
        /* グリッドには写真と小さい日付だけ。日付とキャプション（言葉）は
           タップしたときの拡大表示で出す。 */
        var galleries = []; /* ライトボックス用：フィードごとの写真リスト */
        /* ページ（メンバー）ごとに実際の最新日付を先に求め、「最新」は
           その日付の写真にだけ付ける（フィードごとの先頭には付けない）。 */
        var allViews = document.querySelectorAll(".view");
        for (var v = 0; v < allViews.length; v++) {
          var vMax = 0;
          var vDates = allViews[v].querySelectorAll(".photo-post .p-date");
          for (var vd = 0; vd < vDates.length; vd++) {
            var vk = dateKey(vDates[vd].textContent);
            if (vk > vMax) vMax = vk;
          }
          allViews[v]._maxDateKey = vMax;
        }
        var feeds = document.querySelectorAll(".photo-feed");
        for (var f = 0; f < feeds.length; f++) {
          (function (feed) {
            var view = feed.closest(".view");
            var maxKey = view && view._maxDateKey ? view._maxDateKey : 0;
            var posts = [];
            var kids = feed.querySelectorAll(":scope > .photo-post");
            for (var i = 0; i < kids.length; i++) posts.push(kids[i]);
            /* 月グループ内も日付の降順（上が最新・下が最古）に並べ替える */
            posts = sortDescStable(posts, function (el) {
              var dEl = el.querySelector(".p-date");
              return dateKey(dEl ? dEl.textContent : "");
            });
            var gallery = [];
            galleries.push(gallery);
            if (posts.length === 1) feed.classList.add("is-single");
            var groups = [];
            for (var gi = 0; gi < posts.length; gi++) {
              var gDateEl = posts[gi].querySelector(".p-date");
              var gDate = gDateEl ? gDateEl.textContent.replace(/\s+/g, " ").trim() : "";
              if (groups.length && groups[groups.length - 1].date === gDate) groups[groups.length - 1].posts.push(posts[gi]);
              else groups.push({ date: gDate, posts: [posts[gi]] });
            }
            function makeTile(post) {
              var img = post.querySelector("img");
              var dateEl = post.querySelector(".p-date");
              var dateText = dateEl ? dateEl.textContent.replace(/\s+/g, " ").trim() : "";
              var capEl = post.querySelector(".p-cap");
              var capText = capEl ? capEl.textContent.replace(/\s+/g, " ").trim() : "";
              var item = {
                /* グリッド表示は軽いサムネイル（imgのsrc）、拡大表示は
                   data-full の元の高画質写真を開く（画質は落とさない） */
                src: img ? (img.getAttribute("data-full") || img.getAttribute("src")) : "",
                alt: img ? img.getAttribute("alt") : "",
                date: dateText,
                cap: capText
              };
              gallery.push(item);
              var myIndex = gallery.length - 1;
              var tile = document.createElement("button");
              tile.type = "button";
              tile.className = "photo-tile";
              tile.setAttribute("aria-label", "写真を開く（日付と説明が見られます）：" + (item.alt || capText));
              if (capText.indexOf("ファン撮影") !== -1) tile.setAttribute("data-fan", "1");
              if (img) tile.appendChild(img);
              if (capText.indexOf("ファン撮影") !== -1) {
                var fanChip = document.createElement("span");
                fanChip.className = "pt-fan";
                fanChip.textContent = "ファン撮影";
                tile.appendChild(fanChip);
              }
              if (maxKey > 0 && dateKey(dateText) === maxKey) {
                var newChip = document.createElement("span");
                newChip.className = "pt-new";
                newChip.textContent = "最新";
                tile.appendChild(newChip);
              }
              if (dateText) {
                var dateSpan = document.createElement("span");
                dateSpan.className = "pt-date";
                dateSpan.textContent = dateText;
                tile.appendChild(dateSpan);
              }
              (function (gal, ix) {
                tile.addEventListener("click", function () { openLightbox(gal, ix); });
              })(gallery, myIndex);
              return tile;
            }
            for (var g = 0; g < groups.length; g++) {
              var grp = groups[g];
              if (grp.posts.length === 1) {
                feed.appendChild(makeTile(grp.posts[0]));
              } else {
                var wrap = document.createElement("div");
                wrap.className = "car-wrap";
                var head = document.createElement("div");
                head.className = "car-date";
                head.textContent = grp.date + " ・ " + grp.posts.length + "枚";
                wrap.appendChild(head);
                var track = document.createElement("div");
                track.className = "car-track";
                for (var k = 0; k < grp.posts.length; k++) {
                  var t = makeTile(grp.posts[k]);
                  t.classList.add("car-slide");
                  track.appendChild(t);
                }
                wrap.appendChild(track);
                var dots = document.createElement("div");
                dots.className = "car-dots";
                for (var d = 0; d < grp.posts.length; d++) {
                  var dot = document.createElement("span");
                  dot.className = "car-dot" + (d === 0 ? " on" : "");
                  dots.appendChild(dot);
                }
                wrap.appendChild(dots);
                (function (trackEl, dotsEl) {
                  trackEl.addEventListener("scroll", function () {
                    var slide = trackEl.querySelector(".car-slide");
                    if (!slide) return;
                    var w = slide.getBoundingClientRect().width + 6;
                    var ix = Math.round(trackEl.scrollLeft / w);
                    var ds = dotsEl.querySelectorAll(".car-dot");
                    for (var q = 0; q < ds.length; q++) ds[q].classList.toggle("on", q === ix);
                  }, { passive: true });
                })(track, dots);
                feed.appendChild(wrap);
              }
            }
            for (var rm = 0; rm < posts.length; rm++) {
              if (posts[rm].parentNode) posts[rm].parentNode.removeChild(posts[rm]);
            }
          })(feeds[f]);
        }

        /* ---------- Weverse風プロフィール統計（実数カウント） ---------- */
        var memberViews = document.querySelectorAll(".view .member-head");
        for (var mv = 0; mv < memberViews.length; mv++) {
          (function (head) {
            var view = head.closest(".view");
            if (!view) return;
            var cards = view.querySelectorAll(".photo-tile");
            var fanCount = 0;
            for (var c = 0; c < cards.length; c++) {
              if (cards[c].getAttribute("data-fan")) fanCount++;
            }
            var topics = view.querySelectorAll(".timeline li").length;
            var stats = document.createElement("div");
            stats.className = "profile-stats";
            stats.innerHTML = "<div><b>" + cards.length + "</b><span>写真</span></div><div><b>" + fanCount + "</b><span>ファン撮影</span></div><div><b>" + topics + "</b><span>話題の記録</span></div>";
            var col = head.querySelector(".member-title") ? head.querySelector(".member-title").parentNode : head;
            col.appendChild(stats);
          })(memberViews[mv]);
        }

        /* ---------- ヒーローとプロフィール写真も拡大対象に ---------- */
        var singles = document.querySelectorAll(".hero img, .member-head .m-photo img");
        for (var s = 0; s < singles.length; s++) {
          (function (img) {
            img.classList.add("zoomable");
            var cap = "";
            var fig = img.closest("figure");
            if (fig) {
              var fc = fig.querySelector("figcaption");
              if (fc) cap = fc.textContent.replace(/\s+/g, " ").trim();
            }
            var gal = [{ src: img.getAttribute("data-full") || img.getAttribute("src") || img.getAttribute("data-src"), alt: img.getAttribute("alt") || "", date: "", cap: cap }];
            img.addEventListener("click", function () { openLightbox(gal, 0); });
          })(singles[s]);
        }

        /* ---------- ライトボックス ---------- */
        var lb = document.getElementById("lightbox");
        var lbImg = document.getElementById("lbImg");
        var lbDate = document.getElementById("lbDate");
        var lbCap = document.getElementById("lbCap");
        var lbCount = document.getElementById("lbCount");
        var lbGallery = null;
        var lbIndex = 0;
        var lastFocus = null;
        function renderLb() {
          if (!lbGallery || !lbGallery.length) return;
          var it = lbGallery[lbIndex];
          lbImg.src = it.src;
          /* 前後の写真の高画質版を先読みして、めくりを速くする */
          if (lbGallery.length > 1) {
            var nb = [(lbIndex + 1) % lbGallery.length, (lbIndex - 1 + lbGallery.length) % lbGallery.length];
            for (var n = 0; n < nb.length; n++) { var pre = new Image(); pre.src = lbGallery[nb[n]].src; }
          }
          lbImg.alt = it.alt || "";
          lbDate.textContent = it.date || "";
          lbCap.textContent = it.cap || "";
          lbCount.textContent = lbGallery.length > 1 ? (lbIndex + 1) + " / " + lbGallery.length + "（同じメンバーの写真を前後で見られます）" : "";
          document.getElementById("lbPrev").style.visibility = lbGallery.length > 1 ? "visible" : "hidden";
          document.getElementById("lbNext").style.visibility = lbGallery.length > 1 ? "visible" : "hidden";
        }
        function openLightbox(gallery, index) {
          lbGallery = gallery;
          lbIndex = index;
          lastFocus = document.activeElement;
          renderLb();
          lb.hidden = false;
          document.body.style.overflow = "hidden";
          document.getElementById("lbClose").focus();
        }
        function closeLightbox() {
          if (lb.hidden) return;
          lb.hidden = true;
          document.body.style.overflow = "";
          lbImg.removeAttribute("src");
          if (lastFocus && lastFocus.focus) lastFocus.focus();
        }
        function stepLb(d) {
          if (!lbGallery || lbGallery.length < 2) return;
          lbIndex = (lbIndex + d + lbGallery.length) % lbGallery.length;
          renderLb();
        }
        document.getElementById("lbClose").addEventListener("click", closeLightbox);
        document.getElementById("lbPrev").addEventListener("click", function () { stepLb(-1); });
        document.getElementById("lbNext").addEventListener("click", function () { stepLb(1); });
        lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
        document.addEventListener("keydown", function (e) {
          if (lb.hidden) return;
          if (e.key === "Escape") closeLightbox();
          else if (e.key === "ArrowLeft") stepLb(-1);
          else if (e.key === "ArrowRight") stepLb(1);
        });
        var touchX = null;
        lb.addEventListener("touchstart", function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
        lb.addEventListener("touchend", function (e) {
          if (touchX === null) return;
          var dx = e.changedTouches[0].clientX - touchX;
          if (dx > 48) stepLb(-1);
          else if (dx < -48) stepLb(1);
          touchX = null;
        }, { passive: true });

        /* ---------- 写真の遅延読み込み：開いたページの、画面に近づいた写真だけ読み込む ---------- */
        /* メンバーごとのページに分け、ほかのページの写真は開くまで読み込まない。
           同じページ内でも、画面に近づいた写真から順に読み込む。 */
        var lazyImgs = document.querySelectorAll("img[data-src]");
        function activateLazyImg(img) {
          var s = img.getAttribute("data-src");
          if (s) { img.setAttribute("src", s); img.removeAttribute("data-src"); }
        }
        if ("IntersectionObserver" in window) {
          var lazyIo = new IntersectionObserver(function (entries) {
            for (var li2 = 0; li2 < entries.length; li2++) {
              if (entries[li2].isIntersecting) { activateLazyImg(entries[li2].target); lazyIo.unobserve(entries[li2].target); }
            }
          }, { rootMargin: "600px" });
          for (var lz = 0; lz < lazyImgs.length; lz++) lazyIo.observe(lazyImgs[lz]);
        } else {
          for (var lz2 = 0; lz2 < lazyImgs.length; lz2++) activateLazyImg(lazyImgs[lz2]);
        }

        /* ---------- Instagram埋め込み：画面に近づいたものだけ読み込む ---------- */
        var igFrames = document.querySelectorAll(".ig-frame[data-src]");
        function loadIgFrame(fr) {
          if (!fr.getAttribute("src")) fr.setAttribute("src", fr.getAttribute("data-src"));
        }
        if ("IntersectionObserver" in window) {
          var igIo = new IntersectionObserver(function (entries) {
            for (var ei = 0; ei < entries.length; ei++) {
              if (entries[ei].isIntersecting) { loadIgFrame(entries[ei].target); igIo.unobserve(entries[ei].target); }
            }
          }, { rootMargin: "800px" });
          for (var fi = 0; fi < igFrames.length; fi++) igIo.observe(igFrames[fi]);
        } else {
          for (var fj = 0; fj < igFrames.length; fj++) loadIgFrame(igFrames[fj]);
        }

        /* ---------- グループの歩み：最新10件＋もっと見る ---------- */
        var tl = document.getElementById("groupTimeline");
        var tlBtn = document.getElementById("groupTimelineMore");
        if (tl && tlBtn) {
          var tlHidden = tl.children.length - 10;
          function tlLabel() {
            tlBtn.textContent = tl.classList.contains("collapsed")
              ? "もっと見る（残り" + tlHidden + "件）"
              : "閉じる";
          }
          if (tlHidden > 0) {
            tlLabel();
            tlBtn.addEventListener("click", function () {
              tl.classList.toggle("collapsed");
              tlLabel();
            });
          } else {
            tl.classList.remove("collapsed");
            tlBtn.style.display = "none";
          }
        }

        /* ---------- メンバーページ写真：月ごとのApple風カルーセル（自動で回る） ---------- */
        function buildAppleCarousel(items, insertAfter, feedsToHide) {
          var box = document.createElement("div");
          box.className = "apple-car";
          var trackHtml = items.map(function (it, i) {
            return '<figure class="ac-slide" data-i="' + i + '">' +
              '<img alt="" loading="lazy" />' +
              '<figcaption><span class="ac-date">' + it.date + '</span>' +
              '<span class="ac-cap">' + it.cap + '</span></figcaption></figure>';
          }).join("");
          box.innerHTML =
            '<div class="ac-track">' + trackHtml + '</div>' +
            '<div class="ac-bar">' +
              '<span class="ac-dots"></span>' +
              '<span class="ac-count"></span>' +
              '<button type="button" class="ac-pause" aria-label="一時停止">❚❚</button>' +
              '<button type="button" class="ac-toggle">一覧</button>' +
            '</div>';
          insertAfter.parentNode.insertBefore(box, insertAfter.nextSibling);
          feedsToHide.forEach(function (f) { f.style.display = "none"; });

          var track = box.querySelector(".ac-track");
          var slides = Array.prototype.slice.call(box.querySelectorAll(".ac-slide"));
          var countEl = box.querySelector(".ac-count");
          var dotsEl = box.querySelector(".ac-dots");
          var pauseBtn = box.querySelector(".ac-pause");
          var idx = 0, timer = null, resumeTimer = null, gridMode = false, inView = false, paused = false;
          var DURATION = 2500;

          function loadAround(i) {
            for (var k = i - 2; k <= i + 3; k++) {
              var s = slides[(k + slides.length) % slides.length];
              var im = s.querySelector("img");
              if (im && !im.getAttribute("src")) im.setAttribute("src", items[Number(s.getAttribute("data-i"))].src);
            }
          }
          function renderDots() {
            var html = "";
            for (var d = -2; d <= 2; d++) {
              var n = idx + d;
              if (n < 0 || n >= items.length) { html += '<span class="ac-dot ac-dot-off"></span>'; continue; }
              html += d === 0
                ? '<span class="ac-dot ac-dot-on"><span class="ac-fill"></span></span>'
                : '<span class="ac-dot"></span>';
            }
            dotsEl.innerHTML = html;
            countEl.textContent = (idx + 1) + " / " + items.length;
            var fill = dotsEl.querySelector(".ac-fill");
            if (fill && !paused && inView && !gridMode) {
              fill.style.transition = "none";
              fill.style.width = "0%";
              requestAnimationFrame(function () {
                fill.style.transition = "width " + DURATION + "ms linear";
                fill.style.width = "100%";
              });
            } else if (fill) {
              fill.style.width = "100%";
            }
          }
          function goTo(i, smooth) {
            idx = (i + items.length) % items.length;
            var slide = slides[idx];
            var left = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2;
            track.scrollTo({ left: left, behavior: smooth === false ? "auto" : "smooth" });
            loadAround(idx);
            renderDots();
          }
          function play() {
            stop();
            timer = setInterval(function () {
              if (!document.hidden && !gridMode && inView && !paused) goTo(idx + 1, idx + 1 < items.length);
            }, DURATION);
            renderDots();
          }
          function stop() { if (timer) { clearInterval(timer); timer = null; } }
          function pauseThenResume() {
            stop();
            if (resumeTimer) clearTimeout(resumeTimer);
            resumeTimer = setTimeout(play, 8000);
          }

          var scrollTick = null;
          track.addEventListener("scroll", function () {
            if (scrollTick) return;
            scrollTick = setTimeout(function () {
              scrollTick = null;
              var center = track.scrollLeft + track.clientWidth / 2;
              var best = 0, bestDist = Infinity;
              slides.forEach(function (s, i) {
                var c = s.offsetLeft + s.clientWidth / 2;
                var dist = Math.abs(c - center);
                if (dist < bestDist) { bestDist = dist; best = i; }
              });
              if (best !== idx) { idx = best; loadAround(idx); renderDots(); }
            }, 80);
          }, { passive: true });
          track.addEventListener("touchstart", pauseThenResume, { passive: true });
          track.addEventListener("mousedown", pauseThenResume);

          pauseBtn.addEventListener("click", function () {
            paused = !paused;
            pauseBtn.textContent = paused ? "▶" : "❚❚";
            pauseBtn.setAttribute("aria-label", paused ? "再生" : "一時停止");
            if (paused) { stop(); renderDots(); } else play();
          });
          box.querySelector(".ac-toggle").addEventListener("click", function () {
            gridMode = !gridMode;
            feedsToHide.forEach(function (f) { f.style.display = gridMode ? "" : "none"; });
            track.style.display = gridMode ? "none" : "";
            dotsEl.style.display = gridMode ? "none" : "";
            countEl.style.display = gridMode ? "none" : "";
            pauseBtn.style.display = gridMode ? "none" : "";
            this.textContent = gridMode ? "カルーセル" : "一覧";
            if (gridMode) stop(); else { goTo(idx, false); play(); }
          });

          if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (entries) {
              var was = inView;
              inView = entries[0].isIntersecting;
              if (inView && !was) { goTo(idx, false); play(); }
            }, { threshold: 0.3 }).observe(box);
          } else {
            inView = true;
          }
          loadAround(0);
          goTo(0, false);
          play();
        }

        if (location.hash === "#profile") {
          var prof = document.getElementById("profile");
          if (prof) {
            var jumpProfile = function () { prof.scrollIntoView({ block: "start" }); };
            requestAnimationFrame(jumpProfile);
            setTimeout(jumpProfile, 350);
          }
        }

        document.querySelectorAll("section.block").forEach(function (sec) {
          var h2 = sec.querySelector("h2");
          if (!h2 || h2.textContent.trim() !== "写真") return;
          var months = Array.prototype.slice.call(sec.querySelectorAll(".fan-month"));
          months.forEach(function (monthHead) {
            var feed = monthHead.nextElementSibling;
            while (feed && !feed.classList.contains("photo-feed")) feed = feed.nextElementSibling;
            if (!feed) return;
            var tiles = Array.prototype.slice.call(feed.querySelectorAll(".photo-tile"));
            if (tiles.length < 2) return;
            var items = tiles.map(function (tile) {
              var im = tile.querySelector("img");
              var d = tile.querySelector(".pt-date");
              var label = (tile.getAttribute("aria-label") || "").replace(/^写真を開く（日付と説明が見られます）：/, "");
              return {
                src: im ? (im.getAttribute("data-full") || im.getAttribute("data-src") || im.getAttribute("src") || "") : "",
                date: d ? d.textContent : "",
                cap: label
              };
            });
            buildAppleCarousel(items, monthHead, [feed]);
          });
        });

      })();
