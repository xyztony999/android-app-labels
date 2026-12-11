# android-app-labels

Android 应用**包名 ↔ 启动器显示名**的开放数据集，重点收录**本地化名字**（设备上实际显示的那一个）。

## 为什么不是又一个商店标题数据集

现有公开数据集（Play 商店爬取类）存的是**商店标题**。本项目存的是从设备 APK 里解析出的**启动器标签**：

- 本地化字符串——同一应用在 zh-CN / en-US 设备上显示不同的名字（`微信` / `WeChat`）；
- 厂商魔改后的名字——如小米上的 `Mi Doc Viewer (Powered by WPS)`、国行 `铁路12306`；
- 版本可追溯——条目带 versionCode，应用改名有据可查。

## 数据形态

一包一文件：`entries/<包名>.json`（PR 冲突少、diff 友好、可按需查询）。

```json
{
  "package": "com.MobileTicket",
  "names": { "zh-CN": "铁路12306" },
  "versions": [80212],
  "provenance": [{ "tool": "adbdeck", "deviceModel": "M2102J2SC", "locale": "zh-CN" }]
}
```

字段规范见 [`schema/app-label.schema.json`](schema/app-label.schema.json)；校验：`node tools/validate.js`（零依赖）。

## 隐私与贡献

> ⚠️ 已安装应用列表本身能暴露一个人。**本项目永不自动上传**。

贡献 = 用 [adbdeck](https://github.com/xyztony999/adbdeck)（或任何能解析 APK label 的工具）导出**脱敏文件**后提 PR：

```bash
node tools/export-adbdeck.mjs --locale zh-CN --device-model "M2102J2SC"
node tools/validate.js
```

导出内容**只有**：包名、显示名、版本码、设备型号、工具名。**不含**：序列号 / 账号 / 时间戳 / 安装时间 / 任何用户标识。提交前请自查一遍文件内容。

## 免责声明

收录的应用名称是各自所有者的商标。本项目为**无关联的参考索引**，仅收录事实性名称与版本对应关系。

## 许可

- **代码**（schema / 校验脚本 / 导出工具）：[Apache-2.0](LICENSE-CODE)
- **数据**（entries/）：[CC BY 4.0](LICENSE-DATA) —— 自由使用 / 商用 / 修改，署名即可（建议署名 `android-app-labels contributors`）。
