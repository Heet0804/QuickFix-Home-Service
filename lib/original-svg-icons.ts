import { createElement, Fragment, type ReactNode } from "react";

type IconNode = [string, Record<string, string>, IconNode[]];

const ORIGINAL_ICONS: Record<string, IconNode> =
{
  "🏠": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "home",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 10.5 12 3l9 7.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5 9.5V20h14V9.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M10 20v-6h4v6"
        },
        []
      ]
    ]
  ],
  "🏡": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "home",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 10.5 12 3l9 7.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5 9.5V20h14V9.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M10 20v-6h4v6"
        },
        []
      ]
    ]
  ],
  "📅": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "cal",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3",
          "y": "4.5",
          "width": "18",
          "height": "16",
          "rx": "2.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M3 9.5h18M8 3v3M16 3v3"
        },
        []
      ]
    ]
  ],
  "📋": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "req",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"
        },
        []
      ],
      [
        "path",
        {
          "d": "M9 9h6M9 13h6M9 17h3"
        },
        []
      ]
    ]
  ],
  "📄": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "req",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"
        },
        []
      ],
      [
        "path",
        {
          "d": "M9 9h6M9 13h6M9 17h3"
        },
        []
      ]
    ]
  ],
  "🎁": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "gift",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3.5",
          "y": "8.5",
          "width": "17",
          "height": "4",
          "rx": "1"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5 12.5V20h14v-7.5M12 8.5V20"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z"
        },
        []
      ]
    ]
  ],
  "🎉": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "gift",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3.5",
          "y": "8.5",
          "width": "17",
          "height": "4",
          "rx": "1"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5 12.5V20h14v-7.5M12 8.5V20"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z"
        },
        []
      ]
    ]
  ],
  "🎫": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "ticket",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 9a2 2 0 0 0 0 6v2.5A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5V15a2 2 0 0 1 0-6V6.5A1.5 1.5 0 0 0 19.5 5h-15A1.5 1.5 0 0 0 3 6.5Z"
        },
        []
      ],
      [
        "path",
        {
          "d": "M14 5v14",
          "strokeDasharray": "2 2.5"
        },
        []
      ]
    ]
  ],
  "👤": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "user",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "8",
          "r": "4"
        },
        []
      ],
      [
        "path",
        {
          "d": "M4.5 20a7.5 7.5 0 0 1 15 0"
        },
        []
      ]
    ]
  ],
  "👶": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "user",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "8",
          "r": "4"
        },
        []
      ],
      [
        "path",
        {
          "d": "M4.5 20a7.5 7.5 0 0 1 15 0"
        },
        []
      ]
    ]
  ],
  "👷": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "user",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "8",
          "r": "4"
        },
        []
      ],
      [
        "path",
        {
          "d": "M4.5 20a7.5 7.5 0 0 1 15 0"
        },
        []
      ]
    ]
  ],
  "💰": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "wallet",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"
        },
        []
      ],
      [
        "path",
        {
          "d": "M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "16",
          "cy": "13.5",
          "r": "1"
        },
        []
      ]
    ]
  ],
  "💸": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "wallet",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"
        },
        []
      ],
      [
        "path",
        {
          "d": "M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "16",
          "cy": "13.5",
          "r": "1"
        },
        []
      ]
    ]
  ],
  "❌": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-bad",
      "data-qf-icon": "x",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M6 6l12 12M18 6 6 18"
        },
        []
      ]
    ]
  ],
  "⚠": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-warn",
      "data-qf-icon": "alert",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3.5 2.5 20h19L12 3.5Z"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 10v4.5M12 17.5v.01"
        },
        []
      ]
    ]
  ],
  "💬": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "chat",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
        },
        []
      ]
    ]
  ],
  "🗣": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "chat",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
        },
        []
      ]
    ]
  ],
  "🔒": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "lock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4.5",
          "y": "10.5",
          "width": "15",
          "height": "10",
          "rx": "2.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 10.5V8a4 4 0 0 1 8 0v2.5M12 15v2"
        },
        []
      ]
    ]
  ],
  "🔐": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "lock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4.5",
          "y": "10.5",
          "width": "15",
          "height": "10",
          "rx": "2.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 10.5V8a4 4 0 0 1 8 0v2.5M12 15v2"
        },
        []
      ]
    ]
  ],
  "📍": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "pin",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "9.5",
          "r": "2.5"
        },
        []
      ]
    ]
  ],
  "📌": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "pin",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "9.5",
          "r": "2.5"
        },
        []
      ]
    ]
  ],
  "✅": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-good",
      "data-qf-icon": "check",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "8.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "m8.5 12.2 2.5 2.5 4.5-5"
        },
        []
      ]
    ]
  ],
  "🪙": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "coin",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "8.5"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "4.5"
        },
        []
      ]
    ]
  ],
  "⚡": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bolt",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"
        },
        []
      ]
    ]
  ],
  "🔧": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "wrench",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
        },
        []
      ]
    ]
  ],
  "🛠": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "wrench",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
        },
        []
      ]
    ]
  ],
  "🪚": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "wrench",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
        },
        []
      ]
    ]
  ],
  "🔨": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "hammer",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"
        },
        []
      ],
      [
        "path",
        {
          "d": "m18 15 4-4"
        },
        []
      ],
      [
        "path",
        {
          "d": "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"
        },
        []
      ]
    ]
  ],
  "🎨": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "roller",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4",
          "y": "4",
          "width": "14",
          "height": "5",
          "rx": "1.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M18 6.5h2v5H12v3"
        },
        []
      ],
      [
        "rect",
        {
          "x": "10.5",
          "y": "14.5",
          "width": "3",
          "height": "6",
          "rx": "1"
        },
        []
      ]
    ]
  ],
  "🧹": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "broom",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "m16 22-1-4"
        },
        []
      ],
      [
        "path",
        {
          "d": "M19 14a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1"
        },
        []
      ],
      [
        "path",
        {
          "d": "M19 14H5l-1.973 6.767A1 1 0 0 0 4 22h16a1 1 0 0 0 .973-1.233z"
        },
        []
      ],
      [
        "path",
        {
          "d": "m8 22 1-4"
        },
        []
      ]
    ]
  ],
  "🧱": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bricks",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3.5",
          "y": "5",
          "width": "17",
          "height": "14",
          "rx": "1.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M3.5 9.7h17M3.5 14.3h17M10 5v4.7M15 9.7v4.6M8 14.3V19"
        },
        []
      ]
    ]
  ],
  "🐜": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bug",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "ellipse",
        {
          "cx": "12",
          "cy": "14",
          "rx": "4",
          "ry": "5.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2"
        },
        []
      ]
    ]
  ],
  "🪲": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bug",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "ellipse",
        {
          "cx": "12",
          "cy": "14",
          "rx": "4",
          "ry": "5.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2"
        },
        []
      ]
    ]
  ],
  "🦟": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bug",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "ellipse",
        {
          "cx": "12",
          "cy": "14",
          "rx": "4",
          "ry": "5.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2"
        },
        []
      ]
    ]
  ],
  "🐀": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bug",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "ellipse",
        {
          "cx": "12",
          "cy": "14",
          "rx": "4",
          "ry": "5.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2"
        },
        []
      ]
    ]
  ],
  "🪱": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bug",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "ellipse",
        {
          "cx": "12",
          "cy": "14",
          "rx": "4",
          "ry": "5.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2"
        },
        []
      ]
    ]
  ],
  "🔌": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "plug",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M9 3.5v5M15 3.5v5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M6.5 8.5h11V12a5.5 5.5 0 0 1-11 0V8.5Z"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 17.5v3"
        },
        []
      ]
    ]
  ],
  "🔑": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "key",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "8",
          "cy": "15",
          "r": "4"
        },
        []
      ],
      [
        "path",
        {
          "d": "m11 12 9-9M16 7l3 3M14 9l2 2"
        },
        []
      ]
    ]
  ],
  "📦": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "box",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9L12 3Z"
        },
        []
      ],
      [
        "path",
        {
          "d": "M3.5 7.5 12 12l8.5-4.5M12 12v9"
        },
        []
      ]
    ]
  ],
  "💵": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "cash",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "2",
          "y": "5.5",
          "width": "20",
          "height": "13",
          "rx": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "3"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5 9h1m12 6h1"
        },
        []
      ]
    ]
  ],
  "💳": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "card",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "2",
          "y": "5",
          "width": "20",
          "height": "14",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M2 10h20M6 15h4"
        },
        []
      ]
    ]
  ],
  "📱": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "phonepay",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M8 2H2v6M16 2h6v6M2 16v6h6M22 16v6h-6"
        },
        []
      ],
      [
        "rect",
        {
          "x": "5.5",
          "y": "5.5",
          "width": "5",
          "height": "5",
          "rx": "0.5"
        },
        []
      ],
      [
        "rect",
        {
          "x": "13.5",
          "y": "5.5",
          "width": "5",
          "height": "5",
          "rx": "0.5"
        },
        []
      ],
      [
        "rect",
        {
          "x": "5.5",
          "y": "13.5",
          "width": "5",
          "height": "5",
          "rx": "0.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M13.5 13.5H16v2.5h2.5v2.5h-5M18.5 13.5v.5"
        },
        []
      ]
    ]
  ],
  "⏰": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "clock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 7v5l3 2"
        },
        []
      ]
    ]
  ],
  "⏱": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "clock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 7v5l3 2"
        },
        []
      ]
    ]
  ],
  "🕒": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "clock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 7v5l3 2"
        },
        []
      ]
    ]
  ],
  "🕙": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "clock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 7v5l3 2"
        },
        []
      ]
    ]
  ],
  "⏳": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "hourglass",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M6 3h12M6 21h12M7 3v3l5 6-5 6v3M17 3v3l-5 6 5 6v3"
        },
        []
      ]
    ]
  ],
  "⭐": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "star",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "fill": "currentColor",
          "d": "M12 2.8 14.8 9l6.7.7-5 4.6 1.5 6.6-6-3.4-6 3.4 1.5-6.6-5-4.6L9.2 9Z"
        },
        []
      ]
    ]
  ],
  "🌟": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "star",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "fill": "currentColor",
          "d": "M12 2.8 14.8 9l6.7.7-5 4.6 1.5 6.6-6-3.4-6 3.4 1.5-6.6-5-4.6L9.2 9Z"
        },
        []
      ]
    ]
  ],
  "✨": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "sparkle",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"
        },
        []
      ]
    ]
  ],
  "💫": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "sparkle",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"
        },
        []
      ]
    ]
  ],
  "🥇": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-gold",
      "data-qf-icon": "medal",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "15",
          "r": "5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 11 5 3h5l2 5 2-5h5l-3 8"
        },
        []
      ]
    ]
  ],
  "🥈": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-silver",
      "data-qf-icon": "medal",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "15",
          "r": "5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 11 5 3h5l2 5 2-5h5l-3 8"
        },
        []
      ]
    ]
  ],
  "🥉": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-bronze",
      "data-qf-icon": "medal",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "15",
          "r": "5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 11 5 3h5l2 5 2-5h5l-3 8"
        },
        []
      ]
    ]
  ],
  "🏅": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "medal",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "15",
          "r": "5"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 11 5 3h5l2 5 2-5h5l-3 8"
        },
        []
      ]
    ]
  ],
  "🏆": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "trophy",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M7 3h10v5a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-6-3h4"
        },
        []
      ]
    ]
  ],
  "🚨": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "siren",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 17V11a7 7 0 0 1 14 0v6M3 17h18v4H3ZM12 2V0M3 5 1 3m20 2 2-2"
        },
        []
      ]
    ]
  ],
  "🚫": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "ban",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "m6 6 12 12"
        },
        []
      ]
    ]
  ],
  "🔍": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "search",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "10.5",
          "cy": "10.5",
          "r": "6.5"
        },
        []
      ],
      [
        "path",
        {
          "d": "m15.5 15.5 5 5"
        },
        []
      ]
    ]
  ],
  "📞": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "handset",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M6 3 3 5c0 9 7 16 16 16l2-3-5-4-3 3c-3-1-5-3-6-6l3-3Z"
        },
        []
      ]
    ]
  ],
  "🖌": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "brush",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "m14 4 6 6-10 9-5 1 1-5ZM12 6l6 6"
        },
        []
      ]
    ]
  ],
  "💅": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "brush",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "m14 4 6 6-10 9-5 1 1-5ZM12 6l6 6"
        },
        []
      ]
    ]
  ],
  "✏": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "edit",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M4 20h4L20 8l-4-4L4 16zM14 6l4 4"
        },
        []
      ]
    ]
  ],
  "📝": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "edit",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M4 20h4L20 8l-4-4L4 16zM14 6l4 4"
        },
        []
      ]
    ]
  ],
  "🗑": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "trash",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"
        },
        []
      ]
    ]
  ],
  "🪪": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "id",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "2",
          "y": "5",
          "width": "20",
          "height": "14",
          "rx": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "8",
          "cy": "10",
          "r": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5 15c0-3 6-3 6 0M14 9h5m-5 4h5"
        },
        []
      ]
    ]
  ],
  "🪟": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "window",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4",
          "y": "3",
          "width": "16",
          "height": "18",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M12 3v18M4 12h16"
        },
        []
      ]
    ]
  ],
  "🏗": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "building",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4",
          "y": "3",
          "width": "16",
          "height": "18",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 7h1m6 0h1M8 11h1m6 0h1M8 15h1m6 0h1M10 21v-3h4v3"
        },
        []
      ]
    ]
  ],
  "🏙": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "building",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4",
          "y": "3",
          "width": "16",
          "height": "18",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 7h1m6 0h1M8 11h1m6 0h1M8 15h1m6 0h1M10 21v-3h4v3"
        },
        []
      ]
    ]
  ],
  "💪": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "strength",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M4 17c5 5 16 3 16-5 0-3-4-5-7-2l1-5-4-1-3 6-3 3Z"
        },
        []
      ]
    ]
  ],
  "🛣": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "road",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "3.5",
          "cy": "21",
          "r": "1.8"
        },
        []
      ],
      [
        "path",
        {
          "d": "M5.3 21 H14 C21 21 21 14.5 14 14.5 H8 C2 14.5 2 8 8 8 H16"
        },
        []
      ],
      [
        "path",
        {
          "d": "M17 10 S12 5.8 12 4 A5 5 0 0 1 22 4 C22 6 17 10 17 10Z"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "17",
          "cy": "4",
          "r": "1.4"
        },
        []
      ]
    ]
  ],
  "🛡": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "shield",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3 3.5 6v6c0 5 8.5 9 8.5 9s8.5-4 8.5-9V6ZM8 12l3 3 5-6"
        },
        []
      ]
    ]
  ],
  "🔰": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "shield",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3 3.5 6v6c0 5 8.5 9 8.5 9s8.5-4 8.5-9V6ZM8 12l3 3 5-6"
        },
        []
      ]
    ]
  ],
  "🔁": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "repeat",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 10V8a3 3 0 0 1 3-3h12l-3-3m3 3-3 3M21 14v2a3 3 0 0 1-3 3H6l3 3m-3-3 3-3"
        },
        []
      ]
    ]
  ],
  "🔄": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "repeat",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 10V8a3 3 0 0 1 3-3h12l-3-3m3 3-3 3M21 14v2a3 3 0 0 1-3 3H6l3 3m-3-3 3-3"
        },
        []
      ]
    ]
  ],
  "🚑": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "ambulance",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "2",
          "y": "5",
          "width": "14",
          "height": "12",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M16 10h3l3 4v3h-6M9 8v6M6 11h6"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "6",
          "cy": "18",
          "r": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "18",
          "cy": "18",
          "r": "2"
        },
        []
      ]
    ]
  ],
  "🚦": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "traffic",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "7",
          "y": "2",
          "width": "10",
          "height": "20",
          "rx": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "6",
          "r": "1.7"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "1.7"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "18",
          "r": "1.7"
        },
        []
      ]
    ]
  ],
  "📖": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "book",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14"
        },
        []
      ]
    ]
  ],
  "🧪": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "tube",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M8 3h8M9 3v9l-5 8h16l-5-8V3M7 16h10"
        },
        []
      ]
    ]
  ],
  "📷": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "camera",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "2",
          "y": "6",
          "width": "20",
          "height": "15",
          "rx": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "13",
          "r": "4"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 6l2-3h4l2 3"
        },
        []
      ]
    ]
  ],
  "🚿": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "shower",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 11V6a4 4 0 0 1 8 0v2M7 12h12M9 9h8l2 3H7ZM9 16v1m3-1v1m3-1v1m3-1v1m-9 3v1m6-1v1"
        },
        []
      ]
    ]
  ],
  "♨": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "heat",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M6 21h12M7 17c-4-4 4-5 0-9m5 9c-4-5 4-5 0-13m5 13c-4-4 4-5 0-9"
        },
        []
      ]
    ]
  ],
  "🚪": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "door",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "5",
          "y": "2",
          "width": "14",
          "height": "20",
          "rx": "1"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "15",
          "cy": "12",
          "r": "0.6"
        },
        []
      ]
    ]
  ],
  "🗄": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "cabinet",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "4",
          "y": "3",
          "width": "16",
          "height": "18",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M4 12h16M11 7h2m-2 9h2"
        },
        []
      ]
    ]
  ],
  "🛏": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bed",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 19V6m18 13v-8M3 10h18v7H3M6 7h5v3"
        },
        []
      ]
    ]
  ],
  "💧": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "drop",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12Z"
        },
        []
      ]
    ]
  ],
  "🛋": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "sofa",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 13V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M4 19v2m16-2v2M5 13a2.5 2.5 0 1 0-3 2v4h20v-4a2.5 2.5 0 1 0-3-2v2H5Z"
        },
        []
      ]
    ]
  ],
  "❄": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "snow",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m-6 16 3-3 3 3"
        },
        []
      ]
    ]
  ],
  "🧊": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "snow",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m-6 16 3-3 3 3"
        },
        []
      ]
    ]
  ],
  "🧺": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "basket",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 9h18l-2 11H5ZM7 9l5-6 5 6m-8 4v4m6-4v4"
        },
        []
      ]
    ]
  ],
  "😊": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "smile",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 9h.01m8 0h.01M8 15q4 4 8 0"
        },
        []
      ]
    ]
  ],
  "🙂": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "smile",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 9h.01m8 0h.01M8 15q4 4 8 0"
        },
        []
      ]
    ]
  ],
  "💆": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "smile",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 9h.01m8 0h.01M8 15q4 4 8 0"
        },
        []
      ]
    ]
  ],
  "😠": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "angry",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "9"
        },
        []
      ],
      [
        "path",
        {
          "d": "m6 8 4 2m8-2-4 2M8 17q4-4 8 0"
        },
        []
      ]
    ]
  ],
  "💼": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "briefcase",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3",
          "y": "7",
          "width": "18",
          "height": "14",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M8 7V3h8v4M3 12h18M10 12v2h4v-2"
        },
        []
      ]
    ]
  ],
  "🤝": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "handshake",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 11 7 5l5 3 5-3 4 6-7 8-4-2-7-6ZM12 8l-4 4 2 2 3-3 6 5"
        },
        []
      ]
    ]
  ],
  "🔥": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "flame",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 2c1 7 7 8 7 14a7 7 0 0 1-14 0c0-4 4-6 7-14ZM12 12c0 4-3 4-3 6a3 3 0 0 0 6 0c0-2-2-3-3-6Z"
        },
        []
      ]
    ]
  ],
  "📊": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "chart",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 3v18h18M7 17v-5m5 5V7m5 10v-8"
        },
        []
      ]
    ]
  ],
  "💡": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bulb",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0l-1 3H9Z"
        },
        []
      ]
    ]
  ],
  "🔋": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "battery",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3",
          "y": "6",
          "width": "17",
          "height": "12",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M20 10h2v4h-2M6 9h8v6H6Z"
        },
        []
      ]
    ]
  ],
  "🚰": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "tap",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 8h18v5h-5v-2H8v5H3ZM9 8V4m-3 0h6M16 17l2 3 2-3"
        },
        []
      ]
    ]
  ],
  "🚽": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "toilet",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 3h8v9H5ZM5 12h15c0 5-3 7-7 7H9l-2 3h10M13 12V7"
        },
        []
      ]
    ]
  ],
  "🪑": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "chair",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M7 3h10v10H7ZM5 13h14v4H5ZM7 17v5m10-5v5"
        },
        []
      ]
    ]
  ],
  "🔤": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "letter",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 20 9 4l6 16M5 15h8M17 9h4m-2-2v11"
        },
        []
      ]
    ]
  ],
  "🍽": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "utensils",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 3v7a3 3 0 0 0 6 0V3M8 3v19M19 3c-5 4-5 10 0 10v9Z"
        },
        []
      ]
    ]
  ],
  "🌿": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "leaf",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M20 3C5 3 3 9 5 15s14 6 15-12ZM4 21 16 8"
        },
        []
      ]
    ]
  ],
  "🪒": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "scissors",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "m8 8 13 13M8 16 21 3"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "5",
          "cy": "5",
          "r": "3"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "5",
          "cy": "19",
          "r": "3"
        },
        []
      ]
    ]
  ],
  "💇": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "scissors",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "m8 8 13 13M8 16 21 3"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "5",
          "cy": "5",
          "r": "3"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "5",
          "cy": "19",
          "r": "3"
        },
        []
      ]
    ]
  ],
  "🚚": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "truck",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "2",
          "y": "5",
          "width": "14",
          "height": "12",
          "rx": "2"
        },
        []
      ],
      [
        "path",
        {
          "d": "M16 10h4l2 4v3h-6"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "6",
          "cy": "18",
          "r": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "18",
          "cy": "18",
          "r": "2"
        },
        []
      ]
    ]
  ],
  "🚗": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "car",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 15V9l3-5h12l3 5v6H3ZM3 9h18M5 15v4h3v-4m8 0v4h3v-4"
        },
        []
      ]
    ]
  ],
  "🛒": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "cart",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M2 3h3l3 12h11l3-9H6"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "9",
          "cy": "20",
          "r": "1.5"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "18",
          "cy": "20",
          "r": "1.5"
        },
        []
      ]
    ]
  ],
  "🛁": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bath",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM5 12V5a2 2 0 0 1 4 0M7 20l-1 2m11-2 1 2"
        },
        []
      ]
    ]
  ],
  "🔔": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bell",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 17h14l-2-3V9a5 5 0 0 0-10 0v5ZM10 21h4"
        },
        []
      ]
    ]
  ],
  "🏁": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "flag",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 22V3h14l-3 5 3 5H5"
        },
        []
      ]
    ]
  ],
  "🚧": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "barrier",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 7h18v7H3ZM6 14v7m12-7v7M5 7l5 7m5-7 5 7"
        },
        []
      ]
    ]
  ],
  "💎": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "gem",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 8 7 3h10l4 5-9 13ZM3 8h18M7 3l5 18 5-18"
        },
        []
      ]
    ]
  ],
  "⚪": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-muted",
      "data-qf-icon": "dot",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "6",
          "fill": "currentColor",
          "stroke": "none"
        },
        []
      ]
    ]
  ],
  "🟡": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-warn",
      "data-qf-icon": "dot",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "6",
          "fill": "currentColor",
          "stroke": "none"
        },
        []
      ]
    ]
  ],
  "🟢": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-good",
      "data-qf-icon": "dot",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "6",
          "fill": "currentColor",
          "stroke": "none"
        },
        []
      ]
    ]
  ],
  "🔴": [
    "svg",
    {
      "className": "qf-svg-icon qf-icon-bad",
      "data-qf-icon": "dot",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "6",
          "fill": "currentColor",
          "stroke": "none"
        },
        []
      ]
    ]
  ],
  "🪣": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "bucket",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M5 8h14l-2 13H7ZM8 8V6a4 4 0 0 1 8 0v2"
        },
        []
      ]
    ]
  ],
  "🍳": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "pan",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "10",
          "cy": "10",
          "r": "7"
        },
        []
      ],
      [
        "path",
        {
          "d": "m15 15 6 6"
        },
        []
      ]
    ]
  ],
  "🍲": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "pan",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "circle",
        {
          "cx": "10",
          "cy": "10",
          "r": "7"
        },
        []
      ],
      [
        "path",
        {
          "d": "m15 15 6 6"
        },
        []
      ]
    ]
  ],
  "🌀": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "swirl",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3a9 9 0 1 1-9 9 6 6 0 1 0 12 0 3 3 0 1 0-6 0"
        },
        []
      ]
    ]
  ],
  "👍": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "thumb",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M7 10 11 3c3 0 3 3 1 7h6a2 2 0 0 1 2 2l-2 7H7ZM3 10h4v9H3Z"
        },
        []
      ]
    ]
  ],
  "🕳": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "hole",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "ellipse",
        {
          "cx": "12",
          "cy": "13",
          "rx": "9",
          "ry": "5"
        },
        []
      ]
    ]
  ],
  "🧼": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "soap",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "rect",
        {
          "x": "3",
          "y": "9",
          "width": "18",
          "height": "12",
          "rx": "4"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "8",
          "cy": "5",
          "r": "2"
        },
        []
      ],
      [
        "circle",
        {
          "cx": "15",
          "cy": "3",
          "r": "1"
        },
        []
      ]
    ]
  ],
  "🪨": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "rock",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M3 17 5 8 11 3 18 6 21 15 16 21H7Z"
        },
        []
      ]
    ]
  ],
  "🦶": [
    "svg",
    {
      "className": "qf-svg-icon",
      "data-qf-icon": "activity",
      "viewBox": "0 0 24 24",
      "width": "1em",
      "height": "1em",
      "fill": "none",
      "stroke": "currentColor",
      "strokeWidth": "1.8",
      "strokeLinecap": "round",
      "strokeLinejoin": "round",
      "aria-hidden": "true",
      "focusable": "false"
    },
    [
      [
        "path",
        {
          "d": "M12 3c-2 3-2 7-4 9-4 3-3 8 1 8 7 0 11-8 8-13-1-3-3-4-5-4Z"
        },
        []
      ]
    ]
  ]
};

