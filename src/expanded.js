// Große Ansicht: ein Dialog mit einer zweiten, unabhängig konfigurierten Karteninstanz.
// Die Konfiguration steht im Block `expanded:` der Karte und kann jede Kartenoption enthalten.

const CONTROL_KEYS = ['enabled', 'trigger', 'inherit'];
const NESTED_KEYS = ['forecast', 'units', 'hint_options'];
// Größe, Zeitraum und Layout der kleinen Karte passen nicht zur großen Ansicht: sie werden nicht geerbt.
const VIEW_TOP = { mode: 'detailed', show_moon_events: true, show_air_quality_details: true };
const VIEW_FORECAST = {
  chart_height: 320, number_of_forecasts: 0, show_toggle: true, hours: 0, days: 0, show_table: true, zoom: true,
};

/** Options that the large view never takes over from the small card (size, period, layout). */
export function isViewOption(key) {
  return key in VIEW_TOP || (/^forecast\.\w+$/.test(key) && key.slice(9) in VIEW_FORECAST);
}

/** Default of such an option in the large view; hours and days stay "automatic" (null). */
export function viewDefault(key) {
  if (key in VIEW_TOP) return VIEW_TOP[key];
  const name = key.slice(9);
  return isViewOption(key) && !['hours', 'days'].includes(name) ? VIEW_FORECAST[name] : null;
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** `expanded: true` is the same as `expanded: {}`; false/absent means "not configured". */
export function expandedOptions(config) {
  const value = config?.expanded;
  if (value === true) return {};
  return isObject(value) ? value : null;
}

/** Triggers that open the large view: `icon` (default) and/or `double_tap`. */
export function expandedTriggers(config) {
  const options = expandedOptions(config);
  if (!options || options.enabled === false) return [];
  const raw = options.trigger;
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : ['icon'])
    .filter(item => item === 'icon' || item === 'double_tap');
  return list;
}

/**
 * Configuration of the card inside the large view.
 * Order (later wins): view defaults < inherited options of the small card < own options in `expanded`.
 * With `inherit: false` nothing of the small card is taken over except the entity.
 */
export function buildExpandedConfig(config) {
  const own = { ...(expandedOptions(config) || {}) };
  const inherit = own.inherit !== false;
  for (const key of CONTROL_KEYS) delete own[key];
  const { expanded: _unused, ...base } = config || {};
  const source = inherit ? base : { type: base.type, entity: base.entity };
  const result = { ...VIEW_TOP };
  for (const [key, value] of Object.entries(source)) {
    if (!NESTED_KEYS.includes(key) && !(key in VIEW_TOP)) result[key] = value;
  }
  for (const [key, value] of Object.entries(own)) {
    if (!NESTED_KEYS.includes(key)) result[key] = value;
  }
  const inheritedForecast = Object.fromEntries(Object.entries(source.forecast || {})
    .filter(([key]) => !(key in VIEW_FORECAST)));
  result.forecast = { ...VIEW_FORECAST, ...inheritedForecast, ...(isObject(own.forecast) ? own.forecast : {}) };
  for (const key of ['units', 'hint_options']) {
    const merged = { ...(isObject(source[key]) ? source[key] : {}), ...(isObject(own[key]) ? own[key] : {}) };
    if (Object.keys(merged).length) result[key] = merged;
  }
  return result;
}

const DIALOG_STYLES = `
  :host { font-family: inherit; }
  dialog {
    padding: 0; border: 0; box-sizing: border-box; overflow: auto;
    width: min(1100px, calc(100vw - 24px)); max-width: none; max-height: calc(100vh - 24px);
    color: var(--primary-text-color); background: var(--card-background-color, #fff);
    border-radius: var(--ha-card-border-radius, 12px);
    box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
  }
  dialog::backdrop { background: rgba(5, 9, 16, 0.66); }
  header {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 10px 12px 0 16px; font-size: 16px; font-weight: 500;
  }
  header span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button.close {
    flex: none; width: 40px; height: 40px; display: grid; place-items: center; cursor: pointer;
    color: var(--secondary-text-color); background: transparent;
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.3)); border-radius: 8px;
  }
  button.close:hover { color: var(--primary-text-color); }
  button.close:focus-visible { outline: 2px solid var(--mn-accent, #00dcc8); outline-offset: 2px; }
  meteo-nexa-card { display: block; --ha-card-box-shadow: none; --ha-card-border-width: 0; }
  @media (max-width: 640px) {
    dialog {
      width: 100vw; height: 100vh; max-height: none; border-radius: 0;
      padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px)
        env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
    }
  }
`;

export class ExpandedView {
  constructor(card) {
    this.card = card;
    this.host = null;
    this.inner = null;
  }

  get isOpen() {
    return Boolean(this.host);
  }

  open() {
    if (this.host || !this.card.config || !this.card._hass) return;
    const host = document.createElement('div');
    host.setAttribute('data-meteo-nexa-expanded', '');
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = DIALOG_STYLES;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', this.card.ll('expandLabel'));
    const header = document.createElement('header');
    this.title = document.createElement('span');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'close';
    close.setAttribute('aria-label', this.card.ll('closeLabel'));
    close.title = this.card.ll('closeLabel');
    close.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" '
      + 'stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';
    header.append(this.title, close);
    this.inner = document.createElement('meteo-nexa-card');
    dialog.append(header, this.inner);
    root.append(style, dialog);
    this.host = host;
    this.dialog = dialog;
    this.opener = this.card.shadowRoot?.activeElement || null;

    close.addEventListener('click', () => this.close());
    // A click on the backdrop lands on the dialog element itself.
    dialog.addEventListener('click', event => { if (event.target === dialog) this.close(); });
    // ESC is handled by the dialog; cleanup follows its close event.
    dialog.addEventListener('close', () => this.dispose());
    // The dialog sits outside the Home Assistant element tree: forward more-info requests from there.
    this.inner.addEventListener('hass-more-info', event => {
      const detail = event.detail;
      this.close();
      this.card._fire('hass-more-info', detail);
    });

    document.body.append(host);
    this.reconfigure();
    try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
    close.focus();
  }

  /** Apply the current configuration and hass to the inner card. */
  reconfigure() {
    if (!this.inner) return;
    try {
      this.inner.setConfig(buildExpandedConfig(this.card._rawConfig));
    } catch (error) {
      console.error('MeteoNexa Card: invalid large view configuration', error);
      this.close();
      return;
    }
    this.sync();
  }

  sync() {
    if (!this.inner || !this.card._hass) return;
    this.inner.hass = this.card._hass;
    const entity = this.inner.config?.entity;
    const name = this.card._hass.states?.[entity]?.attributes?.friendly_name;
    this.title.textContent = this.inner.config?.title || name || '';
  }

  close() {
    if (this.dialog?.open) this.dialog.close();
    else this.dispose();
  }

  dispose() {
    if (!this.host) return;
    const opener = this.opener;
    this.host.remove();
    this.host = null;
    this.inner = null;
    this.dialog = null;
    this.opener = null;
    if (opener?.isConnected && typeof opener.focus === 'function') opener.focus();
  }
}
