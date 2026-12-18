import { css } from 'lit';

// Layout über CSS-Variablen (Größen kommen aus der Konfiguration, Farben aus dem HA-Theme).
export const cardStyles = css`
  :host { display: block; }
  ha-card { overflow: hidden; }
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
  .updated { font-size: 13px; font-weight: 300; margin-bottom: 1px; padding-top: 4px; }
`;
