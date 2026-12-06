# Philips Airfryer (NutriU)

Controle su freidora Philips Airfryer conectada desde Gladys, en local, en su red doméstica.

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas. Busque **Philips Airfryer (NutriU)** y pulse **Instalar**. Espere a que arranque el contenedor.

## Configuración

Asigne a la Airfryer una IP fija en el router y rellene la pestaña **Configuración**:

- **Dirección IP de la Airfryer**;
- **Id de cliente** y **Secreto de cliente**: los valores base64 que la app NutriU guarda para el aparato (en su archivo `network_node.db`). Gladys guarda el secreto como secreto y nunca lo registra;
- **Familia de modelo**: _Estándar_ (`airfryer`) o _XXL conectada_ (`venusaf`, HD9880 y HD9875) si los comandos no tienen efecto;
- **Intervalo de lectura**: frecuencia de lectura del aparato (10 s a 10 min).

**Probar la conexión** permite comprobarlo. La Airfryer entra en reposo al cabo de un rato y sale del Wi-Fi: pulse su dial para despertarla.

## Uso

Añada el dispositivo **Philips Airfryer** desde la pestaña Descubrimiento. Expone el interruptor de encendido, un interruptor de cocción (pausa / reanudar), la temperatura, el tiempo restante, el sensor del cajón y el estado en texto. Todo se lee y se controla en local, sin nube.

## Escenas y paneles

**Disparadores**: _Cocción iniciada_ y _Cocción terminada_ (variables `temperature` y `duration_minutes`; filtro por dispositivo).

**Acciones**: _Iniciar cocción_ (temperatura y duración), _Pausar la cocción_, _Parar la cocción_ y _Apagar la Airfryer_; cada una indica si el aparato sigue cocinando.

**Widget**: _Airfryer_ muestra el estado, la temperatura y el tiempo restante en directo, con un botón para parar la cocción.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-philips-airfryer-nutriu/issues).
