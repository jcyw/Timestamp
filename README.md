# 时间戳转换工具 / Timestamp Converter

[中文](#中文) | [English](#english)

## 中文

一个零依赖的静态时间戳转换工具，支持当前时间戳查看、秒/毫秒切换、单个转换、批量转换、时区选择和结果复制。

### 功能

- 当前时间戳实时显示，支持秒和毫秒单位切换。
- 支持复制当前时间戳。
- 支持暂停/继续当前时间戳刷新。
- 支持时间戳转日期时间。
- 支持日期时间转时间戳。
- 支持单个转换和批量转换。
- 转换结果支持复制。
- 日期时间输入支持日历选择年月日。
- 小时、分钟、秒使用滚动列表选择。
- 无效输入会显示明确错误提示。

### 支持时区

默认时区为 `Asia/Shanghai`。

如果浏览器支持 `Intl.supportedValuesOf("timeZone")`，时区下拉框会自动使用浏览器提供的完整 IANA 时区列表；如果不支持，则回退到内置常用时区列表。

### 使用方式

直接在浏览器中打开 `index.html` 即可使用。

不需要安装依赖，也不需要启动后端服务。

### 项目结构

```text
.
├── index.html   # 页面结构
├── style.css    # 页面样式
├── app.js       # 转换逻辑和交互
├── README.md
└── LICENSE
```

### 验证

语法检查：

```bash
node --check app.js
```

浏览器手动验证重点：

- 当前时间戳是否实时刷新。
- 秒/毫秒切换是否正确。
- 暂停和继续是否正常。
- 时间戳转日期时间是否正确。
- 日期时间转时间戳是否正确。
- 日期选择器能否选择年月日。
- 小时、分钟、秒滚动列表是否能更新预览。
- 单个转换和批量转换结果是否可以复制。
- 移动端布局是否没有横向溢出。

## English

A zero-dependency static timestamp converter that supports current timestamp display, seconds/milliseconds switching, single conversion, batch conversion, time zone selection, and result copying.

### Features

- Displays the current timestamp in real time, with seconds and milliseconds units.
- Copies the current timestamp.
- Pauses and resumes current timestamp refresh.
- Converts timestamps to date-time strings.
- Converts date-time strings to timestamps.
- Supports single conversion and batch conversion.
- Copies conversion results.
- Provides a calendar picker for year, month, and day selection.
- Uses scroll lists for hour, minute, and second selection.
- Shows clear error messages for invalid input.

### Supported Time Zones

The default time zone is `Asia/Shanghai`.

If the browser supports `Intl.supportedValuesOf("timeZone")`, the time zone dropdown uses the full IANA time zone list provided by the browser. Otherwise, it falls back to a small built-in list of common time zones.

### Usage

Open `index.html` directly in a browser.

No dependencies, backend service, or build step are required.

### Project Structure

```text
.
├── index.html   # Page structure
├── style.css    # Page styles
├── app.js       # Conversion logic and interactions
├── README.md
└── LICENSE
```

### Verification

Syntax check:

```bash
node --check app.js
```

Manual browser checks:

- The current timestamp refreshes in real time.
- Seconds/milliseconds switching works correctly.
- Pause and resume work correctly.
- Timestamp-to-date conversion is correct.
- Date-to-timestamp conversion is correct.
- The date picker can select year, month, and day.
- The hour, minute, and second scroll lists update the preview.
- Single and batch conversion results can be copied.
- The mobile layout has no horizontal overflow.
