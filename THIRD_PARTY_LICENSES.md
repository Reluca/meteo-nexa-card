# Third-party licences

MeteoNexa Card is MIT-licensed (see `LICENSE`). It contains the following third-party work:

| Component | Licence | Use |
|---|---|---|
| weather-chart-card by Marc Lamberts (mlamberts78) | MIT | Origin of the card |
| weather-chart-card fork by Vaclav Adamec (VAdamec) | MIT | Compatibility base (v2.5.0) |
| Animated weather icons, style 1 (`src/icons`): Meteocons by Bas Milius | MIT, Copyright (c) 2020-present Bas Milius | Embedded animated icons, `icon_style: style1` |
| Animated weather icons, style 2 (`src/icons2`): free animated SVG weather icons by amCharts | CC BY 4.0, credit: amCharts (https://www.amcharts.com/free-animated-svg-weather-icons/) | Embedded animated icons, `icon_style: style2` |
| Chart.js | MIT | Charts |
| chartjs-plugin-datalabels | MIT | Chart labels |
| Lit | BSD-3-Clause | Web components |

The W4MHI weather card served only as a source of ideas; no code and no icons were taken from it.
The full licence texts are in the respective packages in `node_modules` and in the upstream repositories.

The icon sets were inherited unchanged from weather-chart-card. The assignment of the two sets is based on the files (style 2 carries the note "(c) ammap.com | SVG weather icons") and on the credits of the related fork w4mhi/weather-chart-card-ha, which names Bas Milius and amCharts.
