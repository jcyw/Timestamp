(function () {
  "use strict";

  const FALLBACK_TIME_ZONES = [
    "Asia/Shanghai",
    "UTC",
    "America/New_York",
    "Europe/London",
    "Asia/Tokyo",
  ];
  const TIME_ITEM_HEIGHT = 34;
  const timeScrollTimers = new Map();

  const state = {
    currentUnit: "seconds",
    isRunning: true,
    picker: {
      isOpen: false,
      year: 1970,
      month: 1,
      day: 1,
      hour: 0,
      minute: 0,
      second: 0,
    },
  };

  const elements = {
    currentTimestamp: document.getElementById("currentTimestamp"),
    currentUnitLabel: document.getElementById("currentUnitLabel"),
    toggleCurrentUnit: document.getElementById("toggleCurrentUnit"),
    copyCurrent: document.getElementById("copyCurrent"),
    pauseCurrent: document.getElementById("pauseCurrent"),
    currentMessage: document.getElementById("currentMessage"),
    singleTab: document.getElementById("singleTab"),
    batchTab: document.getElementById("batchTab"),
    singlePanel: document.getElementById("singlePanel"),
    batchPanel: document.getElementById("batchPanel"),
    timestampForm: document.getElementById("timestampForm"),
    timestampInput: document.getElementById("timestampInput"),
    timestampUnit: document.getElementById("timestampUnit"),
    timestampResult: document.getElementById("timestampResult"),
    copyTimestampResult: document.getElementById("copyTimestampResult"),
    timestampZone: document.getElementById("timestampZone"),
    timestampMessage: document.getElementById("timestampMessage"),
    dateForm: document.getElementById("dateForm"),
    datePickerWrapper: document.getElementById("datePickerWrapper"),
    dateInput: document.getElementById("dateInput"),
    openDatePicker: document.getElementById("openDatePicker"),
    dateTimePicker: document.getElementById("dateTimePicker"),
    pickerPrevMonth: document.getElementById("pickerPrevMonth"),
    pickerNextMonth: document.getElementById("pickerNextMonth"),
    pickerYear: document.getElementById("pickerYear"),
    pickerMonth: document.getElementById("pickerMonth"),
    pickerCalendar: document.getElementById("pickerCalendar"),
    pickerHourList: document.getElementById("pickerHourList"),
    pickerMinuteList: document.getElementById("pickerMinuteList"),
    pickerSecondList: document.getElementById("pickerSecondList"),
    pickerPreview: document.getElementById("pickerPreview"),
    pickerNow: document.getElementById("pickerNow"),
    pickerCancel: document.getElementById("pickerCancel"),
    pickerConfirm: document.getElementById("pickerConfirm"),
    dateZone: document.getElementById("dateZone"),
    dateUnit: document.getElementById("dateUnit"),
    dateResult: document.getElementById("dateResult"),
    copyDateResult: document.getElementById("copyDateResult"),
    dateMessage: document.getElementById("dateMessage"),
    batchForm: document.getElementById("batchForm"),
    batchDirection: document.getElementById("batchDirection"),
    batchUnit: document.getElementById("batchUnit"),
    batchZone: document.getElementById("batchZone"),
    batchInput: document.getElementById("batchInput"),
    batchOutput: document.getElementById("batchOutput"),
    copyBatchOutput: document.getElementById("copyBatchOutput"),
    batchMessage: document.getElementById("batchMessage"),
  };

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function getCurrentTimestamp(unit) {
    const now = Date.now();
    return unit === "seconds" ? Math.floor(now / 1000) : now;
  }

  function parseTimestamp(value, unit) {
    const trimmed = String(value).trim();

    if (!/^-?\d+$/.test(trimmed)) {
      throw new Error("请输入有效的整数时间戳");
    }

    const timestamp = Number(trimmed);

    if (!Number.isSafeInteger(timestamp)) {
      throw new Error("时间戳超出安全整数范围");
    }

    return unit === "seconds" ? timestamp * 1000 : timestamp;
  }

  function getTimeZoneParts(timestampMs, timeZone) {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const values = {};
    for (const part of formatter.formatToParts(new Date(timestampMs))) {
      if (part.type !== "literal") {
        values[part.type] = part.value;
      }
    }

    return {
      year: Number(values.year),
      month: Number(values.month),
      day: Number(values.day),
      hour: Number(values.hour === "24" ? "0" : values.hour),
      minute: Number(values.minute),
      second: Number(values.second),
    };
  }

  function formatDateTime(timestampMs, timeZone) {
    const parts = getTimeZoneParts(timestampMs, timeZone);
    return `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;
  }

  function formatDateTimeParts(parts) {
    return `${String(parts.year).padStart(4, "0")}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;
  }

  function parseDateTimeInput(value) {
    const trimmed = String(value).trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);

    if (!match) {
      throw new Error("请输入格式为 YYYY-MM-DD HH:mm:ss 的日期时间");
    }

    const parts = {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
      hour: Number(match[4]),
      minute: Number(match[5]),
      second: Number(match[6]),
    };

    const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const check = new Date(utcGuess);

    if (
      check.getUTCFullYear() !== parts.year ||
      check.getUTCMonth() + 1 !== parts.month ||
      check.getUTCDate() !== parts.day ||
      parts.hour > 23 ||
      parts.minute > 59 ||
      parts.second > 59
    ) {
      throw new Error("请输入真实存在的日期时间");
    }

    return parts;
  }

  function getDaysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  function clampPickerDay() {
    state.picker.day = Math.min(state.picker.day, getDaysInMonth(state.picker.year, state.picker.month));
  }

  function setPickerParts(parts) {
    state.picker.year = parts.year;
    state.picker.month = parts.month;
    state.picker.day = parts.day;
    state.picker.hour = parts.hour;
    state.picker.minute = parts.minute;
    state.picker.second = parts.second;
    clampPickerDay();
  }

  function getPickerParts() {
    return {
      year: state.picker.year,
      month: state.picker.month,
      day: state.picker.day,
      hour: state.picker.hour,
      minute: state.picker.minute,
      second: state.picker.second,
    };
  }

  function getInitialPickerParts() {
    try {
      return parseDateTimeInput(elements.dateInput.value);
    } catch (error) {
      return getTimeZoneParts(Date.now(), elements.dateZone.value);
    }
  }

  function syncPickerSelects() {
    const years = [];
    for (let year = 1900; year <= 2100; year += 1) {
      years.push(year);
    }

    if (!years.includes(state.picker.year)) {
      years.push(state.picker.year);
      years.sort((left, right) => left - right);
    }

    elements.pickerYear.innerHTML = "";
    for (const year of years) {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = `${year}年`;
      elements.pickerYear.appendChild(option);
    }
    elements.pickerYear.value = String(state.picker.year);

    elements.pickerMonth.innerHTML = "";
    for (let month = 1; month <= 12; month += 1) {
      const option = document.createElement("option");
      option.value = String(month);
      option.textContent = `${month}月`;
      elements.pickerMonth.appendChild(option);
    }
    elements.pickerMonth.value = String(state.picker.month);
  }

  function isSameDate(left, right) {
    return left.year === right.year && left.month === right.month && left.day === right.day;
  }

  function renderCalendar() {
    const firstDay = new Date(Date.UTC(state.picker.year, state.picker.month - 1, 1)).getUTCDay();
    const mondayOffset = (firstDay + 6) % 7;
    const gridStartDay = 1 - mondayOffset;
    const today = getTimeZoneParts(Date.now(), elements.dateZone.value);

    elements.pickerCalendar.innerHTML = "";

    for (let index = 0; index < 42; index += 1) {
      const date = new Date(Date.UTC(state.picker.year, state.picker.month - 1, gridStartDay + index));
      const dayParts = {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
      };
      const button = document.createElement("button");

      button.type = "button";
      button.className = "calendar-day";
      button.textContent = String(dayParts.day);
      button.dataset.year = String(dayParts.year);
      button.dataset.month = String(dayParts.month);
      button.dataset.day = String(dayParts.day);
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", `${dayParts.year}-${pad(dayParts.month)}-${pad(dayParts.day)}`);

      if (dayParts.month !== state.picker.month) {
        button.classList.add("is-outside");
      }

      if (isSameDate(dayParts, today)) {
        button.classList.add("is-today");
      }

      if (isSameDate(dayParts, state.picker)) {
        button.classList.add("is-selected");
        button.setAttribute("aria-selected", "true");
      }

      elements.pickerCalendar.appendChild(button);
    }
  }

  function getTimeListElement(unit) {
    if (unit === "hour") {
      return elements.pickerHourList;
    }

    if (unit === "minute") {
      return elements.pickerMinuteList;
    }

    return elements.pickerSecondList;
  }

  function getTimeUnitMax(unit) {
    return unit === "hour" ? 23 : 59;
  }

  function getPickerTimeValue(unit) {
    if (unit === "hour") {
      return state.picker.hour;
    }

    if (unit === "minute") {
      return state.picker.minute;
    }

    return state.picker.second;
  }

  function setPickerTimeValue(unit, value) {
    const bounded = Math.max(0, Math.min(getTimeUnitMax(unit), value));

    if (unit === "hour") {
      state.picker.hour = bounded;
    } else if (unit === "minute") {
      state.picker.minute = bounded;
    } else {
      state.picker.second = bounded;
    }
  }

  function createTimeScrollOptions() {
    const configs = [
      { unit: "hour", max: 23, element: elements.pickerHourList },
      { unit: "minute", max: 59, element: elements.pickerMinuteList },
      { unit: "second", max: 59, element: elements.pickerSecondList },
    ];

    for (const config of configs) {
      config.element.innerHTML = "";

      for (let value = 0; value <= config.max; value += 1) {
        const option = document.createElement("button");

        option.type = "button";
        option.className = "time-scroll-option";
        option.dataset.unit = config.unit;
        option.dataset.value = String(value);
        option.textContent = pad(value);
        option.setAttribute("role", "option");
        option.setAttribute("aria-label", pad(value));
        config.element.appendChild(option);
      }
    }
  }

  function syncTimeScrollList(unit, shouldScroll) {
    const list = getTimeListElement(unit);
    const value = getPickerTimeValue(unit);

    for (const option of list.querySelectorAll(".time-scroll-option")) {
      const isSelected = Number(option.dataset.value) === value;
      option.classList.toggle("is-selected", isSelected);
      option.setAttribute("aria-selected", String(isSelected));
    }

    if (shouldScroll) {
      window.clearTimeout(timeScrollTimers.get(unit));
      list.scrollTop = value * TIME_ITEM_HEIGHT;
    }
  }

  function syncPickerTimeScrolls(shouldScroll) {
    syncTimeScrollList("hour", shouldScroll);
    syncTimeScrollList("minute", shouldScroll);
    syncTimeScrollList("second", shouldScroll);
  }

  function renderPicker() {
    syncPickerSelects();
    renderCalendar();
    syncPickerTimeScrolls(true);
    elements.pickerPreview.value = formatDateTimeParts(getPickerParts());
  }

  function openPicker() {
    setPickerParts(getInitialPickerParts());
    state.picker.isOpen = true;
    elements.dateTimePicker.classList.remove("hidden");
    elements.dateInput.setAttribute("aria-expanded", "true");
    renderPicker();
  }

  function closePicker() {
    state.picker.isOpen = false;
    elements.dateTimePicker.classList.add("hidden");
    elements.dateInput.setAttribute("aria-expanded", "false");
  }

  function shiftPickerMonth(amount) {
    const next = new Date(Date.UTC(state.picker.year, state.picker.month - 1 + amount, 1));

    state.picker.year = next.getUTCFullYear();
    state.picker.month = next.getUTCMonth() + 1;
    clampPickerDay();
    renderPicker();
  }

  function updatePickerTimeFromScroll(unit) {
    const list = getTimeListElement(unit);
    const value = Math.max(0, Math.min(getTimeUnitMax(unit), Math.round(list.scrollTop / TIME_ITEM_HEIGHT)));

    setPickerTimeValue(unit, value);
    syncPickerTimeScrolls(false);
    elements.pickerPreview.value = formatDateTimeParts(getPickerParts());
  }

  function updatePickerTimeFromOption(option) {
    const unit = option.dataset.unit;
    const value = Number(option.dataset.value);

    setPickerTimeValue(unit, value);
    syncPickerTimeScrolls(true);
    elements.pickerPreview.value = formatDateTimeParts(getPickerParts());
  }

  function isPickerEvent(event) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];

    if (path.length > 0) {
      return path.includes(elements.datePickerWrapper) || path.includes(elements.dateTimePicker);
    }

    return elements.datePickerWrapper.contains(event.target) || elements.dateTimePicker.contains(event.target);
  }

  function partsToUtcMs(parts) {
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  }

  function getTimeZoneOffsetMs(timestampMs, timeZone) {
    const zoneParts = getTimeZoneParts(timestampMs, timeZone);
    return partsToUtcMs(zoneParts) - timestampMs;
  }

  function dateTimeToTimestampMs(value, timeZone) {
    const desiredParts = parseDateTimeInput(value);
    const utcGuess = partsToUtcMs(desiredParts);
    let timestampMs = utcGuess - getTimeZoneOffsetMs(utcGuess, timeZone);

    timestampMs = utcGuess - getTimeZoneOffsetMs(timestampMs, timeZone);

    const resolved = getTimeZoneParts(timestampMs, timeZone);
    const matches =
      resolved.year === desiredParts.year &&
      resolved.month === desiredParts.month &&
      resolved.day === desiredParts.day &&
      resolved.hour === desiredParts.hour &&
      resolved.minute === desiredParts.minute &&
      resolved.second === desiredParts.second;

    if (!matches) {
      throw new Error("该日期时间在所选时区不存在");
    }

    return timestampMs;
  }

  function timestampToDate(value, unit, timeZone) {
    return formatDateTime(parseTimestamp(value, unit), timeZone);
  }

  function dateToTimestamp(value, timeZone, unit) {
    const timestampMs = dateTimeToTimestampMs(value, timeZone);
    return unit === "seconds" ? String(Math.floor(timestampMs / 1000)) : String(timestampMs);
  }

  function getSupportedTimeZones() {
    if (typeof Intl.supportedValuesOf === "function") {
      const zones = Intl.supportedValuesOf("timeZone");

      if (Array.isArray(zones) && zones.length > 0) {
        return zones.includes("UTC") ? zones : ["UTC", ...zones];
      }
    }

    return FALLBACK_TIME_ZONES;
  }

  function populateTimeZones() {
    const selects = [elements.timestampZone, elements.dateZone, elements.batchZone];
    const timeZones = getSupportedTimeZones();

    for (const select of selects) {
      select.innerHTML = "";
      for (const zone of timeZones) {
        const option = document.createElement("option");
        option.value = zone;
        option.textContent = zone;
        select.appendChild(option);
      }
      select.value = "Asia/Shanghai";
    }
  }

  function setMessage(element, text, type) {
    element.textContent = text;
    element.classList.remove("is-success", "is-error");

    if (type) {
      element.classList.add(`is-${type}`);
    }
  }

  function updateCurrentTimestamp() {
    if (!state.isRunning) {
      return;
    }

    elements.currentTimestamp.value = getCurrentTimestamp(state.currentUnit);
    elements.currentUnitLabel.textContent = state.currentUnit === "seconds" ? "秒" : "毫秒";
  }

  function setRunning(isRunning) {
    state.isRunning = isRunning;
    elements.pauseCurrent.innerHTML = isRunning
      ? '<span aria-hidden="true">■</span> 停止'
      : '<span aria-hidden="true">▶</span> 继续';
    elements.pauseCurrent.classList.toggle("button-danger", isRunning);
    setMessage(elements.currentMessage, isRunning ? "已恢复实时刷新" : "已停止刷新", isRunning ? "success" : "");
    updateCurrentTimestamp();
  }

  function switchTab(target) {
    const isSingle = target === "single";

    elements.singleTab.classList.toggle("is-active", isSingle);
    elements.batchTab.classList.toggle("is-active", !isSingle);
    elements.singleTab.setAttribute("aria-selected", String(isSingle));
    elements.batchTab.setAttribute("aria-selected", String(!isSingle));
    elements.singlePanel.classList.toggle("hidden", !isSingle);
    elements.batchPanel.classList.toggle("hidden", isSingle);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    try {
      const succeeded = document.execCommand("copy");
      if (!succeeded) {
        throw new Error("复制失败");
      }
    } finally {
      document.body.removeChild(textarea);
    }
  }

  async function copyResultValue(inputElement, messageElement, label) {
    const value = String(inputElement.value).trim();

    if (!value) {
      setMessage(messageElement, "请先转换再复制", "error");
      return;
    }

    try {
      await copyText(value);
      setMessage(messageElement, `已复制${label}`, "success");
    } catch (error) {
      setMessage(messageElement, "复制失败，请手动选择复制", "error");
    }
  }

  function convertTimestampForm(event) {
    event.preventDefault();
    elements.timestampResult.value = "";

    try {
      elements.timestampResult.value = timestampToDate(
        elements.timestampInput.value,
        elements.timestampUnit.value,
        elements.timestampZone.value,
      );
      setMessage(elements.timestampMessage, "转换成功", "success");
    } catch (error) {
      setMessage(elements.timestampMessage, error.message, "error");
    }
  }

  function convertDateForm(event) {
    event.preventDefault();
    elements.dateResult.value = "";

    try {
      elements.dateResult.value = dateToTimestamp(
        elements.dateInput.value,
        elements.dateZone.value,
        elements.dateUnit.value,
      );
      setMessage(elements.dateMessage, "转换成功", "success");
    } catch (error) {
      setMessage(elements.dateMessage, error.message, "error");
    }
  }

  function convertBatchForm(event) {
    event.preventDefault();

    const lines = elements.batchInput.value.split(/\r?\n/);
    const direction = elements.batchDirection.value;
    const unit = elements.batchUnit.value;
    const timeZone = elements.batchZone.value;
    let successCount = 0;

    const results = lines.map((line, index) => {
      if (!line.trim()) {
        return "";
      }

      try {
        successCount += 1;
        return direction === "timestamp-to-date"
          ? timestampToDate(line, unit, timeZone)
          : dateToTimestamp(line, timeZone, unit);
      } catch (error) {
        successCount -= 1;
        return `第 ${index + 1} 行错误：${error.message}`;
      }
    });

    elements.batchOutput.value = results.join("\n");

    if (!elements.batchInput.value.trim()) {
      setMessage(elements.batchMessage, "请输入要转换的内容", "error");
    } else {
      setMessage(elements.batchMessage, `完成，成功转换 ${successCount} 行`, successCount > 0 ? "success" : "error");
    }
  }

  function bindEvents() {
    elements.toggleCurrentUnit.addEventListener("click", () => {
      state.currentUnit = state.currentUnit === "seconds" ? "milliseconds" : "seconds";
      updateCurrentTimestamp();
      setMessage(elements.currentMessage, "已切换单位", "success");
    });

    elements.copyCurrent.addEventListener("click", async () => {
      try {
        await copyText(String(elements.currentTimestamp.value));
        setMessage(elements.currentMessage, "已复制当前时间戳", "success");
      } catch (error) {
        setMessage(elements.currentMessage, "复制失败，请手动选择复制", "error");
      }
    });

    elements.copyTimestampResult.addEventListener("click", () => {
      copyResultValue(elements.timestampResult, elements.timestampMessage, "转换结果");
    });

    elements.copyDateResult.addEventListener("click", () => {
      copyResultValue(elements.dateResult, elements.dateMessage, "转换结果");
    });

    elements.copyBatchOutput.addEventListener("click", () => {
      copyResultValue(elements.batchOutput, elements.batchMessage, "批量结果");
    });

    elements.pauseCurrent.addEventListener("click", () => {
      setRunning(!state.isRunning);
    });

    elements.dateInput.addEventListener("click", (event) => {
      event.stopPropagation();
      openPicker();
    });

    elements.openDatePicker.addEventListener("click", (event) => {
      event.stopPropagation();
      openPicker();
    });

    elements.dateTimePicker.addEventListener("click", (event) => {
      event.stopPropagation();
    });

    elements.pickerPrevMonth.addEventListener("click", () => {
      shiftPickerMonth(-1);
    });

    elements.pickerNextMonth.addEventListener("click", () => {
      shiftPickerMonth(1);
    });

    elements.pickerYear.addEventListener("change", () => {
      state.picker.year = Number(elements.pickerYear.value);
      clampPickerDay();
      renderPicker();
    });

    elements.pickerMonth.addEventListener("change", () => {
      state.picker.month = Number(elements.pickerMonth.value);
      clampPickerDay();
      renderPicker();
    });

    elements.pickerCalendar.addEventListener("click", (event) => {
      const dayButton = event.target.closest(".calendar-day");

      if (!dayButton) {
        return;
      }

      state.picker.year = Number(dayButton.dataset.year);
      state.picker.month = Number(dayButton.dataset.month);
      state.picker.day = Number(dayButton.dataset.day);
      renderPicker();
    });

    for (const unit of ["hour", "minute", "second"]) {
      const list = getTimeListElement(unit);

      list.addEventListener("click", (event) => {
        const option = event.target.closest(".time-scroll-option");

        if (option) {
          updatePickerTimeFromOption(option);
        }
      });

      list.addEventListener("scroll", () => {
        window.clearTimeout(timeScrollTimers.get(unit));
        timeScrollTimers.set(unit, window.setTimeout(() => updatePickerTimeFromScroll(unit), 80));
      });
    }

    elements.pickerNow.addEventListener("click", () => {
      setPickerParts(getTimeZoneParts(Date.now(), elements.dateZone.value));
      elements.dateInput.value = formatDateTimeParts(getPickerParts());
      renderPicker();
    });

    elements.pickerCancel.addEventListener("click", () => {
      closePicker();
    });

    elements.pickerConfirm.addEventListener("click", () => {
      elements.dateInput.value = formatDateTimeParts(getPickerParts());
      setMessage(elements.dateMessage, "已选择日期时间", "success");
      closePicker();
    });

    document.addEventListener("click", (event) => {
      if (state.picker.isOpen && !isPickerEvent(event)) {
        closePicker();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && state.picker.isOpen) {
        closePicker();
      }
    });

    elements.singleTab.addEventListener("click", () => switchTab("single"));
    elements.batchTab.addEventListener("click", () => switchTab("batch"));
    elements.timestampForm.addEventListener("submit", convertTimestampForm);
    elements.dateForm.addEventListener("submit", convertDateForm);
    elements.batchForm.addEventListener("submit", convertBatchForm);
  }

  function setInitialValues() {
    const now = Date.now();

    elements.timestampInput.value = String(Math.floor(now / 1000));
    elements.dateInput.value = formatDateTime(now, "Asia/Shanghai");
    elements.batchInput.value = "";
    updateCurrentTimestamp();
  }

  populateTimeZones();
  createTimeScrollOptions();
  bindEvents();
  setInitialValues();
  window.setInterval(updateCurrentTimestamp, 250);

  window.timestampTool = {
    timestampToDate,
    dateToTimestamp,
    formatDateTime,
    dateTimeToTimestampMs,
    getSupportedTimeZones,
  };
})();
