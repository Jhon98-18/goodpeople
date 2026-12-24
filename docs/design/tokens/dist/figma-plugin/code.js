/**
 * 周罗盘 · Figma Tokens 执行器（运行时）
 * ------------------------------------------------------------------
 * 由 build.mjs 注入 DATA 后输出到 dist/figma-plugin/code.js。
 * 在 Figma 里：Plugins → Development → Import plugin from manifest…
 * 选中 dist/figma-plugin/manifest.json，运行一次即可得到：
 *   · 5 个变量集合（Primitives / Semantic / Roles / Metrics / Motion）
 *   · 5 个角色洗底 Paint Style
 *   · 12 个 Text Style
 *   · 3 个 Effect Style
 *   · 一页「🎨 Token Reference」可视化自检板
 * 重复运行是安全的：同名变量/样式会复用，不重复创建。
 */

const DATA = {
  "meta": {
    "name": "周罗盘 Weekly Compass",
    "version": "0.3.0",
    "generated": "2026-12-24"
  },
  "primitives": [
    {
      "name": "cream/0",
      "hex": "#FFFFFF",
      "desc": "卡片/输入框/任务行底"
    },
    {
      "name": "cream/25",
      "hex": "#F6F4EE",
      "desc": "次级底、下沉区"
    },
    {
      "name": "cream/50",
      "hex": "#FCF9F4",
      "desc": "页面底色（米白）"
    },
    {
      "name": "cream/100",
      "hex": "#F6F4EE",
      "desc": "高阶容器 / 图标按钮底"
    },
    {
      "name": "cream/150",
      "hex": "#E4E0D6",
      "desc": "次要块、计数徽标、滑出删除面"
    },
    {
      "name": "cream/200",
      "hex": "#E4E0D6",
      "desc": "1px 分隔线、卡片描边"
    },
    {
      "name": "cream/250",
      "hex": "#D9DED2",
      "desc": "虚线框、空槽 +、把手"
    },
    {
      "name": "ink/400",
      "hex": "#D9DED2",
      "desc": "描边、禁用"
    },
    {
      "name": "ink/500",
      "hex": "#5F5A52",
      "desc": "次要说明、未选中 Tab"
    },
    {
      "name": "ink/550",
      "hex": "#5F5A52",
      "desc": "11–13px 元信息"
    },
    {
      "name": "ink/600",
      "hex": "#5C584F",
      "desc": "次级正文"
    },
    {
      "name": "ink/800",
      "hex": "#333333",
      "desc": "橄榄绿底上的文字"
    },
    {
      "name": "ink/900",
      "hex": "#2F2C28",
      "desc": "主文字 / 深底（Toast）"
    },
    {
      "name": "olive/50",
      "hex": "#DCE6D4",
      "desc": "鼠尾草浅底"
    },
    {
      "name": "olive/100",
      "hex": "#D3DFBA",
      "desc": "主色浅底、选中 chip、角色洗底"
    },
    {
      "name": "olive/200",
      "hex": "#CADCAB",
      "desc": "选中日"
    },
    {
      "name": "olive/500",
      "hex": "#A7C08F",
      "desc": "品牌橄榄绿：主按钮、完成勾选"
    },
    {
      "name": "olive/600",
      "hex": "#506747",
      "desc": "Tab 选中，对比度 ≥ 4.5:1"
    },
    {
      "name": "olive/700",
      "hex": "#506747",
      "desc": "橄榄绿文字、眉标、焦点环"
    },
    {
      "name": "moss/50",
      "hex": "#F6F4EE",
      "desc": "苔绿最浅"
    },
    {
      "name": "moss/100",
      "hex": "#C7D5BE",
      "desc": "正向底"
    },
    {
      "name": "moss/500",
      "hex": "#667E5C",
      "desc": "成长 / 完成的辅助色（少量）"
    },
    {
      "name": "moss/700",
      "hex": "#3E4B40",
      "desc": "苔绿文字"
    },
    {
      "name": "clay/100",
      "hex": "#F3E8E1",
      "desc": "危险底 / 现在指示 pill"
    },
    {
      "name": "clay/500",
      "hex": "#8F6A58",
      "desc": "删除、危险、现在指示线"
    },
    {
      "name": "clay/900",
      "hex": "#5A4034",
      "desc": "危险底上的文字"
    }
  ],
  "semantic": [
    {
      "name": "bg/app",
      "hex": "#FCF9F4",
      "alias": "color.cream.50",
      "desc": "页面底"
    },
    {
      "name": "bg/elevated",
      "hex": "#FFFFFF",
      "alias": "color.cream.0",
      "desc": "卡片 / Sheet 内元素"
    },
    {
      "name": "bg/sunken",
      "hex": "#F6F4EE",
      "alias": "color.cream.25",
      "desc": "TabBar / 下沉区"
    },
    {
      "name": "bg/subtle",
      "hex": "#E4E0D6",
      "alias": "color.cream.150",
      "desc": "次要容器"
    },
    {
      "name": "bg/high",
      "hex": "#F6F4EE",
      "alias": "color.cream.100",
      "desc": "图标按钮底 / 计数底"
    },
    {
      "name": "text/primary",
      "hex": "#2F2C28",
      "alias": "color.ink.900",
      "desc": "标题 / 正文（13.4:1）"
    },
    {
      "name": "text/secondary",
      "hex": "#5C584F",
      "alias": "color.ink.600",
      "desc": "目标 / 说明（5.3:1）"
    },
    {
      "name": "text/meta",
      "hex": "#5F5A52",
      "alias": "color.ink.550",
      "desc": "11–13px 元信息（4.6:1）"
    },
    {
      "name": "text/decorative",
      "hex": "#5F5A52",
      "alias": "color.ink.500",
      "desc": "仅装饰与未选中图标"
    },
    {
      "name": "text/inverse",
      "hex": "#FCF9F4",
      "alias": "color.cream.50",
      "desc": "深底上的文字"
    },
    {
      "name": "border/hairline",
      "hex": "#E4E0D6",
      "alias": "color.cream.200",
      "desc": "1px 描边 / 分隔"
    },
    {
      "name": "border/dashed",
      "hex": "#D9DED2",
      "alias": "color.cream.250",
      "desc": "虚线（收集箱、空槽）"
    },
    {
      "name": "border/strong",
      "hex": "#D9DED2",
      "alias": "color.ink.400",
      "desc": "输入框悬停 / 强描边"
    },
    {
      "name": "accent/primary",
      "hex": "#A7C08F",
      "alias": "color.olive.500",
      "desc": "品牌橄榄绿"
    },
    {
      "name": "accent/primary-ink",
      "hex": "#333333",
      "alias": "color.ink.800",
      "desc": "橄榄绿底上的文字"
    },
    {
      "name": "accent/primary-soft",
      "hex": "#D3DFBA",
      "alias": "color.olive.100",
      "desc": "橄榄绿浅底"
    },
    {
      "name": "accent/primary-soft-ink",
      "hex": "#506747",
      "alias": "color.olive.700",
      "desc": "橄榄绿浅底上的文字"
    },
    {
      "name": "accent/brand-text",
      "hex": "#506747",
      "alias": "color.olive.700",
      "desc": "橄榄绿文字链接 / 操作"
    },
    {
      "name": "accent/success",
      "hex": "#667E5C",
      "alias": "color.moss.500",
      "desc": "完成、成长"
    },
    {
      "name": "accent/success-soft",
      "hex": "#C7D5BE",
      "alias": "color.moss.100",
      "desc": "完成底"
    },
    {
      "name": "accent/success-text",
      "hex": "#3E4B40",
      "alias": "color.moss.700",
      "desc": "苔绿文字（6.5:1）"
    },
    {
      "name": "accent/danger",
      "hex": "#8F6A58",
      "alias": "color.clay.500",
      "desc": "删除 / 危险"
    },
    {
      "name": "accent/danger-soft",
      "hex": "#F3E8E1",
      "alias": "color.clay.100",
      "desc": "危险底"
    },
    {
      "name": "accent/danger-text",
      "hex": "#5A4034",
      "alias": "color.clay.900",
      "desc": "危险底上的文字"
    },
    {
      "name": "inverse/surface",
      "hex": "#2F2C28",
      "alias": "color.ink.900",
      "desc": "Toast / 反色面"
    },
    {
      "name": "inverse/on-surface",
      "hex": "#FCF9F4",
      "alias": "color.cream.50",
      "desc": "Toast 文字"
    },
    {
      "name": "overlay/scrim",
      "hex": "#2F2C2852",
      "alias": null,
      "desc": "Sheet 遮罩（32%）"
    },
    {
      "name": "overlay/drop-tint",
      "hex": "#A7C08F2E",
      "alias": null,
      "desc": "投放区底色（18%）"
    },
    {
      "name": "overlay/drop-tint-strong",
      "hex": "#A7C08F52",
      "alias": null,
      "desc": "投放区高亮底色（32%）"
    },
    {
      "name": "focus/ring",
      "hex": "#506747",
      "alias": "color.olive.700",
      "desc": "键盘焦点环"
    }
  ],
  "roles": [
    {
      "name": "0/fill",
      "hex": "#E8A87C",
      "desc": ""
    },
    {
      "name": "0/wash-start",
      "hex": "#F6E4D8",
      "desc": ""
    },
    {
      "name": "0/wash-end",
      "hex": "#F3D8C8",
      "desc": ""
    },
    {
      "name": "0/ink",
      "hex": "#8A5A38",
      "desc": "角色色上可读的文字（如需要）"
    },
    {
      "name": "1/fill",
      "hex": "#D4B56A",
      "desc": ""
    },
    {
      "name": "1/wash-start",
      "hex": "#F4EBD4",
      "desc": ""
    },
    {
      "name": "1/wash-end",
      "hex": "#EBDFC0",
      "desc": ""
    },
    {
      "name": "1/ink",
      "hex": "#7A6730",
      "desc": ""
    },
    {
      "name": "2/fill",
      "hex": "#7A9E8E",
      "desc": ""
    },
    {
      "name": "2/wash-start",
      "hex": "#DCE8E2",
      "desc": ""
    },
    {
      "name": "2/wash-end",
      "hex": "#D0DFD7",
      "desc": ""
    },
    {
      "name": "2/ink",
      "hex": "#3E6247",
      "desc": ""
    },
    {
      "name": "3/fill",
      "hex": "#6B8FA3",
      "desc": ""
    },
    {
      "name": "3/wash-start",
      "hex": "#D9E4EB",
      "desc": ""
    },
    {
      "name": "3/wash-end",
      "hex": "#CDDBE4",
      "desc": ""
    },
    {
      "name": "3/ink",
      "hex": "#3B5D68",
      "desc": ""
    },
    {
      "name": "4/fill",
      "hex": "#C5B4E3",
      "desc": ""
    },
    {
      "name": "4/wash-start",
      "hex": "#EBE4F5",
      "desc": ""
    },
    {
      "name": "4/wash-end",
      "hex": "#E0D6F0",
      "desc": ""
    },
    {
      "name": "4/ink",
      "hex": "#5B4C86",
      "desc": ""
    }
  ],
  "gradients": [
    {
      "index": 0,
      "name": "杏",
      "fill": "#E8A87C",
      "from": "#F6E4D8",
      "to": "#F3D8C8",
      "angle": 165
    },
    {
      "index": 1,
      "name": "沙",
      "fill": "#D4B56A",
      "from": "#F4EBD4",
      "to": "#EBDFC0",
      "angle": 165
    },
    {
      "index": 2,
      "name": "青",
      "fill": "#7A9E8E",
      "from": "#DCE8E2",
      "to": "#D0DFD7",
      "angle": 165
    },
    {
      "index": 3,
      "name": "蓝",
      "fill": "#6B8FA3",
      "from": "#D9E4EB",
      "to": "#CDDBE4",
      "angle": 165
    },
    {
      "index": 4,
      "name": "紫",
      "fill": "#C5B4E3",
      "from": "#EBE4F5",
      "to": "#E0D6F0",
      "angle": 165
    }
  ],
  "metrics": [
    {
      "name": "space/0",
      "value": 0,
      "desc": ""
    },
    {
      "name": "space/2",
      "value": 2,
      "desc": ""
    },
    {
      "name": "space/4",
      "value": 4,
      "desc": ""
    },
    {
      "name": "space/6",
      "value": 6,
      "desc": ""
    },
    {
      "name": "space/8",
      "value": 8,
      "desc": ""
    },
    {
      "name": "space/12",
      "value": 12,
      "desc": ""
    },
    {
      "name": "space/16",
      "value": 16,
      "desc": ""
    },
    {
      "name": "space/20",
      "value": 20,
      "desc": ""
    },
    {
      "name": "space/24",
      "value": 24,
      "desc": ""
    },
    {
      "name": "space/32",
      "value": 32,
      "desc": ""
    },
    {
      "name": "space/40",
      "value": 40,
      "desc": ""
    },
    {
      "name": "space/48",
      "value": 48,
      "desc": ""
    },
    {
      "name": "space/56",
      "value": 56,
      "desc": ""
    },
    {
      "name": "space/64",
      "value": 64,
      "desc": ""
    },
    {
      "name": "space/80",
      "value": 80,
      "desc": ""
    },
    {
      "name": "space/96",
      "value": 96,
      "desc": ""
    },
    {
      "name": "radius/xs",
      "value": 7,
      "desc": "复选框"
    },
    {
      "name": "radius/sm",
      "value": 12,
      "desc": "小标签块"
    },
    {
      "name": "radius/md",
      "value": 16,
      "desc": "任务行 / 输入框 / Toast"
    },
    {
      "name": "radius/lg",
      "value": 20,
      "desc": "坞 / 结周选项卡"
    },
    {
      "name": "radius/xl",
      "value": 24,
      "desc": "角色卡 / 卡片"
    },
    {
      "name": "radius/sheet",
      "value": 28,
      "desc": "底部 Sheet 顶角"
    },
    {
      "name": "radius/full",
      "value": 999,
      "desc": "胶囊 / 日期圆"
    },
    {
      "name": "size/layout/page-width",
      "value": 390,
      "desc": ""
    },
    {
      "name": "size/layout/page-margin",
      "value": 24,
      "desc": ""
    },
    {
      "name": "size/layout/content-width",
      "value": 342,
      "desc": ""
    },
    {
      "name": "size/layout/header-height",
      "value": 90,
      "desc": ""
    },
    {
      "name": "size/layout/weekstrip-height",
      "value": 66,
      "desc": ""
    },
    {
      "name": "size/layout/tabbar-height",
      "value": 64,
      "desc": ""
    },
    {
      "name": "size/layout/statusbar-height",
      "value": 44,
      "desc": ""
    },
    {
      "name": "size/layout/safearea-bottom",
      "value": 34,
      "desc": ""
    },
    {
      "name": "size/layout/dock-height",
      "value": 56,
      "desc": ""
    },
    {
      "name": "size/task/row-height",
      "value": 56,
      "desc": ""
    },
    {
      "name": "size/task/row-height-two-line",
      "value": 68,
      "desc": ""
    },
    {
      "name": "size/task/add-row-height",
      "value": 48,
      "desc": ""
    },
    {
      "name": "size/task/rail-width",
      "value": 3,
      "desc": ""
    },
    {
      "name": "size/control/checkbox",
      "value": 22,
      "desc": ""
    },
    {
      "name": "size/control/switch-width",
      "value": 44,
      "desc": ""
    },
    {
      "name": "size/control/switch-height",
      "value": 26,
      "desc": ""
    },
    {
      "name": "size/control/button-height",
      "value": 48,
      "desc": ""
    },
    {
      "name": "size/control/button-height-sm",
      "value": 36,
      "desc": ""
    },
    {
      "name": "size/control/input-height",
      "value": 48,
      "desc": ""
    },
    {
      "name": "size/control/textarea-height",
      "value": 96,
      "desc": ""
    },
    {
      "name": "size/control/segment-height",
      "value": 36,
      "desc": ""
    },
    {
      "name": "size/control/color-dot",
      "value": 32,
      "desc": ""
    },
    {
      "name": "size/control/touch-min",
      "value": 44,
      "desc": ""
    },
    {
      "name": "size/control/icon",
      "value": 24,
      "desc": ""
    },
    {
      "name": "size/control/icon-sm",
      "value": 16,
      "desc": ""
    },
    {
      "name": "size/data/progress-height",
      "value": 4,
      "desc": ""
    },
    {
      "name": "size/data/progress-height-lg",
      "value": 6,
      "desc": ""
    },
    {
      "name": "size/data/dot",
      "value": 8,
      "desc": ""
    },
    {
      "name": "size/data/badge",
      "value": 28,
      "desc": ""
    },
    {
      "name": "size/feedback/toast-height",
      "value": 48,
      "desc": ""
    },
    {
      "name": "size/feedback/chip-height",
      "value": 24,
      "desc": ""
    },
    {
      "name": "size/feedback/daypill-height",
      "value": 20,
      "desc": ""
    },
    {
      "name": "size/feedback/sheet-handle-width",
      "value": 36,
      "desc": ""
    },
    {
      "name": "size/feedback/sheet-handle-height",
      "value": 4,
      "desc": ""
    },
    {
      "name": "size/feedback/swipe-action-width",
      "value": 72,
      "desc": ""
    },
    {
      "name": "size/calendar/day-cell",
      "value": 34,
      "desc": ""
    },
    {
      "name": "border/hairline",
      "value": 1,
      "desc": ""
    },
    {
      "name": "border/dashed",
      "value": 1.5,
      "desc": ""
    },
    {
      "name": "border/focus",
      "value": 2,
      "desc": ""
    },
    {
      "name": "border/rail",
      "value": 3,
      "desc": ""
    },
    {
      "name": "opacity/disabled",
      "value": 0.38,
      "desc": ""
    },
    {
      "name": "opacity/done",
      "value": 0.55,
      "desc": ""
    },
    {
      "name": "opacity/scrim",
      "value": 0.32,
      "desc": ""
    },
    {
      "name": "opacity/drop",
      "value": 0.08,
      "desc": ""
    },
    {
      "name": "opacity/drop-strong",
      "value": 0.12,
      "desc": ""
    }
  ],
  "motion": [
    {
      "name": "duration/press",
      "value": 80,
      "desc": "ms · "
    },
    {
      "name": "duration/fast",
      "value": 120,
      "desc": "ms · "
    },
    {
      "name": "duration/base",
      "value": 200,
      "desc": "ms · "
    },
    {
      "name": "duration/check-pop",
      "value": 240,
      "desc": "ms · "
    },
    {
      "name": "duration/emphasized",
      "value": 280,
      "desc": "ms · "
    },
    {
      "name": "duration/sheet",
      "value": 320,
      "desc": "ms · "
    },
    {
      "name": "duration/settle",
      "value": 200,
      "desc": "ms · "
    },
    {
      "name": "duration/count-up",
      "value": 600,
      "desc": "ms · "
    },
    {
      "name": "duration/celebrate",
      "value": 700,
      "desc": "ms · "
    },
    {
      "name": "duration/long-press",
      "value": 480,
      "desc": "ms · "
    },
    {
      "name": "duration/undo-window",
      "value": 3500,
      "desc": "ms · "
    }
  ],
  "text": [
    {
      "name": "display-l",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 600,
      "fontSize": 30,
      "lineHeight": 36,
      "letterSpacing": 0,
      "desc": "页面标题"
    },
    {
      "name": "display-number",
      "fontFamily": "Inter",
      "fontWeight": 600,
      "fontSize": 56,
      "lineHeight": 56,
      "letterSpacing": 0,
      "desc": "结周大数字"
    },
    {
      "name": "title-l",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 600,
      "fontSize": 26,
      "lineHeight": 32,
      "letterSpacing": 0,
      "desc": "仪式/引导页标题"
    },
    {
      "name": "title-m",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 600,
      "fontSize": 20,
      "lineHeight": 26,
      "letterSpacing": 0,
      "desc": "卡片名、Sheet 标题"
    },
    {
      "name": "body-l",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 400,
      "fontSize": 16,
      "lineHeight": 24,
      "letterSpacing": 0,
      "desc": "任务标题、正文"
    },
    {
      "name": "body-m",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 400,
      "fontSize": 14,
      "lineHeight": 20,
      "letterSpacing": 0,
      "desc": "长期目标、说明"
    },
    {
      "name": "label-m",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 500,
      "fontSize": 13,
      "lineHeight": 18,
      "letterSpacing": 0,
      "desc": "区块标签、菜单项、日期"
    },
    {
      "name": "label-s",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 500,
      "fontSize": 12,
      "lineHeight": 16,
      "letterSpacing": 0.24,
      "desc": "小标签，不低于 12px"
    },
    {
      "name": "caption",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 400,
      "fontSize": 12,
      "lineHeight": 16,
      "letterSpacing": 0,
      "desc": "辅助说明、计数"
    },
    {
      "name": "num-m",
      "fontFamily": "Inter",
      "fontWeight": 600,
      "fontSize": 15,
      "lineHeight": 18,
      "letterSpacing": 0,
      "desc": "日期数字、计数、徽标"
    },
    {
      "name": "num-s",
      "fontFamily": "Inter",
      "fontWeight": 500,
      "fontSize": 13,
      "lineHeight": 18,
      "letterSpacing": 0,
      "desc": "时间列、进度数字"
    },
    {
      "name": "button",
      "fontFamily": "HarmonyOS Sans SC",
      "fontWeight": 500,
      "fontSize": 15,
      "lineHeight": 20,
      "letterSpacing": 0,
      "desc": "按钮文字"
    }
  ],
  "shadows": [
    {
      "name": "shadow/card",
      "color": "#2F2C280F",
      "offsetX": "0px",
      "offsetY": "4px",
      "blur": "16px",
      "spread": "0px"
    },
    {
      "name": "shadow/overlay",
      "color": "#2F2C281A",
      "offsetX": "0px",
      "offsetY": "8px",
      "blur": "24px",
      "spread": "0px"
    },
    {
      "name": "shadow/drag",
      "color": "#2F2C2824",
      "offsetX": "0px",
      "offsetY": "10px",
      "blur": "28px",
      "spread": "0px"
    }
  ],
  "fonts": {
    "sans": "HarmonyOS Sans SC",
    "num": "Inter"
  }
};

