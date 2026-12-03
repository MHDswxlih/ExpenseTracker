(function () {
  "use strict";

  var STORAGE_KEY = "expense-tracker-v1";
  var CATEGORIES = {
    expense: ["Food", "Transport", "Rent", "Bills", "Shopping", "Health", "Entertainment", "Other"],
    income: ["Salary", "Freelance", "Gift", "Other"]
  };
  var money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

  var $ = function (id) { return document.getElementById(id); };
  var form = $("tx-form"), amountEl = $("amount"), categoryEl = $("category"),
      dateEl = $("date"), noteEl = $("note"), errorEl = $("form-error"),
      monthEl = $("f-month"), typeFilterEl = $("f-type"), searchEl = $("f-search"),
      listEl = $("tx-list"), listEmptyEl = $("list-empty"),
      barsEl = $("breakdown"), barsEmptyEl = $("breakdown-empty"),
      toastEl = $("toast"), toastMsg = $("toast-msg"), toastUndo = $("toast-undo");

  var transactions = load();
  var lastDeleted = null, toastTimer = null;

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
    catch (e) { showToast("Could not save. Your browser may be blocking storage."); }
  }

  function today() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function currentType() { return form.elements.type.value; }

  function fillCategories() {
    categoryEl.textContent = "";
    CATEGORIES[currentType()].forEach(function (c) {
      var o = document.createElement("option");
      o.value = c; o.textContent = c;
      categoryEl.appendChild(o);
    });
  }

  function filtered() {
    var month = monthEl.value, type = typeFilterEl.value, q = searchEl.value.trim().toLowerCase();
    return transactions.filter(function (t) {
      if (month && t.date.slice(0, 7) !== month) return false;
      if (type !== "all" && t.type !== type) return false;
      if (q && (t.category + " " + (t.note || "")).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id;
    });
  }

  function formatDate(iso) {
    var p = iso.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  function periodLabel() {
    if (!monthEl.value) return "all time";
    var p = monthEl.value.split("-");
    return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }

  function render() {
    var rows = filtered();

    var inc = 0, exp = 0, byCat = {};
    rows.forEach(function (t) {
      if (t.type === "income") inc += t.amount;
      else { exp += t.amount; byCat[t.category] = (byCat[t.category] || 0) + t.amount; }
    });
    $("total-income").textContent = money.format(inc);
    $("total-expense").textContent = money.format(exp);
    $("balance").textContent = money.format(inc - exp);
    $("period-label").textContent = periodLabel();

    // breakdown
    barsEl.textContent = "";
    var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    barsEmptyEl.hidden = cats.length > 0;
    cats.forEach(function (c) {
      var pct = exp ? Math.round((byCat[c] / exp) * 100) : 0;
      var li = document.createElement("li");
      var row = document.createElement("div"); row.className = "row";
      var a = document.createElement("span"); a.textContent = c;
      var b = document.createElement("span"); b.textContent = money.format(byCat[c]) + " (" + pct + "%)";
      row.appendChild(a); row.appendChild(b);
      var track = document.createElement("div"); track.className = "track";
      var fill = document.createElement("div"); fill.className = "fill"; fill.style.width = pct + "%";
      track.appendChild(fill);
      li.appendChild(row); li.appendChild(track);
      barsEl.appendChild(li);
    });

    // list
    listEl.textContent = "";
    listEmptyEl.hidden = rows.length > 0;
    listEmptyEl.textContent = transactions.length
      ? "No transactions match these filters."
      : "No transactions yet. Add your first one above.";
    rows.forEach(function (t) {
      var li = document.createElement("li");
      li.className = "tx " + t.type;
      var main = document.createElement("div"); main.className = "main";
      var cat = document.createElement("div"); cat.className = "cat"; cat.textContent = t.category;
      var meta = document.createElement("div"); meta.className = "meta";
      meta.textContent = formatDate(t.date) + (t.note ? " – " + t.note : "");
      main.appendChild(cat); main.appendChild(meta);
      var amt = document.createElement("div"); amt.className = "amt";
      amt.textContent = (t.type === "income" ? "+" : "−") + money.format(t.amount);
      var del = document.createElement("button");
      del.className = "del"; del.type = "button"; del.textContent = "×";
      del.setAttribute("aria-label", "Delete " + t.category + " " + money.format(t.amount) + " on " + formatDate(t.date));
      del.addEventListener("click", function () { removeTx(t.id); });
      li.appendChild(main); li.appendChild(amt); li.appendChild(del);
      listEl.appendChild(li);
    });
  }

  function showError(msg, field) {
    errorEl.textContent = msg; errorEl.hidden = false;
    amountEl.classList.remove("invalid"); dateEl.classList.remove("invalid");
    if (field) { field.classList.add("invalid"); field.focus(); }
  }
  function clearError() {
    errorEl.hidden = true;
    amountEl.classList.remove("invalid"); dateEl.classList.remove("invalid");
  }

  function showToast(msg, undo) {
    clearTimeout(toastTimer);
    toastMsg.textContent = msg;
    toastUndo.hidden = !undo;
    toastEl.hidden = false;
    toastTimer = setTimeout(function () { toastEl.hidden = true; lastDeleted = null; }, 5000);
  }

  function removeTx(id) {
    var i = transactions.findIndex(function (t) { return t.id === id; });
    if (i === -1) return;
    lastDeleted = { tx: transactions[i], index: i };
    transactions.splice(i, 1);
    save(); render();
    showToast("Transaction deleted.", true);
  }

  toastUndo.addEventListener("click", function () {
    if (!lastDeleted) return;
    transactions.splice(lastDeleted.index, 0, lastDeleted.tx);
    lastDeleted = null;
    save(); render();
    showToast("Transaction restored.");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var amount = parseFloat(amountEl.value);
    if (!isFinite(amount) || amount <= 0) return showError("Enter an amount greater than 0.", amountEl);
    if (!dateEl.value) return showError("Choose a date.", dateEl);
    clearError();
    transactions.push({
      id: Date.now(),
      type: currentType(),
      amount: Math.round(amount * 100) / 100,
      category: categoryEl.value,
      date: dateEl.value,
      note: noteEl.value.trim()
    });
    save();
    if (monthEl.value && dateEl.value.slice(0, 7) !== monthEl.value) monthEl.value = dateEl.value.slice(0, 7);
    render();
    amountEl.value = ""; noteEl.value = "";
    amountEl.focus();
    showToast("Transaction added.");
  });

  Array.prototype.forEach.call(form.elements.type, function (r) {
    r.addEventListener("change", fillCategories);
  });
  [monthEl, typeFilterEl].forEach(function (el) { el.addEventListener("change", render); });
  searchEl.addEventListener("input", render);
  $("all-time-btn").addEventListener("click", function () { monthEl.value = ""; render(); });

  $("export-btn").addEventListener("click", function () {
    var rows = filtered();
    if (!rows.length) return showToast("Nothing to export for these filters.");
    var esc = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    var lines = ["Date,Type,Category,Amount,Note"].concat(rows.map(function (t) {
      return [t.date, t.type, esc(t.category), t.amount.toFixed(2), esc(t.note || "")].join(",");
    }));
    var blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "expenses.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  $("clear-btn").addEventListener("click", function () {
    if (!transactions.length) return showToast("There is no data to delete.");
    if (window.confirm("Delete all " + transactions.length + " transactions? This cannot be undone.")) {
      transactions = [];
      save(); render();
      showToast("All data deleted.");
    }
  });

  // init
  dateEl.value = today();
  monthEl.value = today().slice(0, 7);
  fillCategories();
  render();
})();
