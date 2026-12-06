# Philips Airfryer (NutriU)

Control your connected Philips Airfryer from Gladys, locally, over your home network.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Philips Airfryer (NutriU)** and click **Install**. Wait for the container to start.

## Configuration

Give the Airfryer a fixed IP address on your router, then fill in the **Configuration** tab:

- **Airfryer IP address**;
- **Client id** and **Client secret**: the base64 values the NutriU app stores for the appliance (in its `network_node.db` file). The secret is stored by Gladys as a secret and never logged;
- **Model family**: _Standard_ (`airfryer`), or _Connected XXL_ (`venusaf`, HD9880 and HD9875) if the commands have no effect;
- **Refresh interval**: how often the appliance is read (10 s to 10 min).

Use **Test the connection** to check it. The Airfryer goes to sleep after a while and drops off the Wi-Fi: press its dial to wake it.

## Usage

Add the **Philips Airfryer** device from the Discovery tab. It exposes the power switch, a cooking switch (pause / resume), the temperature, the remaining time, the drawer sensor and the state as text. Everything is read and commanded locally, with no cloud.

## Scenes and dashboards

**Triggers**: _Cooking started_ and _Cooking finished_ (variables `temperature` and `duration_minutes`; filter by device).

**Actions**: _Start cooking_ (temperature and duration), _Pause cooking_, _Stop cooking_ and _Turn the Airfryer off_, each returning whether the appliance is still cooking.

**Widget**: _Airfryer_ shows the state, the live temperature and remaining time, with a button to stop the cooking.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-philips-airfryer-nutriu/issues).
