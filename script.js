/* Клиника «Любимая» — статус «открыто / закрыто».
   Время считается по Красноярску (UTC+7), независимо от часов посетителя. */

(function () {
  "use strict";

  var TIME_ZONE = "Asia/Krasnoyarsk";
  var OPEN = 8;
  var CLOSE = 20;
  var OPEN_MIN = OPEN * 60;
  var CLOSE_MIN = CLOSE * 60;

  var statusEl = document.getElementById("shopStatus");
  if (!statusEl) return;

  var formatter;
  try {
    formatter = new Intl.DateTimeFormat("ru-RU", {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
  } catch (e) {
    formatter = null;
  }

  function nowInKrasnoyarsk() {
    var parts = formatter ? formatter.formatToParts(new Date()) : null;
    if (parts) {
      var h = 0;
      var m = 0;
      parts.forEach(function (part) {
        if (part.type === "hour") h = parseInt(part.value, 10);
        if (part.type === "minute") m = parseInt(part.value, 10);
      });
      if (h === 24) h = 0;
      return { h: h, m: m };
    }
    var d = new Date();
    return { h: (d.getUTCHours() + 7) % 24, m: d.getUTCMinutes() };
  }

  function render() {
    var now = nowInKrasnoyarsk();
    var minutes = now.h * 60 + now.m;

    if (minutes >= OPEN_MIN && minutes < CLOSE_MIN) {
      statusEl.textContent = "Сейчас открыто — до 20:00";
    } else if (minutes < OPEN_MIN) {
      statusEl.textContent = "Сейчас закрыто — откроемся в 8:00";
    } else {
      statusEl.textContent = "Сейчас закрыто — откроемся завтра в 8:00";
    }
  }

  render();

  window.setInterval(render, 60000);
})();