const ICON_PATTERN = "[🏠🏡📅📋📄🎁🎉🎫👤👶👷💰💸❌⚠💬🗣🔒🔐📍📌✅🪙⚡🔧🛠🪚🔨🎨🧹🧱🐜🪲🦟🐀🪱🔌🔑📦💵💳📱⏰⏱🕒🕙⏳⭐🌟✨💫🥇🥈🥉🏅🏆🚨🚫🔍📞🖌💅✏📝🗑🪪🪟🏗🏙💪🛣🛡🔰🔁🔄🚑🚦📖🧪📷🚿♨🚪🗄🛏💧🛋❄🧊🧺😊🙂💆😠💼🤝🔥📊💡🔋🚰🚽🪑🔤🍽🌿🪒💇🚚🚗🛒🛁🔔🏁🚧💎⚪🟡🟢🔴🪣🍳🍲🌀👍🕳🧼🪨🦶][\\uFE0E\\uFE0F]?";

function makeIcon(node: IconNode, key: string): ReactNode {
  return createElement(
    node[0],
    { ...node[1], key },
    ...node[2].map((child, i) => makeIcon(child, String(i)))
  );
}

export function qfSvgText(value: unknown): ReactNode {
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map(item => {
      const converted = qfSvgText(item);
      if (converted !== item) changed = true;
      return converted;
    });
    return changed ? next : value;
  }

  if (typeof value !== "string") return value as ReactNode;

  const matches = Array.from(
    value.matchAll(new RegExp(ICON_PATTERN, "gu"))
  );

  if (!matches.length) return value;

  const output: ReactNode[] = [];
  let last = 0;

  for (const match of matches) {
    const index = match.index!;
    const icon = ORIGINAL_ICONS[Array.from(match[0])[0]];

    if (!icon) continue;

    if (index > last) output.push(value.slice(last, index));

    output.push(createElement(
      Fragment,
      { key: "qf-icon-" + index },
      makeIcon(icon, "svg"),
      createElement("span", {
        key: "raw",
        hidden: true,
        "data-qf-raw-icon": "",
        "aria-hidden": "true"
      }, match[0])
    ));

    last = index + match[0].length;
  }

  if (last < value.length) output.push(value.slice(last));
  return output;
}

const SKIP_TAGS = new Set([
  "svg", "path", "circle", "rect", "ellipse", "g",
  "line", "polygon", "polyline", "script", "style",
  "textarea", "select", "option", "template", "pre",
  "code", "title", "head"
]);

export function qfSvgTreeChildren(
  tag: unknown, props: unknown, children: unknown[]
): ReactNode[] {
  const p = (props || {}) as Record<string, unknown>;

  if (typeof tag !== "string" || SKIP_TAGS.has(tag) ||
      "data-qf-raw-icon" in p ||
      p.contentEditable === true ||
      p.contentEditable === "true" ||
      String(p.className || "").split(/\s+/).includes("qf-sr-only")) {
    return children as ReactNode[];
  }

  return children.map(child => qfSvgText(child));
}
