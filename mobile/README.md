# NOVA para Android

App nativa de Android hecha con Capacitor. La interfaz se carga desde NOVA (así cada versión que se publica en la web llega a la app sin reinstalar), y la parte nativa se encarga de: botón «atrás», cámara (QR y fotos), micrófono (audios), ubicación (fichaje), abrir documentos en el visor del móvil, enlaces externos, icono y pantalla de inicio, y pantalla «Sin conexión».

- La compila `.github/workflows/android.yml` en GitHub Actions cuando cambia algo en `mobile/` (o a mano con «Run workflow»).
- El APK firmado se publica en la release `android`: https://github.com/nicolauarrietaquelart-crypto/nova-crew/releases/download/android/NOVA.apk
- Firma: secretos `ANDROID_KEYSTORE_B64` (keystore en base64, alias `nova`) y `ANDROID_KEYSTORE_PASSWORD`. Nunca se suben al repositorio. Si se pierde la clave, la app instalada no se podrá actualizar.
- Identificador: `com.pennywise.nova`.
