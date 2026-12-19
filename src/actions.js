// Tippen, Halten und Doppeltippen mit den Standardaktionen von Home Assistant (plus `expand`: große Ansicht).
const HOLD_MS = 500;
const DOUBLE_MS = 250;

export function hasAction(action) {
  return Boolean(action) && action.action !== 'none';
}

/** Runs one action config: more-info, navigate, url, toggle, call-service / perform-action, none. */
export function runAction(card, action) {
  if (!hasAction(action)) return;
  const entity = action.entity || card.config.entity;
  switch (action.action) {
    case 'more-info':
      card._fire('hass-more-info', { entityId: entity });
      break;
    case 'expand':
      card.openExpanded?.();
      break;
    case 'navigate':
      if (action.navigation_path) {
        window.history.pushState(null, '', action.navigation_path);
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
      }
      break;
    case 'url':
      if (action.url_path) window.open(action.url_path, '_blank', 'noopener');
      break;
    case 'toggle':
      card._hass?.callService('homeassistant', 'toggle', { entity_id: entity });
      break;
    case 'call-service':
    case 'perform-action': {
      const name = action.perform_action || action.service;
      if (typeof name !== 'string' || !name.includes('.')) break;
      const [domain, service] = name.split('.');
      card._hass?.callService(domain, service, action.data || action.service_data || {}, action.target);
      break;
    }
    default:
  }
}

/**
 * Event handlers (pointerdown/up/cancel, click) for tap, hold and double tap on one element.
 * `defaults` are used for actions the user did not configure.
 */
export function actionHandlers(card, defaults = {}) {
  const state = { holdTimer: null, tapTimer: null, held: false };
  const action = kind => {
    const configured = card.config[`${kind}_action`];
    return configured && configured.action ? configured : defaults[kind];
  };
  const clearHold = () => { clearTimeout(state.holdTimer); state.holdTimer = null; };
  return {
    pointerdown: () => {
      state.held = false;
      clearHold();
      if (!hasAction(action('hold'))) return;
      state.holdTimer = setTimeout(() => { state.held = true; runAction(card, action('hold')); }, HOLD_MS);
    },
    pointerup: clearHold,
    pointercancel: clearHold,
    pointerleave: clearHold,
    contextmenu: event => { if (hasAction(action('hold'))) event.preventDefault(); },
    click: () => {
      if (state.held) { state.held = false; return; }
      if (hasAction(action('double_tap'))) {
        if (state.tapTimer) {
          clearTimeout(state.tapTimer); state.tapTimer = null;
          runAction(card, action('double_tap'));
        } else {
          state.tapTimer = setTimeout(() => { state.tapTimer = null; runAction(card, action('tap')); }, DOUBLE_MS);
        }
        return;
      }
      runAction(card, action('tap'));
    },
    cleanup: () => { clearHold(); clearTimeout(state.tapTimer); state.tapTimer = null; },
  };
}
