# Philips Airfryer (NutriU)

Pilotez votre friteuse Philips Airfryer connectée depuis Gladys, en local, sur votre réseau domestique.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes. Cherchez **Philips Airfryer (NutriU)** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Donnez à l'Airfryer une adresse IP fixe sur votre box, puis remplissez l'onglet **Configuration** :

- **Adresse IP de l'Airfryer** ;
- **Identifiant client** et **Secret client** : les valeurs base64 que l'application NutriU conserve pour l'appareil (dans son fichier `network_node.db`). Le secret est stocké comme secret par Gladys et jamais journalisé ;
- **Famille de modèle** : _Standard_ (`airfryer`), ou _XXL connectée_ (`venusaf`, HD9880 et HD9875) si les commandes n'ont aucun effet ;
- **Intervalle de lecture** : fréquence de lecture de l'appareil (10 s à 10 min).

**Tester la connexion** permet de vérifier. L'Airfryer se met en veille au bout d'un moment et quitte le Wi-Fi : appuyez sur sa molette pour la réveiller.

## Utilisation

Ajoutez l'appareil **Philips Airfryer** depuis l'onglet Découverte. Il expose l'interrupteur d'alimentation, un interrupteur de cuisson (pause / reprise), la température, le temps restant, le capteur de tiroir et l'état en texte. Tout est lu et commandé en local, sans cloud.

## Scènes et tableaux de bord

**Déclencheurs** : _Cuisson démarrée_ et _Cuisson terminée_ (variables `temperature` et `duration_minutes` ; filtre par appareil).

**Actions** : _Démarrer une cuisson_ (température et durée), _Mettre la cuisson en pause_, _Arrêter la cuisson_ et _Éteindre l'Airfryer_, qui indiquent chacune si l'appareil cuit encore.

**Widget** : _Airfryer_ affiche l'état, la température et le temps restant en direct, avec un bouton d'arrêt de la cuisson.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-philips-airfryer-nutriu/issues).
