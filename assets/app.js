(function () {
                        /* ---------- 日付の新しい順（上が最新・下が最古）に並べ替え ---------- */
        /* 単なる反転ではなく日付そのもので並べ替える。末尾に付け足された
           新しい項目でも、月グループの中まで正しく日付の降順になる。 */
        function dateKey(text) {
          var m = /(\d{4})年(?:(\d{1,2})月)?(?:(\d{1,2})日)?/.exec(text || "");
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
            for (var p = 0; p < posts.length; p++) {
              var post = posts[p];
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
              feed.appendChild(tile);
              post.parentNode.removeChild(post);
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

      })();