const REPORT = { colors: 0, numbers: 0, textStyles: 0, paintStyles: 0, effectStyles: 0, errors: [] };

/* ---------------------------------- 工具 ---------------------------------- */

function hexToFigma(hex) {
  const h = String(hex).replace('#', '').trim();
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const a = h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

function guard(label, fn) {
  try {
    return fn();
  } catch (err) {
    REPORT.errors.push(`${label}: ${err && err.message ? err.message : err}`);
    return null;
  }
}

async function guardAsync(label, fn) {
  try {
    return await fn();
  } catch (err) {
    REPORT.errors.push(`${label}: ${err && err.message ? err.message : err}`);
    return null;
  }
}

async function localVariables(type) {
  if (figma.variables.getLocalVariablesAsync) return await figma.variables.getLocalVariablesAsync(type);
  return figma.variables.getLocalVariables(type);
}

async function localCollections() {
  if (figma.variables.getLocalVariableCollectionsAsync) {
    return await figma.variables.getLocalVariableCollectionsAsync();
  }
  return figma.variables.getLocalVariableCollections();
}

async function localPaintStyles() {
  if (figma.getLocalPaintStylesAsync) return await figma.getLocalPaintStylesAsync();
  return figma.getLocalPaintStyles();
}

async function localTextStyles() {
  if (figma.getLocalTextStylesAsync) return await figma.getLocalTextStylesAsync();
  return figma.getLocalTextStyles();
}

async function localEffectStyles() {
  if (figma.getLocalEffectStylesAsync) return await figma.getLocalEffectStylesAsync();
  return figma.getLocalEffectStyles();
}

/* -------------------------------- 变量集合 -------------------------------- */

async function ensureCollection(name) {
  const collections = await localCollections();
  const found = collections.find((c) => c.name === name);
  if (found) {
    if (found.modes.length === 1) guard(`renameMode ${name}`, () => found.renameMode(found.modes[0].modeId, 'Light'));
    return found;
  }
  const created = figma.variables.createVariableCollection(name);
  guard(`renameMode ${name}`, () => created.renameMode(created.modes[0].modeId, 'Light'));
  return created;
}

async function ensureVariable(collection, name, type, description, scopes) {
  const all = await localVariables(type);
  let variable = all.find((v) => v.name === name && v.variableCollectionId === collection.id);
  if (!variable) variable = figma.variables.createVariable(name, collection, type);
  if (description) guard(`desc ${name}`, () => (variable.description = description));
  if (scopes && scopes.length) guard(`scopes ${name}`, () => (variable.scopes = scopes));
  return variable;
}

function setColor(variable, collection, value) {
  guard(`setColor ${variable.name}`, () => variable.setValueForMode(collection.modes[0].modeId, value));
}

function scopeFor(group) {
  if (group.startsWith('text/')) return ['TEXT_FILL'];
  if (group.startsWith('border/')) return ['STROKE_COLOR'];
  if (group.startsWith('bg/')) return ['FRAME_FILL', 'SHAPE_FILL'];
  if (group.startsWith('overlay/')) return ['FRAME_FILL', 'SHAPE_FILL'];
  if (group.startsWith('focus/')) return ['STROKE_COLOR'];
  return ['ALL_FILLS', 'STROKE_COLOR'];
}

/* ------------------------------- 颜色变量 ------------------------------- */

async function buildColors() {
  const primitiveCollection = await ensureCollection('Color / Primitives');
  const semanticCollection = await ensureCollection('Color / Semantic');
  const roleCollection = await ensureCollection('Color / Roles');

  const primitiveMap = new Map(); // "cream/50" -> variable

  for (const token of DATA.primitives) {
    const variable = await ensureVariable(primitiveCollection, token.name, 'COLOR', token.desc, ['ALL_FILLS', 'STROKE_COLOR']);
    if (!variable) continue;
    setColor(variable, primitiveCollection, hexToFigma(token.hex));
    primitiveMap.set(token.name, variable);
    REPORT.colors++;
  }

  for (const token of DATA.semantic) {
    const variable = await ensureVariable(
      semanticCollection,
      token.name,
      'COLOR',
      token.desc,
      scopeFor(token.name),
    );
    if (!variable) continue;
    const aliasName = token.alias ? token.alias.replace(/^color\./, '').replace(/\./g, '/') : null;
    const target = aliasName ? primitiveMap.get(aliasName) : null;
    if (target && figma.variables.createVariableAlias) {
      guard(`alias ${token.name}`, () =>
        variable.setValueForMode(semanticCollection.modes[0].modeId, figma.variables.createVariableAlias(target)),
      );
    } else {
      setColor(variable, semanticCollection, hexToFigma(token.hex));
    }
    REPORT.colors++;
  }

  for (const token of DATA.roles) {
    const variable = await ensureVariable(roleCollection, token.name, 'COLOR', token.desc, ['ALL_FILLS', 'STROKE_COLOR']);
    if (!variable) continue;
    setColor(variable, roleCollection, hexToFigma(token.hex));
    REPORT.colors++;
  }

  return primitiveMap;
}

/* ------------------------------- 度量变量 ------------------------------- */

async function buildMetrics() {
  const metricCollection = await ensureCollection('Metrics');
  const motionCollection = await ensureCollection('Motion');

  for (const token of DATA.metrics) {
    const group = token.name.split('/')[0];
    const scopes =
      group === 'space'
        ? ['GAP', 'WIDTH_HEIGHT']
        : group === 'radius'
          ? ['CORNER_RADIUS']
          : group === 'border'
            ? ['STROKE_FLOAT', 'WIDTH_HEIGHT']
            : group === 'opacity'
              ? ['OPACITY']
              : ['WIDTH_HEIGHT'];
    const variable = await ensureVariable(metricCollection, token.name, 'FLOAT', token.desc, scopes);
    if (!variable) continue;
    guard(`setFloat ${token.name}`, () => variable.setValueForMode(metricCollection.modes[0].modeId, token.value));
    REPORT.numbers++;
  }

  for (const token of DATA.motion) {
    const variable = await ensureVariable(motionCollection, token.name, 'FLOAT', token.desc, []);
    if (!variable) continue;
    guard(`setFloat ${token.name}`, () => variable.setValueForMode(motionCollection.modes[0].modeId, token.value));
    REPORT.numbers++;
  }
}

/* --------------------------------- 字体 --------------------------------- */

let FONT_INDEX = null;

async function fontIndex() {
  if (FONT_INDEX) return FONT_INDEX;
  const list = await figma.listAvailableFontsAsync();
  const map = new Map();
  for (const item of list) {
    const family = item.fontName.family;
    if (!map.has(family)) map.set(family, []);
    map.get(family).push(item.fontName.style);
  }
  FONT_INDEX = map;
  return map;
}

const normalise = (s) => String(s).toLowerCase().replace(/[\s_-]/g, '');

const WEIGHT_KEYWORDS = {
  400: ['regular', 'normal', 'book', 'roman'],
  500: ['medium', 'regular', 'normal'],
  600: ['semibold', 'demibold', 'medium', 'bold'],
  700: ['bold', 'semibold', 'demibold'],
};

async function pickFont(desiredFamily, weight) {
  const map = await fontIndex();
  const wanted = WEIGHT_KEYWORDS[weight] || WEIGHT_KEYWORDS[400];
  const familyOrder = [
    desiredFamily,
    'HarmonyOS Sans SC',
    'HarmonyOS Sans',
    'Noto Sans SC',
    'Source Han Sans SC',
    'Source Han Sans CN',
    'PingFang SC',
    'MiSans',
    'Microsoft YaHei',
    'Inter',
    'Roboto',
  ].filter(Boolean);

  for (const family of familyOrder) {
    if (!map.has(family)) continue;
    const styles = map.get(family);
    for (const keyword of wanted) {
      const match = styles.find((style) => normalise(style).startsWith(normalise(keyword)));
      if (match) return { family, style: match };
    }
    if (styles.length) return { family, style: styles[0] };
  }

  // 最后的兜底：取任意一个可用字体
  const anyFamily = map.keys().next().value;
  return { family: anyFamily, style: map.get(anyFamily)[0] };
}

/* ------------------------------- 文字样式 ------------------------------- */

async function buildTextStyles() {
  const existing = await localTextStyles();
  const byName = new Map(existing.map((style) => [style.name, style]));

  for (const token of DATA.text) {
    const name = `Type/${token.name}`;
    const font = await guardAsync(`font ${token.name}`, () => pickFont(token.fontFamily, token.fontWeight));
    if (!font) continue;
    const loaded = await guardAsync(`loadFont ${font.family} ${font.style}`, () => figma.loadFontAsync(font));
    if (loaded === null) continue;

    let style = byName.get(name);
    if (!style) style = figma.createTextStyle();

    if (token.name === 'display-number' || token.name.startsWith('num')) {
      // 数字样式在 Figma 里无法开启 tabular figures，保留字体属性并在描述里写明
      style.description = `${token.desc || ''}（Figma 不支持 tabular figures；时间列请放在等宽容器内右对齐）`;
    } else if (token.desc) {
      guard(`textDesc ${name}`, () => (style.description = token.desc));
    }

    style.name = name;
    style.fontName = font;
    style.fontSize = token.fontSize;
    style.lineHeight = { unit: 'PIXELS', value: token.lineHeight };
    style.letterSpacing = { unit: 'PIXELS', value: token.letterSpacing };
    REPORT.textStyles++;
  }
}

/* ------------------------------- 效果样式 ------------------------------- */

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

async function buildEffectStyles() {
  const existing = await localEffectStyles();
  const byName = new Map(existing.map((style) => [style.name, style]));

  for (const token of DATA.shadows) {
    const name = `Shadow/${titleCase(token.name)}`;
    let style = byName.get(name);
    if (!style) style = figma.createEffectStyle();
    style.name = name;
    style.effects = [
      {
        type: 'DROP_SHADOW',
        color: hexToFigma(token.color),
        offset: { x: parseInt(token.offsetX, 10) || 0, y: parseInt(token.offsetY, 10) || 0 },
        radius: parseInt(token.blur, 10) || 0,
        spread: parseInt(token.spread, 10) || 0,
        visible: true,
        blendMode: 'NORMAL',
      },
    ];
    REPORT.effectStyles++;
  }
}

/* ------------------------------- 渐变样式 ------------------------------- */

function gradientTransform(angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const span = Math.abs(dx) + Math.abs(dy) || 1;
  const ux = dx / span;
  const uy = dy / span;
  return [
    [ux, uy, 0.5 - 0.5 * (ux + uy)],
    [-uy, ux, 0.5],
  ];
}

async function buildPaintStyles() {
  const existing = await localPaintStyles();
  const byName = new Map(existing.map((style) => [style.name, style]));

  for (const role of DATA.gradients) {
    const name = `Role/Wash ${role.index} · ${role.name}`;
    let style = byName.get(name);
    if (!style) style = figma.createPaintStyle();
    style.name = name;
    style.description = `角色 ${role.index} 洗底 ${role.from} → ${role.to}（${role.angle}deg）`;
    style.paints = [
      {
        type: 'GRADIENT_LINEAR',
        gradientTransform: gradientTransform(role.angle),
        gradientStops: [
          { position: 0, color: hexToFigma(role.from) },
          { position: 1, color: hexToFigma(role.to) },
        ],
      },
    ];
    REPORT.paintStyles++;
  }
}

/* ----------------------------- 令牌参考页 ----------------------------- */

let BASE_FONT = { family: 'Inter', style: 'Regular' };

async function loadBaseFont() {
  const map = await fontIndex();
  const preferred = ['Inter', 'Roboto', 'HarmonyOS Sans SC', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei'];
  for (const family of preferred) {
    if (!map.has(family)) continue;
    const font = { family, style: map.get(family)[0] };
    const loaded = await guardAsync(`base font ${family}`, () => figma.loadFontAsync(font));
    if (loaded !== null) return font;
  }
  const family = map.keys().next().value;
  return { family, style: map.get(family)[0] };
}

function makeText(characters, opts = {}) {
  const node = figma.createText();
  const font = opts.font || BASE_FONT;
  try {
    node.fontName = font;
  } catch (err) {
    REPORT.errors.push(`text font: ${err.message}`);
  }
  node.characters = characters;
  node.fontSize = opts.size || 13;
  node.fills = [{ type: 'SOLID', color: hexToFigma(opts.color || '#2C2A26') }];
  if (opts.lineHeight) node.lineHeight = { unit: 'PIXELS', value: opts.lineHeight };
  if (opts.weight) node.fontWeight = opts.weight;
  if (opts.styleId) guard('textStyleId', () => (node.textStyleId = opts.styleId));
  return node;
}

function autoFrame(name, direction, settings = {}) {
  const frame = figma.createFrame();
  frame.name = name;
  frame.fills = settings.fill ? [{ type: 'SOLID', color: hexToFigma(settings.fill) }] : [];
  frame.layoutMode = direction;
  frame.itemSpacing = settings.gap === undefined ? 16 : settings.gap;
  frame.paddingTop = settings.pad || 0;
  frame.paddingBottom = settings.pad || 0;
  frame.paddingLeft = settings.pad || 0;
  frame.paddingRight = settings.pad || 0;
  if (settings.radius) frame.cornerRadius = settings.radius;
  if (settings.width) {
    // 先固定要固定的轴，resize 之后再让另一轴随内容增长（resize 会把两轴都改成 FIXED）
    if (direction === 'HORIZONTAL') {
      frame.primaryAxisSizingMode = 'FIXED';
      frame.counterAxisSizingMode = 'AUTO';
    } else {
      frame.primaryAxisSizingMode = 'FIXED';
      frame.counterAxisSizingMode = 'FIXED';
    }
    frame.resize(settings.width, Math.max(frame.height, 1));
    if (direction === 'HORIZONTAL') frame.counterAxisSizingMode = 'AUTO';
    else frame.primaryAxisSizingMode = 'AUTO';
  }
  if (settings.wrap) frame.layoutWrap = 'WRAP';
  return frame;
}

async function buildReferencePage(primitiveMap) {
  BASE_FONT = (await guardAsync('base font', () => loadBaseFont())) || BASE_FONT;
  const fonts = {};
  fonts.body = (await guardAsync('ref font body', () => pickFont(DATA.fonts.sans, 400))) || { family: 'Inter', style: 'Regular' };
  fonts.label = (await guardAsync('ref font label', () => pickFont(DATA.fonts.sans, 500))) || fonts.body;
  fonts.title = (await guardAsync('ref font title', () => pickFont(DATA.fonts.sans, 600))) || fonts.body;
  for (const font of [fonts.body, fonts.label, fonts.title]) {
    await guardAsync(`ref load ${font.family}`, () => figma.loadFontAsync(font));
  }

  const existingPages = figma.root.children.filter((p) => p.type === 'PAGE' && p.name.startsWith('🎨 Token Reference'));
  const page = figma.createPage();
  page.name = existingPages.length ? `🎨 Token Reference ${existingPages.length + 1}` : '🎨 Token Reference';
  figma.currentPage = page;

  const board = autoFrame('Weekly Compass · Tokens', 'VERTICAL', {
    width: 1440,
    gap: 56,
    pad: 64,
    fill: '#FCF9F4',
    primarySizing: 'AUTO',
  });
  page.appendChild(board);

  const header = autoFrame('Header', 'VERTICAL', { gap: 8 });
  header.appendChild(makeText('周罗盘 · Design Tokens', { font: fonts.title, size: 40, lineHeight: 48 }));
  header.appendChild(
    makeText(`v${DATA.meta.version} · ${DATA.meta.generated} · 由 tokens.source.json 生成`, {
      font: fonts.body,
      size: 13,
      color: '#767063',
    }),
  );
  board.appendChild(header);

  const section = (title, hint) => {
    const wrap = autoFrame(title, 'VERTICAL', { gap: 16, width: 1312 });
    wrap.appendChild(makeText(title, { font: fonts.title, size: 20, lineHeight: 26 }));
    if (hint) wrap.appendChild(makeText(hint, { font: fonts.body, size: 13, lineHeight: 18, color: '#767063' }));
    const grid = autoFrame('grid', 'HORIZONTAL', { gap: 16, wrap: true, width: 1312 });
    wrap.appendChild(grid);
    board.appendChild(wrap);
    return grid;
  };

  const swatchCard = (name, hex, variable) => {
    const card = autoFrame(name, 'VERTICAL', { gap: 6, pad: 12, width: 236, fill: '#FFFFFF', radius: 16 });
    const chip = figma.createRectangle();
    chip.resize(212, 64);
    chip.cornerRadius = 10;
    chip.strokes = [{ type: 'SOLID', color: hexToFigma('#E8E2D8') }];
    chip.strokeWeight = 1;
    let paint = { type: 'SOLID', color: hexToFigma(hex) };
    if (variable) {
      paint = guard('bind paint', () => figma.variables.setBoundVariableForPaint(paint, 'color', variable)) || paint;
    }
    chip.fills = [paint];
    card.appendChild(chip);
    card.appendChild(makeText(name, { font: fonts.label, size: 11, lineHeight: 15 }));
    card.appendChild(makeText(hex.toUpperCase(), { font: fonts.body, size: 11, lineHeight: 15, color: '#767063' }));
    return card;
  };

  // 1 角色洗底
  const roleGrid = section('角色洗底 Role Wash', '只用于卡片背景；正文永不用角色色');
  const paintStyles = await localPaintStyles();
  for (const role of DATA.gradients) {
    const card = autoFrame(`Role ${role.index}`, 'VERTICAL', { gap: 8, pad: 20, width: 416, radius: 24, fill: '#FFFFFF' });
    const surface = figma.createRectangle();
    surface.resize(376, 96);
    surface.cornerRadius = 20;
    const style = paintStyles.find((s) => s.name === `Role/Wash ${role.index} · ${role.name}`);
    if (style) surface.fillStyleId = style.id;
    else surface.fills = [{ type: 'SOLID', color: hexToFigma(role.from) }];
    card.appendChild(surface);
    card.appendChild(makeText(`${role.index} · ${role.name} · ${role.from} → ${role.to}`, { font: fonts.body, size: 11, color: '#767063' }));
    roleGrid.appendChild(card);
  }

  // 2 语义色
  const semanticGrid = section('语义色 Semantic', 'Figma 变量已建立别名：改原始色板即全局更新');
  const allVars = await localVariables('COLOR');
  for (const token of DATA.semantic) {
    const variable = allVars.find((v) => v.name === token.name);
    semanticGrid.appendChild(swatchCard(token.name, token.hex, variable));
  }

  // 3 原始色板
  const primitiveGrid = section('原始色板 Primitives');
  for (const token of DATA.primitives) {
    primitiveGrid.appendChild(swatchCard(token.name, token.hex, primitiveMap.get(token.name)));
  }

  // 4 字阶
  const typeGrid = section('字阶 Typography', '数字层在 Figma 中无法开启 tabular figures，时间列请放等宽容器右对齐');
  for (const token of DATA.text) {
    const row = autoFrame(token.name, 'HORIZONTAL', { gap: 24, pad: 16, width: 1312, fill: '#FFFFFF', radius: 16 });
    row.primaryAxisAlignItems = 'MIN';
    row.counterAxisAlignItems = 'CENTER';
    const label = autoFrame('label', 'VERTICAL', { gap: 2, width: 240, counterSizing: 'FIXED' });
    label.appendChild(makeText(`Type/${token.name}`, { font: fonts.label, size: 13 }));
    label.appendChild(
      makeText(`${token.fontSize} / ${token.lineHeight} · ${token.fontWeight}`, {
        font: fonts.body,
        size: 11,
        color: '#767063',
      }),
    );
    row.appendChild(label);
    const isNumeric = token.name === 'display-number' || token.name.startsWith('num');
    const sample = makeText(isNumeric ? '08:30 · 13:24 · 3/4 天' : '按角色浇灌这一周', {
      font: { family: token.fontFamily === 'Inter' ? 'Inter' : fonts.body.family, style: fonts.body.style },
      size: token.fontSize,
      lineHeight: token.lineHeight,
    });
    const style = (await localTextStyles()).find((s) => s.name === `Type/${token.name}`);
    if (style) guard('apply text style', () => (sample.textStyleId = style.id));
    row.appendChild(sample);
    typeGrid.appendChild(row);
  }

  // 5 圆角
  const radiusGrid = section('圆角 Radius');
  for (const token of DATA.metrics.filter((m) => m.name.startsWith('radius/'))) {
    const card = autoFrame(token.name, 'VERTICAL', { gap: 8, pad: 12, width: 200, fill: '#FFFFFF', radius: 16 });
    const box = figma.createRectangle();
    box.resize(176, 88);
    box.cornerRadius = token.value;
    box.fills = [{ type: 'SOLID', color: hexToFigma('#F0EBE3') }];
    card.appendChild(box);
    card.appendChild(makeText(`${token.name} · ${token.value}px`, { font: fonts.body, size: 11, color: '#767063' }));
    radiusGrid.appendChild(card);
  }

  // 6 阴影
  const shadowGrid = section('阴影 Elevation', '全 App 只有三级阴影');
  const effectStyles = await localEffectStyles();
  for (const token of DATA.shadows) {
    const style = effectStyles.find((s) => s.name === `Shadow/${titleCase(token.name)}`);
    const holder = autoFrame(`shadow-${token.name}`, 'VERTICAL', { gap: 8, pad: 24, width: 400, radius: 24, fill: '#FCF9F4' });
    const card = figma.createRectangle();
    card.resize(352, 120);
    card.cornerRadius = 24;
    card.fills = [{ type: 'SOLID', color: hexToFigma('#FFFFFF') }];
    if (style) card.effectStyleId = style.id;
    holder.appendChild(card);
    holder.appendChild(makeText(`Shadow/${titleCase(token.name)} · ${token.offsetY} ${token.blur} ${token.color}`, { font: fonts.body, size: 11, color: '#767063' }));
    shadowGrid.appendChild(holder);
  }

  board.resize(1440, board.height);
  figma.viewport.scrollAndZoomIntoView([board]);
  return page;
}

/* ---------------------------------- 主流程 ---------------------------------- */

(async () => {
  try {
    const primitiveMap = await buildColors();
    await buildMetrics();
    await buildTextStyles();
    await buildEffectStyles();
    await buildPaintStyles();
    await buildReferencePage(primitiveMap || new Map());

    const message = [
      `周罗盘 tokens 已就绪 v${DATA.meta.version}`,
      `颜色变量 ${REPORT.colors}`,
      `数值变量 ${REPORT.numbers}`,
      `文字样式 ${REPORT.textStyles}`,
      `阴影 ${REPORT.effectStyles}`,
      `渐变 ${REPORT.paintStyles}`,
      REPORT.errors.length ? `⚠ ${REPORT.errors.length} 条警告（见控制台）` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    if (REPORT.errors.length) console.warn('[weekly-compass tokens]', REPORT.errors);
    figma.notify(message, { timeout: 10000 });
    figma.closePlugin();
  } catch (err) {
    console.error(err);
    figma.notify(`tokens 执行失败：${err.message}`, { error: true, timeout: 15000 });
    figma.closePlugin();
  }
})();
