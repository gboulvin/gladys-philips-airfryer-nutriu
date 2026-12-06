// -----------------------------------------------------------------------------
// Dashboard widget: the essentials of the Airfryer. Device-bound tiles follow
// the published states live; the computed row (state) and the buttons are
// served from the core cache until the TTL or a nudge (refreshWidgets).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { FEATURE, airfryer, lastKnownState, stop } from './devices/airfryer.js';

const logger = createLogger({ name: 'widgets' });

export const AIRFRYER_WIDGET = 'airfryer_status';
const ACTIONS = { STOP: 'stop_cooking' };

const STATE_LABELS = {
  precook: { en: 'Preheating', fr: 'Préchauffage', de: 'Vorheizen', es: 'Precalentando' },
  cooking: { en: 'Cooking', fr: 'Cuisson', de: 'Garen', es: 'Cocinando' },
  pause: { en: 'Paused', fr: 'En pause', de: 'Pausiert', es: 'En pausa' },
  finish: { en: 'Finished', fr: 'Terminé', de: 'Fertig', es: 'Terminado' },
  mainmenu: { en: 'Ready', fr: 'Prêt', de: 'Bereit', es: 'Listo' },
  powersave: { en: 'Sleeping', fr: 'En veille', de: 'Ruhemodus', es: 'En reposo' },
  standby: { en: 'Sleeping', fr: 'En veille', de: 'Ruhemodus', es: 'En reposo' },
  offline: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
};
const STATE_COLORS = {
  precook: WIDGET_COLORS.WARNING,
  cooking: WIDGET_COLORS.PRIMARY,
  pause: WIDGET_COLORS.WARNING,
  finish: WIDGET_COLORS.SUCCESS,
  mainmenu: WIDGET_COLORS.INFO,
  powersave: WIDGET_COLORS.NEUTRAL,
  standby: WIDGET_COLORS.NEUTRAL,
  offline: WIDGET_COLORS.DANGER,
};

export const WIDGETS = {
  [AIRFRYER_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${AIRFRYER_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'Configure the Airfryer in the integration settings.',
                fr: "Configurez l'Airfryer dans les réglages de l'intégration.",
                de: 'Richten Sie den Airfryer in den Einstellungen der Integration ein.',
                es: 'Configure la Airfryer en los ajustes de la integración.',
              },
            },
          ],
        };
      }
      const state = lastKnownState();
      const live = (label, icon, feature) => ({
        type: 'value',
        label,
        icon,
        device_feature: airfryer.featureExternalId(gladys, config, feature),
      });
      return {
        ttl_seconds: 60,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'State', fr: 'État', de: 'Status', es: 'Estado' },
                icon: 'activity',
                value: STATE_LABELS[state] ?? state,
                color: STATE_COLORS[state] ?? WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          live(
            { en: 'Temperature', fr: 'Température', de: 'Temperatur', es: 'Temperatura' },
            'thermometer',
            FEATURE.TEMPERATURE,
          ),
          live(
            { en: 'Remaining time', fr: 'Temps restant', de: 'Restzeit', es: 'Tiempo restante' },
            'clock',
            FEATURE.REMAINING,
          ),
          {
            type: 'button',
            label: {
              en: 'Stop cooking',
              fr: 'Arrêter la cuisson',
              de: 'Garen beenden',
              es: 'Parar la cocción',
            },
            icon: 'square',
            style: 'secondary',
            action: { key: ACTIONS.STOP },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${AIRFRYER_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.STOP) {
        await stop(gladys, config);
        return {
          en: 'Cooking stopped.',
          fr: 'Cuisson arrêtée.',
          de: 'Garen beendet.',
          es: 'Cocción detenida.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of at the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
