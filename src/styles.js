import { css } from 'lit';

// Layout über CSS-Variablen (Größen kommen aus der Konfiguration, Farben aus dem HA-Theme).
export const cardStyles = css`
  :host { display: block; }
  ha-card { overflow: hidden; position: relative; }
  .expand-button {
    position: absolute; top: 6px; right: 6px; inset-inline-start: initial; inset-inline-end: 6px; z-index: 1;
    width: 32px; height: 32px; padding: 0; display: grid; place-items: center; cursor: pointer;
    color: var(--secondary-text-color); background: transparent; border: 1px solid transparent; border-radius: 8px;
  }
  .expand-button:hover { color: var(--mn-accent, #00dcc8); border-color: var(--divider-color, rgba(128, 128, 128, 0.3)); }
  .expand-button:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }
  ha-card.has-expand .current-time { right: 48px; inset-inline-end: 48px; }
  ha-card.has-expand .warnings { margin-right: 36px; }
  ha-icon { color: var(--paper-item-icon-color); }
  img { width: var(--mn-icon-size, 25px); height: var(--mn-icon-size, 25px); }
  .card { padding: 16px; }
  ha-card[header] .card { padding-top: 0; }
  ha-card.compact .card { padding: 12px; }
  ha-card.compact[header] .card { padding-top: 0; }

  .main {
    display: flex; align-items: center; font-size: var(--mn-temp-size, 28px); margin-bottom: 10px;
    cursor: pointer; border-radius: 8px; user-select: none; -webkit-user-select: none;
  }
  .main:focus-visible, .conditions:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }
  .main ha-icon { --mdc-icon-size: 50px; margin-right: 14px; margin-inline-start: initial; margin-inline-end: 14px; }
  .main img {
    width: calc(var(--mn-icon-size, 25px) * 2); height: calc(var(--mn-icon-size, 25px) * 2);
    margin-right: 14px; margin-inline-start: initial; margin-inline-end: 14px;
  }
  .main div { line-height: 0.9; }
  .main span { font-size: 18px; color: var(--secondary-text-color); }
  .main .feels-like { font-size: 13px; margin-top: 5px; font-weight: 400; }
  .main .description { font-style: italic; font-size: 13px; margin-top: 5px; font-weight: 400; }
  ha-card.compact .main { font-size: calc(var(--mn-temp-size, 28px) * 0.85); margin-bottom: 6px; }
  ha-card.compact .main ha-icon { --mdc-icon-size: 40px; margin-right: 10px; margin-inline-end: 10px; }
  ha-card.compact .main img {
    width: calc(var(--mn-icon-size, 25px) * 1.6); height: calc(var(--mn-icon-size, 25px) * 1.6);
    margin-right: 10px; margin-inline-end: 10px;
  }

  .current-time {
    position: absolute; top: 20px; right: 16px; inset-inline-start: initial; inset-inline-end: 16px;
    font-size: var(--mn-time-size, 26px); text-align: center;
  }
  .date-text { font-size: var(--mn-day-size, 15px); color: var(--secondary-text-color); }

  .attributes {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start;
    gap: 4px 16px; margin-bottom: 6px; font-weight: 300; direction: ltr;
  }
  .attributes ha-icon { --mdc-icon-size: 20px; }

  .hints { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .hints li {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 6px; font-size: 13px;
    border-radius: 999px; color: var(--primary-text-color); min-height: 30px; box-sizing: border-box;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.14));
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3));
  }
  .hints ha-icon { --mdc-icon-size: 18px; color: var(--mn-accent, #00dcc8); }

  .warnings { display: flex; flex-direction: column; gap: 6px; margin: 4px 0 10px; }
  .warning {
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 6px 10px;
    border-radius: 8px; border-left: 4px solid rgba(0, 0, 0, 0.35); cursor: pointer; font-size: 14px;
  }
  .warning ha-icon { --mdc-icon-size: 20px; color: inherit; }
  .warning-title { font-weight: 600; }
  .warning-meta { font-size: 12px; opacity: 0.85; }
  .warning.level-1 { background: #fbc02d; color: #1c1c1c; }
  .warning.level-2 { background: #fb8c00; color: #1c1c1c; }
  .warning.level-3 { background: #e53935; color: #fff; }
  .warning.level-4 { background: #8e0000; color: #fff; }
  .warning-more { font-size: 12px; color: var(--secondary-text-color); }

  .hints-row { display: flex; flex-wrap: wrap; align-items: stretch; gap: 6px; margin: 0 0 8px; }
  .hints-row .hints { display: contents; }
  .toolbar { display: flex; gap: 6px; align-items: stretch; }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 6px; min-height: 30px; box-sizing: border-box;
    font: inherit; font-size: 13px; border-radius: 999px; cursor: pointer;
    /* inactive: greyed out */
    color: var(--disabled-text-color, var(--secondary-text-color));
    background: transparent;
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3));
  }
  .chip ha-icon { --mdc-icon-size: 18px; color: inherit; }
  .chip:hover { color: var(--primary-text-color); }
  /* active: same look as the hint chips */
  .chip[aria-pressed='true'] {
    color: var(--primary-text-color); cursor: default;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.14));
  }
  .chip[aria-pressed='true'] ha-icon { color: var(--mn-accent, #00dcc8); }
  .chip:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }

  .moon-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; gap: 2px 18px; margin: 0 0 8px; font-weight: 300; direction: ltr; text-align: left; }
  .moon, .moon-event { display: inline-flex; align-items: center; gap: 4px; }
  .moon ha-icon, .moon-event ha-icon { --mdc-icon-size: 20px; }
  .air { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 0 0 8px; font-size: 13px; }
  .air-chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; min-height: 30px; box-sizing: border-box;
    font: inherit; font-size: 13px; border-radius: 999px; cursor: pointer; color: var(--primary-text-color);
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.14));
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3));
  }
  .air-chip:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }
  .air-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--disabled-text-color, #999); }
  .air-level { color: var(--secondary-text-color); }
  .air-name { color: var(--secondary-text-color); }
  .air-unit { color: var(--secondary-text-color); font-size: 11px; }
  .air-group { color: var(--secondary-text-color); font-weight: 500; }
  .measured-chip ha-icon { --mdc-icon-size: 18px; color: var(--mn-accent, #00dcc8); }
  .forecast-note { font-size: 12px; color: var(--secondary-text-color); margin: 2px 0 6px; }
  .zoom-bar { display: flex; justify-content: flex-end; gap: 4px; margin: 0 0 4px; }
  .zoom-button {
    width: 32px; height: 32px; padding: 0; display: grid; place-items: center; cursor: pointer;
    color: var(--secondary-text-color); background: transparent;
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3)); border-radius: 8px;
  }
  .zoom-button ha-icon { --mdc-icon-size: 18px; color: inherit; }
  .zoom-button:hover:not([disabled]) { color: var(--mn-accent, #00dcc8); border-color: var(--mn-accent, #00dcc8); }
  .zoom-button[disabled] { opacity: 0.4; cursor: default; }
  .zoom-button:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }
  .forecast-table { max-height: 280px; overflow: auto; margin: 8px 0 4px; border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3)); border-radius: 8px; }
  .forecast-table table { border-collapse: collapse; width: 100%; font-size: 13px; font-variant-numeric: tabular-nums; }
  .forecast-table th, .forecast-table td { padding: 6px 10px; text-align: right; white-space: nowrap; }
  .forecast-table thead th { position: sticky; top: 0; background: var(--card-background-color, #fff); color: var(--secondary-text-color); font-weight: 500; border-bottom: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3)); z-index: 1; }
  .forecast-table tbody th { position: sticky; left: 0; background: var(--card-background-color, #fff); text-align: left; font-weight: 500; }
  .forecast-table td.condition { text-align: left; }
  .forecast-table .unit { font-size: 11px; opacity: 0.8; }
  .forecast-table tbody tr:nth-child(even) td { background: var(--secondary-background-color, rgba(128, 128, 128, 0.07)); }
  .compare-legend { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--secondary-text-color); margin: 2px 0 6px; }
  .compare-line { display: inline-block; width: 22px; border-top: 2px dashed; }
  .forecast-status { color: var(--secondary-text-color); padding: 8px 0; }
  .chart-container { position: relative; height: var(--mn-chart-height, 180px); width: 100%; direction: ltr; }
  .chart-container[hidden] { display: none; }
  canvas { touch-action: pan-y; }

  .conditions {
    display: flex; justify-content: space-around; align-items: center; margin: 0 5px; cursor: pointer;
    user-select: none; -webkit-user-select: none;
  }
  .forecast-item { display: flex; flex-direction: column; align-items: center; margin: 1px; }
  .wind-details { display: flex; justify-content: space-around; align-items: flex-start; font-weight: 300; }
  .wind-detail { display: flex; flex-direction: column; align-items: center; margin: 1px; }
  .wind-line { display: flex; align-items: center; }
  .wind-detail ha-icon { --mdc-icon-size: 15px; margin-right: 1px; margin-inline-start: initial; margin-inline-end: 1px; }
  .wind-icon { margin-right: 1px; margin-inline-start: initial; margin-inline-end: 1px; position: relative; bottom: 1px; }
  .wind-speed { font-size: 11px; margin-right: 1px; margin-inline-start: initial; margin-inline-end: 1px; }
  .wind-unit { font-size: 9px; margin-left: 1px; margin-inline-start: 1px; margin-inline-end: initial; }
  .wind-details.many .wind-unit { display: none; }
  .wind-gust, .wind-label { font-size: 10px; color: var(--secondary-text-color); }
  .main .description {
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.25;
  }
  .extra-row { display: grid; align-items: center; margin: 2px 5px; font-size: 11px; font-weight: 300; text-align: center; }
  .extra-cell { display: flex; justify-content: center; align-items: center; gap: 2px; min-height: 18px; min-width: 0; }
  .extra-cell ha-icon { --mdc-icon-size: 14px; }
  .extra-unit { font-size: 9px; color: var(--secondary-text-color); }
  .extra-values { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 8px; font-weight: 300; direction: ltr; }
  .extra-value {
    display: inline-flex; align-items: center; gap: 4px; padding: 0; font: inherit; color: inherit; cursor: pointer;
    background: none; border: 0;
  }
  .extra-value ha-icon { --mdc-icon-size: 20px; }
  .extra-value:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }
  /* Classic header: icon left, temperature next to it, clock at the right in the same line, day and date in one line */
  ha-card.classic .main > div { display: flex; flex: 1; align-items: center; justify-content: space-between; gap: 10px; }
  ha-card.classic .current-time { position: static; text-align: right; flex: none; white-space: nowrap; }
  ha-card.classic .current-time .date-text { display: inline-block; font-size: var(--mn-day-size, 13px); }
  ha-card.classic .current-time .date-text.day { margin-right: 6px; margin-inline-end: 6px; }
  ha-card.classic.has-expand .current-time { margin-inline-end: 36px; }
  .updated { font-size: 13px; font-weight: 300; margin-bottom: 1px; padding-top: 4px; }
`;
