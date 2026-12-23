(function () {
  const rates = window.BUY_RATES;
  const config = window.HUGGY_CONFIG;
  if (!rates || !config) return;

  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });

  const state = {
    sellingType: "bulk",
    calcGame: "pokemon",
    counts: { pokemon: {}, mtg: {} },
    csvSummary: null,
    lastEstimateText: "",
  };

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.from((root || document).querySelectorAll(sel));
  }

  function formatRate(category) {
    if (category.unit === "perCard") {
      return money.format(category.amount) + " / card";
    }
    return money.format(category.amount) + " / 1,000";
  }

  function linePayout(category, count) {
    const n = Number(count) || 0;
    if (n <= 0) return 0;
    if (category.unit === "perCard") return n * category.amount;
    return (n / 1000) * category.amount;
  }

  function unsortedRate(gameId) {
    const game = rates.games[gameId];
    const unsorted = game.categories.find(function (c) {
      return c.id === "unsorted";
    });
    return unsorted ? unsorted.amount : 0;
  }

  function renderRateTables() {
    Object.keys(rates.games).forEach(function (gameId) {
      const game = rates.games[gameId];
      const mount = document.getElementById("rates-" + gameId);
      if (!mount) return;
      const rows = game.categories
        .map(function (category) {
          return (
            "<tr><td>" +
            category.label +
            "</td><td class='rate-amount'>" +
            formatRate(category) +
            "</td></tr>"
          );
        })
        .join("");
      mount.innerHTML =
        "<p class='muted'>" +
        game.conditionNote +
        "</p><table class='rate-table'><thead><tr><th>Category</th><th>Buy rate</th></tr></thead><tbody>" +
        rows +
        "</tbody></table>";
    });

    const badge = document.getElementById("rates-updated");
    if (badge) badge.textContent = "Rates updated: " + rates.updatedLabel;

    const tierBody = document.getElementById("collection-tier-body");
    if (tierBody) {
      tierBody.innerHTML = rates.collectionTiers
        .map(function (tier) {
          return "<tr><td>" + tier.label + "</td><td>" + tier.note + "</td></tr>";
        })
        .join("");
    }
  }

  function renderCalculator() {
    const mount = document.getElementById("calc-fields");
    if (!mount) return;
    const game = rates.games[state.calcGame];
    mount.innerHTML = game.categories
      .map(function (category) {
        const value = state.counts[state.calcGame][category.id] || "";
        const inputId = "count-" + state.calcGame + "-" + category.id;
        return (
          "<div class='calc-row'>" +
          "<div><label for='" +
          inputId +
          "'>" +
          category.label +
          "</label><div class='calc-meta'>" +
          formatRate(category) +
          "</div></div>" +
          "<div><input id='" +
          inputId +
          "' type='number' min='0' step='1' inputmode='numeric' data-game='" +
          state.calcGame +
          "' data-category='" +
          category.id +
          "' value='" +
          value +
          "' placeholder='0' />" +
          "<div class='line-total' data-line='" +
          state.calcGame +
          "-" +
          category.id +
          "'>$0.00</div></div></div>"
        );
      })
      .join("");

    $all("#calc-fields input").forEach(function (input) {
      input.addEventListener("input", onCountInput);
    });
    updateCalculatorTotals();
  }

  function onCountInput(event) {
    const input = event.target;
    const game = input.getAttribute("data-game");
    const category = input.getAttribute("data-category");
    const raw = input.value.trim();
    const n = raw === "" ? 0 : Math.max(0, Math.floor(Number(raw) || 0));
    state.counts[game][category] = n;
    updateCalculatorTotals();
  }

  function calculatorBreakdown() {
    const lines = [];
    let cards = 0;
    let payout = 0;
    Object.keys(rates.games).forEach(function (gameId) {
      const game = rates.games[gameId];
      game.categories.forEach(function (category) {
        const count = Number(state.counts[gameId][category.id]) || 0;
        if (!count) return;
        const subtotal = linePayout(category, count);
        cards += count;
        payout += subtotal;
        lines.push({
          game: game.name,
          label: category.label,
          count: count,
          rate: formatRate(category),
          subtotal: subtotal,
        });
      });
    });
    return { lines: lines, cards: cards, payout: payout };
  }

  function updateCalculatorTotals() {
    const breakdown = calculatorBreakdown();
    Object.keys(rates.games).forEach(function (gameId) {
      rates.games[gameId].categories.forEach(function (category) {
        const el = document.querySelector(
          "[data-line='" + gameId + "-" + category.id + "']"
        );
        if (!el) return;
        const count = Number(state.counts[gameId][category.id]) || 0;
        el.textContent = money.format(linePayout(category, count));
      });
    });
    const payoutEl = document.getElementById("calc-payout");
    const cardsEl = document.getElementById("calc-cards");
    if (payoutEl) payoutEl.textContent = money.format(breakdown.payout);
    if (cardsEl) {
      cardsEl.textContent =
        breakdown.cards.toLocaleString("en-US") +
        (breakdown.cards === 1 ? " card" : " cards");
    }
  }

  function estimateTextFromCalculator() {
    const breakdown = calculatorBreakdown();
    if (!breakdown.lines.length) return "";
    const lines = ["Bulk calculator estimate", ""];
    breakdown.lines.forEach(function (line) {
      lines.push(
        line.game +
          " · " +
          line.label +
          ": " +
          line.count.toLocaleString("en-US") +
          " cards @ " +
          line.rate +
          " = " +
          money.format(line.subtotal)
      );
    });
    lines.push("");
    lines.push("Total cards: " + breakdown.cards.toLocaleString("en-US"));
    lines.push("Estimated payout: " + money.format(breakdown.payout));
    return lines.join("\n");
  }

  function setSellingType(type) {
    state.sellingType = type;
    $all("[data-sell-type]").forEach(function (btn) {
      btn.setAttribute(
        "aria-pressed",
        btn.getAttribute("data-sell-type") === type ? "true" : "false"
      );
    });
    const formType = document.getElementById("selling-type");
    if (formType) {
      formType.value =
        type === "collection" ? "Collection / Singles ($3+)" : type === "both" ? "Both" : "Bulk";
    }

    const bulkBlocks = $all("[data-section='bulk']");
    const collectionBlocks = $all("[data-section='collections']");
    bulkBlocks.forEach(function (el) {
      el.classList.toggle("is-hidden", type === "collection");
    });
    collectionBlocks.forEach(function (el) {
      el.classList.toggle("is-hidden", type === "bulk");
    });
  }

  function bindSelector() {
    $all("[data-sell-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const type = btn.getAttribute("data-sell-type");
        setSellingType(type);
        const target =
          type === "collection"
            ? document.getElementById("collections")
            : document.getElementById("bulk");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const hash = (location.hash || "").replace("#", "");
    if (hash === "collections") setSellingType("collection");
    else if (hash === "both") setSellingType("both");
    else setSellingType("bulk");
  }

  function bindCalcTabs() {
    $all("[data-calc-game]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.calcGame = btn.getAttribute("data-calc-game");
        $all("[data-calc-game]").forEach(function (tab) {
          tab.setAttribute(
            "aria-selected",
            tab.getAttribute("data-calc-game") === state.calcGame ? "true" : "false"
          );
        });
        renderCalculator();
      });
    });
  }

  function fillNotes(text) {
    const notes = document.getElementById("offer-notes");
    if (!notes) return;
    const existing = notes.value.trim();
    notes.value = existing && existing !== state.lastEstimateText ? existing + "\n\n" + text : text;
    state.lastEstimateText = text;
  }

  function bindCalculatorActions() {
    const sendBtn = document.getElementById("send-estimate");
    const clearBtn = document.getElementById("clear-estimate");
    if (sendBtn) {
      sendBtn.addEventListener("click", function () {
        const text = estimateTextFromCalculator();
        if (!text) {
          sendBtn.textContent = "Enter card counts first";
          window.setTimeout(function () {
            sendBtn.textContent = "Send this estimate";
          }, 1800);
          return;
        }
        fillNotes(text);
        const offer = document.getElementById("offer");
        if (offer) offer.scrollIntoView({ behavior: "smooth", block: "start" });
        const notes = document.getElementById("offer-notes");
        if (notes) notes.focus();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.counts = { pokemon: {}, mtg: {} };
        renderCalculator();
      });
    }
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    const src = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < src.length; i += 1) {
      const ch = src[i];
      const next = src[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else if (ch !== "\r") {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter(function (r) {
      return r.some(function (c) {
        return String(c).trim() !== "";
      });
    });
  }

  function normalizeHeader(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function findColumn(headers, aliases) {
    const normalized = headers.map(normalizeHeader);
    for (let i = 0; i < aliases.length; i += 1) {
      const alias = aliases[i];
      const exact = normalized.indexOf(alias);
      if (exact !== -1) return exact;
    }
    for (let i = 0; i < aliases.length; i += 1) {
      const alias = aliases[i];
      const partial = normalized.findIndex(function (header) {
        return header.indexOf(alias) !== -1;
      });
      if (partial !== -1) return partial;
    }
    return -1;
  }

  function parseMoney(value) {
    if (value == null) return NaN;
    const cleaned = String(value).replace(/[^0-9.-]/g, "");
    if (!cleaned) return NaN;
    return Number(cleaned);
  }

  function parseQty(value) {
    const n = Number(String(value || "").replace(/[^0-9.-]/g, ""));
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.floor(n));
  }

  function detectGame(value) {
    const text = String(value || "").toLowerCase();
    if (text.indexOf("pokemon") !== -1 || text.indexOf("pokémon") !== -1) return "pokemon";
    if (text.indexOf("magic") !== -1 || text.indexOf("mtg") !== -1) return "mtg";
    return "";
  }

  function tierForPrice(price) {
    if (price < 3) return rates.collectionTiers[0];
    if (price <= 5) return rates.collectionTiers[1];
    if (price <= 50) return rates.collectionTiers[2];
    return rates.collectionTiers[3];
  }

  function estimateCsvRows(rows) {
    if (!rows.length) {
      throw new Error("That file looks empty.");
    }
    const headers = rows[0];
    const nameIdx = findColumn(headers, [
      "product name",
      "card name",
      "name",
      "simple name",
      "title",
    ]);
    const qtyIdx = findColumn(headers, [
      "total quantity",
      "quantity",
      "qty",
      "count",
    ]);
    const marketIdx = findColumn(headers, [
      "tcg market price",
      "market price",
      "market",
      "tcg marketplace price",
    ]);
    const gameIdx = findColumn(headers, ["product line", "category", "game"]);

    if (qtyIdx === -1) {
      throw new Error("Could not find a Quantity column. Export a TCGplayer or Collectr CSV and try again.");
    }
    if (marketIdx === -1) {
      throw new Error(
        "Could not find a Market Price column. Use a TCGplayer seller export or a Collectr CSV that includes market prices."
      );
    }

    const buckets = {
      bulk: { cards: 0, market: 0, pay: 0, games: { pokemon: 0, mtg: 0, other: 0 } },
      t60: { cards: 0, market: 0, pay: 0 },
      t70: { cards: 0, market: 0, pay: 0 },
      t75: { cards: 0, market: 0, pay: 0 },
    };
    let skipped = 0;
    let unpriced = 0;

    for (let i = 1; i < rows.length; i += 1) {
      const row = rows[i];
      const qty = parseQty(row[qtyIdx]);
      if (!qty) {
        skipped += 1;
        continue;
      }
      const price = parseMoney(row[marketIdx]);
      if (!Number.isFinite(price) || price < 0) {
        unpriced += qty;
        continue;
      }
      const game = gameIdx === -1 ? "" : detectGame(row[gameIdx]);
      const tier = tierForPrice(price);
      if (tier.id === "bulk") {
        buckets.bulk.cards += qty;
        buckets.bulk.market += price * qty;
        const gameKey = game || "other";
        buckets.bulk.games[gameKey] = (buckets.bulk.games[gameKey] || 0) + qty;
        const rateGame = game === "mtg" ? "mtg" : "pokemon";
        buckets.bulk.pay += (qty / 1000) * unsortedRate(rateGame);
      } else {
        buckets[tier.id].cards += qty;
        buckets[tier.id].market += price * qty;
        buckets[tier.id].pay += price * qty * tier.rate;
      }
    }

    const offer =
      buckets.bulk.pay + buckets.t60.pay + buckets.t70.pay + buckets.t75.pay;
    const cards =
      buckets.bulk.cards + buckets.t60.cards + buckets.t70.cards + buckets.t75.cards;
    const market =
      buckets.bulk.market +
      buckets.t60.market +
      buckets.t70.market +
      buckets.t75.market;

    return {
      nameIdx: nameIdx,
      buckets: buckets,
      cards: cards,
      market: market,
      offer: offer,
      skipped: skipped,
      unpriced: unpriced,
    };
  }

  function csvSummaryText(result, fileName) {
    const b = result.buckets;
    const lines = [
      "CSV collection estimate (" + fileName + ")",
      "Read on this device. Nothing was uploaded.",
      "",
      "Under $3 (bulk rates): " +
        b.bulk.cards +
        " cards · market " +
        money.format(b.bulk.market) +
        " · est. " +
        money.format(b.bulk.pay),
      "$3 – $5 (60%): " +
        b.t60.cards +
        " cards · market " +
        money.format(b.t60.market) +
        " · we pay " +
        money.format(b.t60.pay),
      "$5 – $50 (70%): " +
        b.t70.cards +
        " cards · market " +
        money.format(b.t70.market) +
        " · we pay " +
        money.format(b.t70.pay),
      "Over $50 (75%): " +
        b.t75.cards +
        " cards · market " +
        money.format(b.t75.market) +
        " · we pay " +
        money.format(b.t75.pay),
      "",
      "Total cards: " + result.cards,
      "Total market: " + money.format(result.market),
      "Estimated offer: " + money.format(result.offer),
    ];
    if (result.unpriced) {
      lines.push("Unpriced cards skipped: " + result.unpriced);
    }
    lines.push("");
    lines.push(
      "Under-$3 cards are estimated at unsorted bulk rates. Final offer is confirmed after we review condition."
    );
    return lines.join("\n");
  }

  function renderCsvResult(result, fileName) {
    const mount = document.getElementById("csv-result");
    if (!mount) return;
    const b = result.buckets;
    mount.innerHTML =
      "<table class='data-table'><thead><tr><th>Market value per card</th><th>Cards</th><th>Market value</th><th>We pay</th></tr></thead><tbody>" +
      "<tr><td>Under $3 · bulk rates</td><td>" +
      b.bulk.cards +
      "</td><td>" +
      money.format(b.bulk.market) +
      "</td><td>" +
      money.format(b.bulk.pay) +
      "</td></tr>" +
      "<tr><td>$3 – $5 · 60%</td><td>" +
      b.t60.cards +
      "</td><td>" +
      money.format(b.t60.market) +
      "</td><td>" +
      money.format(b.t60.pay) +
      "</td></tr>" +
      "<tr><td>$5 – $50 · 70%</td><td>" +
      b.t70.cards +
      "</td><td>" +
      money.format(b.t70.market) +
      "</td><td>" +
      money.format(b.t70.pay) +
      "</td></tr>" +
      "<tr><td>Over $50 · 75%</td><td>" +
      b.t75.cards +
      "</td><td>" +
      money.format(b.t75.market) +
      "</td><td>" +
      money.format(b.t75.pay) +
      "</td></tr>" +
      "</tbody></table>" +
      "<div class='payout-bar'><div class='payout-total'><span>Estimated offer</span><strong>" +
      money.format(result.offer) +
      "</strong></div><div>" +
      result.cards.toLocaleString("en-US") +
      " cards · market " +
      money.format(result.market) +
      "</div></div>" +
      "<div class='btn-row'><button type='button' class='btn btn-primary' id='attach-csv'>Attach this estimate to the offer form</button></div>";

    const attach = document.getElementById("attach-csv");
    if (attach) {
      attach.addEventListener("click", function () {
        fillNotes(csvSummaryText(result, fileName));
        const offer = document.getElementById("offer");
        if (offer) offer.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function bindCsv() {
    const input = document.getElementById("csv-file");
    const status = document.getElementById("csv-status");
    if (!input) return;
    input.addEventListener("change", function () {
      const file = input.files && input.files[0];
      if (!file) return;
      status.classList.remove("is-error");
      status.textContent = "Reading " + file.name + " on your device…";
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const rows = parseCsv(String(reader.result || ""));
          const result = estimateCsvRows(rows);
          state.csvSummary = result;
          renderCsvResult(result, file.name);
          status.textContent =
            "Priced " +
            result.cards.toLocaleString("en-US") +
            " cards from " +
            file.name +
            ". Nothing was uploaded.";
        } catch (err) {
          status.classList.add("is-error");
          status.textContent = err.message || "Could not read that CSV.";
          const mount = document.getElementById("csv-result");
          if (mount) mount.innerHTML = "";
        }
      };
      reader.onerror = function () {
        status.classList.add("is-error");
        status.textContent = "Could not read that file.";
      };
      reader.readAsText(file);
    });
  }

  function randomRef() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let tail = "";
    for (let i = 0; i < 4; i += 1) {
      tail += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return "HBG-" + y + m + d + "-" + tail;
  }

  function formSummary(data, ref) {
    return [
      "Huggybear TCG sell offer",
      "Reference: " + ref,
      "",
      "Name: " + data.name,
      "Email: " + data.email,
      "Phone / Discord / Instagram: " + (data.contact || "—"),
      "Selling type: " + data.sellingType,
      "Handoff: " + data.handoff,
      "Payment: " + data.payment,
      "",
      "Estimate / card list notes:",
      data.notes || "—",
    ].join("\n");
  }

  function bindForm() {
    const form = document.getElementById("offer-form");
    if (!form) return;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        contact: form.contact.value.trim(),
        sellingType: form.sellingType.value,
        handoff: form.handoff.value,
        payment: form.payment.value,
        notes: form.notes.value.trim(),
      };
      if (!data.name || !data.email) {
        form.reportValidity();
        return;
      }
      const ref = randomRef();
      const summary = formSummary(data, ref);
      const confirm = document.getElementById("offer-confirm");
      const refEl = document.getElementById("offer-ref");
      const copyBtn = document.getElementById("copy-summary");
      const mailBtn = document.getElementById("open-email");
      const status = document.getElementById("form-status");

      if (config.FORMSPREE_ENDPOINT) {
        try {
          status.textContent = "Sending your offer…";
          const response = await fetch(config.FORMSPREE_ENDPOINT, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: new FormData(form),
          });
          if (!response.ok) throw new Error("Formspree rejected the submission.");
          status.textContent = "Sent. Keep your reference number handy.";
        } catch (err) {
          status.textContent =
            "Automatic email did not go through. Copy the summary or open the pre-filled email instead.";
        }
      } else {
        status.textContent =
          "This site has no inbox connected yet. Copy the summary or open the pre-filled email to send it to us.";
      }

      refEl.textContent = ref;
      confirm.classList.add("is-visible");
      confirm.scrollIntoView({ behavior: "smooth", block: "start" });

      copyBtn.onclick = async function () {
        try {
          await navigator.clipboard.writeText(summary);
          copyBtn.textContent = "Copied";
        } catch (err) {
          const area = document.createElement("textarea");
          area.value = summary;
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          area.remove();
          copyBtn.textContent = "Copied";
        }
        window.setTimeout(function () {
          copyBtn.textContent = "Copy Submission Summary";
        }, 1800);
      };

      const subject = encodeURIComponent("Huggybear TCG offer " + ref);
      const body = encodeURIComponent(summary);
      mailBtn.setAttribute(
        "href",
        "mailto:" + config.email + "?subject=" + subject + "&body=" + body
      );
    });
  }

  window.HuggySell = {
    parseCsv: parseCsv,
    estimateCsvRows: estimateCsvRows,
    linePayout: linePayout,
    calculatorBreakdown: calculatorBreakdown,
    state: state,
    tierForPrice: tierForPrice,
  };

  renderRateTables();
  bindSelector();
  bindCalcTabs();
  renderCalculator();
  bindCalculatorActions();
  bindCsv();
  bindForm();
})();
